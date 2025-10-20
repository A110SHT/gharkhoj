using System.Security.Claims;
using System.Text;
using GharKhoj.Api.Services;

namespace GharKhoj.Api.Middleware
{
    /// <summary>
    /// Middleware for automatic audit logging of HTTP requests and responses
    /// </summary>
    public class AuditMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<AuditMiddleware> _logger;
        private readonly IServiceScopeFactory _serviceScopeFactory;

        // Sensitive endpoints that should be audited
        private readonly HashSet<string> _auditedEndpoints = new(StringComparer.OrdinalIgnoreCase)
        {
            "/api/auth/login",
            "/api/auth/register",
            "/api/properties",
            "/api/users",
            "/api/tenants",
            "/api/invoices",
            "/api/payments"
        };

        // Endpoints that should not log request/response bodies for security
        private readonly HashSet<string> _sensitiveEndpoints = new(StringComparer.OrdinalIgnoreCase)
        {
            "/api/auth/login",
            "/api/auth/register",
            "/api/users"
        };

        public AuditMiddleware(RequestDelegate next, ILogger<AuditMiddleware> logger, IServiceScopeFactory serviceScopeFactory)
        {
            _next = next;
            _logger = logger;
            _serviceScopeFactory = serviceScopeFactory;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Skip audit for non-API endpoints and health checks
            if (!ShouldAudit(context.Request.Path))
            {
                await _next(context);
                return;
            }

            var startTime = DateTime.UtcNow;
            var requestBody = await ReadRequestBodyAsync(context.Request);
            var originalResponseBodyStream = context.Response.Body;

            using var responseBodyStream = new MemoryStream();
            context.Response.Body = responseBodyStream;

            try
            {
                await _next(context);

                // Log successful request
                await LogRequestAsync(context, requestBody, responseBodyStream, startTime, true);
            }
            catch (Exception ex)
            {
                // Log failed request
                await LogRequestAsync(context, requestBody, responseBodyStream, startTime, false, ex.Message);
                throw;
            }
            finally
            {
                // Copy response back to original stream
                responseBodyStream.Seek(0, SeekOrigin.Begin);
                await responseBodyStream.CopyToAsync(originalResponseBodyStream);
                context.Response.Body = originalResponseBodyStream;
            }
        }

        private bool ShouldAudit(PathString path)
        {
            var pathValue = path.Value?.ToLowerInvariant();
            
            // Skip health checks, swagger, and static files
            if (pathValue == null || 
                pathValue.Contains("/health") ||
                pathValue.Contains("/swagger") ||
                pathValue.Contains("/favicon") ||
                pathValue.Contains("/.well-known"))
            {
                return false;
            }

            // Audit API endpoints
            return pathValue.StartsWith("/api/");
        }

        private async Task<string> ReadRequestBodyAsync(HttpRequest request)
        {
            if (!request.Body.CanSeek)
            {
                request.EnableBuffering();
            }

            request.Body.Position = 0;
            
            using var reader = new StreamReader(request.Body, Encoding.UTF8, leaveOpen: true);
            var body = await reader.ReadToEndAsync();
            
            request.Body.Position = 0;
            
            return body;
        }

