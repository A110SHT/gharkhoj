namespace GharKhoj.Api.Middleware
{
    /// <summary>
    /// Middleware for adding security headers to HTTP responses
    /// </summary>
    public class SecurityHeadersMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<SecurityHeadersMiddleware> _logger;
        private readonly IConfiguration _configuration;

        public SecurityHeadersMiddleware(RequestDelegate next, ILogger<SecurityHeadersMiddleware> logger, IConfiguration configuration)
        {
            _next = next;
            _logger = logger;
            _configuration = configuration;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Add security headers before processing the request
            AddSecurityHeaders(context);

            await _next(context);
        }

        private void AddSecurityHeaders(HttpContext context)
        {
            var response = context.Response;
            var isDevelopment = _configuration.GetValue<bool>("IsDevelopment", false);

            // X-Content-Type-Options: Prevent MIME type sniffing
            if (!response.Headers.ContainsKey("X-Content-Type-Options"))
            {
                response.Headers["X-Content-Type-Options"] = "nosniff";
            }

            // X-Frame-Options: Prevent clickjacking attacks
            if (!response.Headers.ContainsKey("X-Frame-Options"))
            {
                response.Headers["X-Frame-Options"] = "DENY";
            }

            // X-XSS-Protection: Enable XSS filtering
            if (!response.Headers.ContainsKey("X-XSS-Protection"))
            {
                response.Headers["X-XSS-Protection"] = "1; mode=block";
            }

            // Referrer-Policy: Control referrer information
            if (!response.Headers.ContainsKey("Referrer-Policy"))
            {
                response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
            }

            // Content-Security-Policy: Prevent XSS and data injection attacks
            if (!response.Headers.ContainsKey("Content-Security-Policy"))
            {
                var csp = BuildContentSecurityPolicy(isDevelopment);
                response.Headers["Content-Security-Policy"] = csp;
            }

            // Strict-Transport-Security: Enforce HTTPS (only in production)
            if (!isDevelopment && !response.Headers.ContainsKey("Strict-Transport-Security"))
            {
                response.Headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload";
            }

            // Permissions-Policy: Control browser features
            if (!response.Headers.ContainsKey("Permissions-Policy"))
            {
                response.Headers["Permissions-Policy"] = 
                    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()";
            }

            // X-Permitted-Cross-Domain-Policies: Control cross-domain policies
            if (!response.Headers.ContainsKey("X-Permitted-Cross-Domain-Policies"))
            {
                response.Headers["X-Permitted-Cross-Domain-Policies"] = "none";
            }

            // Remove server information headers for security
            response.Headers.Remove("Server");
            response.Headers.Remove("X-Powered-By");
            response.Headers.Remove("X-AspNet-Version");
            response.Headers.Remove("X-AspNetMvc-Version");

            // Add custom security header with API version
            if (!response.Headers.ContainsKey("X-API-Version"))
            {
                response.Headers["X-API-Version"] = "1.0.0";
            }

            // Add cache control for sensitive endpoints
            if (IsSensitiveEndpoint(context.Request.Path))
            {
                response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private";
                response.Headers["Pragma"] = "no-cache";
                response.Headers["Expires"] = "0";
            }
        }

        private string BuildContentSecurityPolicy(bool isDevelopment)
        {
            if (isDevelopment)
            {
                // More permissive CSP for development
                return "default-src 'self'; " +
                       "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
                       "style-src 'self' 'unsafe-inline'; " +
                       "img-src 'self' data: https:; " +
                       "font-src 'self' data:; " +
                       "connect-src 'self' ws: wss:; " +
                       "frame-ancestors 'none'; " +
                       "base-uri 'self'; " +
                       "form-action 'self'";
            }
            else
            {
                // Strict CSP for production
                return "default-src 'self'; " +
                       "script-src 'self'; " +
                       "style-src 'self'; " +
                       "img-src 'self' data: https:; " +
                       "font-src 'self'; " +
                       "connect-src 'self'; " +
                       "frame-ancestors 'none'; " +
                       "base-uri 'self'; " +
                       "form-action 'self'; " +
                       "upgrade-insecure-requests";
            }
        }

        private bool IsSensitiveEndpoint(PathString path)
        {
            var sensitiveEndpoints = new[]
            {
                "/api/auth",
                "/api/users",
                "/api/audit",
                "/api/properties/owner"
            };

            return sensitiveEndpoints.Any(endpoint => 
                path.StartsWithSegments(endpoint, StringComparison.OrdinalIgnoreCase));
        }
    }
}