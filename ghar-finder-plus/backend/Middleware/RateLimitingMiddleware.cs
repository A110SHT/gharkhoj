using System.Collections.Concurrent;
using System.Net;

namespace GharKhoj.Api.Middleware
{
    /// <summary>
    /// Middleware for implementing rate limiting to prevent API abuse
    /// </summary>
    public class RateLimitingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<RateLimitingMiddleware> _logger;
        private readonly IConfiguration _configuration;
        
        // Store request counts per IP address
        private static readonly ConcurrentDictionary<string, ClientRequestInfo> _clients = new();
        
        // Rate limiting configuration
        private readonly int _requestLimit;
        private readonly TimeSpan _timeWindow;
        private readonly TimeSpan _blockDuration;

        public RateLimitingMiddleware(RequestDelegate next, ILogger<RateLimitingMiddleware> logger, IConfiguration configuration)
        {
            _next = next;
            _logger = logger;
            _configuration = configuration;
            
            // Load rate limiting configuration
            _requestLimit = _configuration.GetValue<int>("RateLimiting:RequestLimit", 100);
            _timeWindow = TimeSpan.FromMinutes(_configuration.GetValue<int>("RateLimiting:TimeWindowMinutes", 1));
            _blockDuration = TimeSpan.FromMinutes(_configuration.GetValue<int>("RateLimiting:BlockDurationMinutes", 15));
        }

        public async Task InvokeAsync(HttpContext context)
        {
            var clientIp = GetClientIpAddress(context);
            
            // Skip rate limiting for health check and swagger endpoints
            if (IsExemptEndpoint(context.Request.Path))
            {
                await _next(context);
                return;
            }

            var clientInfo = _clients.GetOrAdd(clientIp, _ => new ClientRequestInfo());
            bool shouldBlock = false;
            bool shouldReturn = false;
            string? retryAfter = null;
            string? rateLimitHeaders = null;

            lock (clientInfo)
            {
                var now = DateTime.UtcNow;
                clientInfo.LastRequestTime = now;
                clientInfo.RequestTimes.Add(now);
                
                // Check if client is currently blocked
                if (clientInfo.BlockedUntil.HasValue && now < clientInfo.BlockedUntil.Value)
                {
                    _logger.LogWarning("Rate limit exceeded for IP {ClientIp}. Blocked until {BlockedUntil}", 
                        clientIp, clientInfo.BlockedUntil.Value);
                    
                    shouldReturn = true;
                    retryAfter = ((int)(clientInfo.BlockedUntil.Value - now).TotalSeconds).ToString();
                }
                else
                {
                    // Reset window if time has passed
                    if (now - clientInfo.WindowStart > _timeWindow)
                    {
                        clientInfo.RequestCount = 0;
                        clientInfo.WindowStart = now;
                        clientInfo.BlockedUntil = null;
                    }

                    clientInfo.RequestCount++;

                    // Check if limit exceeded
                    if (clientInfo.RequestCount > _requestLimit)
                    {
                        clientInfo.BlockedUntil = now.Add(_blockDuration);
                        
                        _logger.LogWarning("Rate limit exceeded for IP {ClientIp}. Requests: {RequestCount}/{RequestLimit} in {TimeWindow}. Blocked for {BlockDuration}", 
                            clientIp, clientInfo.RequestCount, _requestLimit, _timeWindow, _blockDuration);
                        
                        shouldBlock = true;
                        retryAfter = ((int)_blockDuration.TotalSeconds).ToString();
                    }
                    else
                    {
                        // Prepare rate limit headers
                        rateLimitHeaders = $"{_requestLimit}|{_requestLimit - clientInfo.RequestCount}|{clientInfo.WindowStart.Add(_timeWindow):yyyy-MM-ddTHH:mm:ssZ}";
                    }
                }
            }

            // Handle responses outside the lock
            if (shouldReturn)
            {
                context.Response.StatusCode = (int)HttpStatusCode.TooManyRequests;
                context.Response.Headers["Retry-After"] = retryAfter!;
                return;
            }

            if (shouldBlock)
            {
                context.Response.StatusCode = (int)HttpStatusCode.TooManyRequests;
                context.Response.Headers["Retry-After"] = retryAfter!;
                context.Response.Headers["X-RateLimit-Limit"] = _requestLimit.ToString();
                context.Response.Headers["X-RateLimit-Remaining"] = "0";
                context.Response.Headers["X-RateLimit-Reset"] = clientInfo.BlockedUntil!.Value.ToString("yyyy-MM-ddTHH:mm:ssZ");
                
                await context.Response.WriteAsync("Rate limit exceeded. Please try again later.");
                return;
            }

            // Add rate limit headers for successful requests
            if (!string.IsNullOrEmpty(rateLimitHeaders))
            {
                var parts = rateLimitHeaders.Split('|');
                context.Response.Headers["X-RateLimit-Limit"] = parts[0];
                context.Response.Headers["X-RateLimit-Remaining"] = parts[1];
                context.Response.Headers["X-RateLimit-Reset"] = parts[2];
            }

            await _next(context);
        }

        private string GetClientIpAddress(HttpContext context)
        {
            // Check for forwarded IP addresses (proxy/load balancer scenarios)
            var forwardedFor = context.Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',')[0].Trim();
            }

            var realIp = context.Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return context.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }

        private bool IsExemptEndpoint(string path)
        {
            var exemptPaths = new[]
            {
                "/health",
                "/swagger",
                "/api-docs"
            };

            return exemptPaths.Any(exemptPath => 
                path.StartsWith(exemptPath, StringComparison.OrdinalIgnoreCase));
        }

        /// <summary>
        /// Cleanup method to remove old client data (called by background service)
        /// </summary>
        public static void CleanupOldClients()
        {
            var cutoffTime = DateTime.UtcNow.AddMinutes(-10); // Remove data older than 10 minutes
            var keysToRemove = new List<string>();

            foreach (var kvp in _clients)
            {
                // Remove clients that haven't made requests recently
                if (kvp.Value.LastRequestTime < cutoffTime)
                {
                    keysToRemove.Add(kvp.Key);
                }
                else
                {
                    // Clean up old request timestamps for active clients
                    kvp.Value.RequestTimes.RemoveAll(time => time < cutoffTime);
                }
            }

            foreach (var key in keysToRemove)
            {
                _clients.TryRemove(key, out _);
            }
        }
    }

    /// <summary>
    /// Information about client requests for rate limiting
    /// </summary>
    public class ClientRequestInfo
    {
        public int RequestCount { get; set; }
        public DateTime WindowStart { get; set; } = DateTime.UtcNow;
        public DateTime? BlockedUntil { get; set; }
        public DateTime LastRequestTime { get; set; } = DateTime.UtcNow;
        public List<DateTime> RequestTimes { get; set; } = new List<DateTime>();
    }
}