        private async Task LogRequestAsync(HttpContext context, string requestBody, MemoryStream responseBodyStream, DateTime startTime, bool success, string? errorMessage = null)
        {
            try
            {
                using var scope = _serviceScopeFactory.CreateScope();
                var auditService = scope.ServiceProvider.GetRequiredService<IAuditService>();

                var userId = GetUserId(context);
                var ipAddress = GetClientIpAddress(context);
                var userAgent = context.Request.Headers["User-Agent"].ToString();
                var method = context.Request.Method;
                var path = context.Request.Path;
                var statusCode = context.Response.StatusCode;
                var duration = DateTime.UtcNow - startTime;

                // Read response body
                responseBodyStream.Seek(0, SeekOrigin.Begin);
                var responseBody = await new StreamReader(responseBodyStream).ReadToEndAsync();

                // Determine event type based on path
                var eventType = DetermineEventType(path);
                var action = $"{method} {path}";

                // Create audit details
                var details = $"{method} {path} - Status: {statusCode}, Duration: {duration.TotalMilliseconds}ms";
                
                if (!success && !string.IsNullOrEmpty(errorMessage))
                {
                    details += $", Error: {errorMessage}";
                }

                // Prepare additional data (sanitize sensitive information)
                var additionalData = new
                {
                    Method = method,
                    Path = path.Value,
                    StatusCode = statusCode,
                    Duration = duration.TotalMilliseconds,
                    RequestBody = ShouldLogBody(path) ? SanitizeRequestBody(requestBody) : "[REDACTED]",
                    ResponseBody = ShouldLogBody(path) && success ? SanitizeResponseBody(responseBody) : "[REDACTED]",
                    UserAgent = userAgent
                };

                if (success)
                {
                    // Log as data access for successful requests
                    if (userId.HasValue)
                    {
                        await auditService.LogDataAccessAsync(
                            userId.Value,
                            eventType,
                            action,
                            details,
                            ipAddress
                        );
                    }
                    else
                    {
                        // Log as system event for anonymous requests
                        await auditService.LogSystemEventAsync(
                            $"Anonymous{eventType}Access",
                            details,
                            System.Text.Json.JsonSerializer.Serialize(additionalData)
                        );
                    }
                }
                else
                {
                    // Log failed action
                    await auditService.LogFailedActionAsync(
                        userId,
                        eventType,
                        action,
                        errorMessage ?? "Unknown error",
                        ipAddress,
                        additionalData
                    );
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log audit trail for request {Method} {Path}", 
                    context.Request.Method, context.Request.Path);
            }
        }

        private Guid? GetUserId(HttpContext context)
        {
            var userIdClaim = context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return Guid.TryParse(userIdClaim, out var userId) ? userId : null;
        }

        private string GetClientIpAddress(HttpContext context)
        {
            // Check for forwarded IP first (in case of proxy/load balancer)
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

        private string DetermineEventType(PathString path)
        {
            var pathValue = path.Value?.ToLowerInvariant();
            
            if (pathValue?.Contains("/auth") == true) return "Authentication";
            if (pathValue?.Contains("/properties") == true) return "Property";
            if (pathValue?.Contains("/users") == true) return "UserManagement";
            if (pathValue?.Contains("/tenants") == true) return "Tenant";
            if (pathValue?.Contains("/invoices") == true) return "Invoice";
            if (pathValue?.Contains("/payments") == true) return "Payment";
            
            return "API";
        }

        private bool ShouldLogBody(PathString path)
        {
            var pathValue = path.Value?.ToLowerInvariant();
            return !_sensitiveEndpoints.Any(endpoint => pathValue?.Contains(endpoint.ToLowerInvariant()) == true);
        }

        private string SanitizeRequestBody(string requestBody)
        {
            if (string.IsNullOrEmpty(requestBody))
                return string.Empty;

            // Remove sensitive fields from request body
            var sanitized = requestBody;
            
            // Basic sanitization - remove password fields
            if (sanitized.Contains("password", StringComparison.OrdinalIgnoreCase))
            {
                sanitized = System.Text.RegularExpressions.Regex.Replace(
                    sanitized, 
                    @"""password"":\s*""[^""]*""", 
                    @"""password"":""[REDACTED]""", 
                    System.Text.RegularExpressions.RegexOptions.IgnoreCase
                );
            }

            return sanitized.Length > 1000 ? sanitized.Substring(0, 1000) + "..." : sanitized;
        }

        private string SanitizeResponseBody(string responseBody)
        {
            if (string.IsNullOrEmpty(responseBody))
                return string.Empty;

            // Limit response body size in logs
            return responseBody.Length > 1000 ? responseBody.Substring(0, 1000) + "..." : responseBody;
        }
    }
}