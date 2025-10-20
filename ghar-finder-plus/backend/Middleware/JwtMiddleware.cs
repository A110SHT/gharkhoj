using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GharKhoj.Api.Services;

namespace GharKhoj.Api.Middleware
{
    /// <summary>
    /// JWT middleware for token validation and user context setting
    /// </summary>
    public class JwtMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IConfiguration _configuration;
        private readonly ILogger<JwtMiddleware> _logger;

        public JwtMiddleware(RequestDelegate next, IConfiguration configuration, ILogger<JwtMiddleware> logger)
        {
            _next = next;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context, IAuthService authService)
        {
            var token = ExtractTokenFromRequest(context);

            if (!string.IsNullOrEmpty(token))
            {
                await AttachUserToContext(context, authService, token);
            }

            await _next(context);
        }

        private string? ExtractTokenFromRequest(HttpContext context)
        {
            var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();
            
            if (authHeader != null && authHeader.StartsWith("Bearer "))
            {
                return authHeader.Substring("Bearer ".Length).Trim();
            }

            return null;
        }

        private async Task AttachUserToContext(HttpContext context, IAuthService authService, string token)
        {
            try
            {
                var validationResult = await authService.ValidateTokenAsync(token);

                if (validationResult.IsValid && validationResult.UserId.HasValue)
                {
                    // Create claims identity
                    var claims = new List<Claim>
                    {
                        new Claim("sub", validationResult.UserId.Value.ToString()),
                        new Claim("id", validationResult.UserId.Value.ToString()),
                        new Claim(ClaimTypes.NameIdentifier, validationResult.UserId.Value.ToString())
                    };

                    // Add role claims
                    foreach (var role in validationResult.Roles)
                    {
                        claims.Add(new Claim(ClaimTypes.Role, role));
                        claims.Add(new Claim("role", role));
                    }

                    var identity = new ClaimsIdentity(claims, "jwt");
                    context.User = new ClaimsPrincipal(identity);

                    _logger.LogDebug("User {UserId} authenticated via JWT", validationResult.UserId);
                }
                else
                {
                    _logger.LogWarning("Invalid JWT token: {Error}", validationResult.ErrorMessage);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error validating JWT token");
            }
        }
    }

    /// <summary>
    /// Extension method to register JWT middleware
    /// </summary>
    public static class JwtMiddlewareExtensions
    {
        public static IApplicationBuilder UseJwtMiddleware(this IApplicationBuilder builder)
        {
            return builder.UseMiddleware<JwtMiddleware>();
        }
    }
}