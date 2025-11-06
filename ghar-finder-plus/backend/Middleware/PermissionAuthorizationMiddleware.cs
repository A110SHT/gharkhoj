using System.Security.Claims;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace GharKhoj.Api.Middleware
{
    public class PermissionAuthorizationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<PermissionAuthorizationMiddleware> _logger;

        public PermissionAuthorizationMiddleware(RequestDelegate next, ILogger<PermissionAuthorizationMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context, GharKhojDbContext db, ISettingsService settings, IAuthService auth)
        {
            var endpoint = context.GetEndpoint();
            if (endpoint == null)
            {
                await _next(context);
                return;
            }

            // Bypass endpoints explicitly marked as [AllowAnonymous]
            if (endpoint.Metadata.GetMetadata<IAllowAnonymous>() != null)
            {
                await _next(context);
                return;
            }

            // Only check MVC endpoints
            var routeEndpoint = endpoint as RouteEndpoint;
            if (routeEndpoint == null)
            {
                await _next(context);
                return;
            }

            var httpMethod = context.Request.Method.ToUpperInvariant();
            var routeTemplate = routeEndpoint.RoutePattern.RawText ?? routeEndpoint.RoutePattern.ToString();

            // Bypass for static files or missing template
            if (string.IsNullOrWhiteSpace(routeTemplate))
            {
                await _next(context);
                return;
            }

            // Feature flag: allow disabling enforcement to preserve current behavior
            // Default to true when setting is missing
            var enforce = await settings.GetSettingAsync("permissions.enforce", true, "System");

            if (!enforce)
            {
                await _next(context);
                return;
            }

            // SuperAdmin bypass
            var userRoles = context.User?.Claims
                .Where(c => c.Type == ClaimTypes.Role || c.Type == "role" || c.Type == "roles")
                .Select(c => c.Value)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList() ?? new List<string>();

            // Fallback: if roles were not attached to context, validate JWT from header
            if (userRoles.Count == 0)
            {
                var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();
                if (!string.IsNullOrWhiteSpace(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                {
                    var token = authHeader.Substring("Bearer ".Length).Trim();
                    if (!string.IsNullOrWhiteSpace(token))
                    {
                        try
                        {
                            var validation = await auth.ValidateTokenAsync(token);
                            if (validation.IsValid)
                            {
                                userRoles = validation.Roles?.Distinct(StringComparer.OrdinalIgnoreCase).ToList() ?? new List<string>();
                            }
                        }
                        catch (Exception ex)
                        {
                            _logger.LogWarning(ex, "Failed to validate token when extracting roles in permission middleware");
                        }
                    }
                }
            }

            if (userRoles.Any(r => string.Equals(r, "SuperAdmin", StringComparison.OrdinalIgnoreCase)))
            {
                await _next(context);
                return;
            }

            // Find tracked endpoint
            var apiEndpoint = await db.ApiEndpoints
                .FirstOrDefaultAsync(a => a.HttpMethod == httpMethod && a.RouteTemplate == routeTemplate);

            if (apiEndpoint == null)
            {
                // Endpoint not tracked -> allow
                await _next(context);
                return;
            }

            // If no permissions are defined for this endpoint yet, allow to preserve current behavior
            var anyDefined = await db.RoleApiPermissions.AnyAsync(p => p.ApiEndpointId == apiEndpoint.Id);
            if (!anyDefined)
            {
                await _next(context);
                return;
            }

            // Map user role names to RoleIds with basic synonyms expansion (owner <-> landlord)
            var lowerRoles = userRoles.Select(r => r.ToLowerInvariant()).Distinct().ToList();
            var roleNameSet = new HashSet<string>(lowerRoles);
            if (roleNameSet.Contains("owner") || roleNameSet.Contains("landlord"))
            {
                roleNameSet.Add("owner");
                roleNameSet.Add("landlord");
            }

            var roleIds = await db.Roles
                .Where(r => roleNameSet.Contains(r.Name.ToLower()))
                .Select(r => r.Id)
                .ToListAsync();

            // Allow when any of the user's roles has explicit allow for this endpoint
            var allowed = await db.RoleApiPermissions
                .AnyAsync(p => p.ApiEndpointId == apiEndpoint.Id && p.IsAllowed && roleIds.Contains(p.RoleId));

            if (allowed)
            {
                await _next(context);
                return;
            }

            // Block and log
            _logger.LogWarning("Permission denied for {Method} {Template} to roles: {Roles}", httpMethod, routeTemplate, string.Join(",", userRoles));
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync("{\"code\":403,\"message\":\"Forbidden: insufficient permissions\"}");
        }
    }
}