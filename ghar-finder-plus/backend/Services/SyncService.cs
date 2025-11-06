using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using System.Linq;
using Microsoft.AspNetCore.Http.Metadata;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class SyncService : ISyncService
    {
        private readonly ILogger<SyncService> _logger;
        private readonly GharKhojDbContext _db;
        private readonly IEnumerable<EndpointDataSource> _endpointSources;

        public SyncService(ILogger<SyncService> logger,
                           GharKhojDbContext db,
                           IEnumerable<EndpointDataSource> endpointSources)
        {
            _logger = logger;
            _db = db;
            _endpointSources = endpointSources;
        }

        public async Task<Result<object>> SyncBackendEndpointsAsync()
        {
            try
            {
                var discovered = new List<ApiEndpoint>();
                foreach (var source in _endpointSources)
                {
                    foreach (var endpoint in source.Endpoints.OfType<RouteEndpoint>())
                    {
                        var pattern = endpoint.RoutePattern.RawText ?? endpoint.RoutePattern.ToString();
                        var meta = endpoint.Metadata.OfType<HttpMethodMetadata>().FirstOrDefault();
                        var methods = meta?.HttpMethods?.ToList() ?? new List<string> { "GET" };
                        var controllerAction = endpoint.Metadata.OfType<ControllerActionDescriptor>().FirstOrDefault();
                        var controllerName = controllerAction?.ControllerName ?? "Unknown";
                        var actionName = controllerAction?.ActionName ?? "Unknown";

                        foreach (var method in methods)
                        {
                            discovered.Add(new ApiEndpoint
                            {
                                Controller = controllerName,
                                Action = actionName,
                                HttpMethod = method.ToUpperInvariant(),
                                RouteTemplate = pattern
                            });
                        }
                    }
                }

                var existing = await _db.ApiEndpoints.AsNoTracking().ToListAsync();
                var created = 0;
                var updated = 0;

                foreach (var ep in discovered.DistinctBy(x => new { x.RouteTemplate, x.HttpMethod }))
                {
                    var match = existing.FirstOrDefault(x => x.RouteTemplate == ep.RouteTemplate && x.HttpMethod == ep.HttpMethod);
                    if (match == null)
                    {
                        _db.ApiEndpoints.Add(new ApiEndpoint
                        {
                            Id = Guid.NewGuid(),
                            RouteTemplate = ep.RouteTemplate,
                            HttpMethod = ep.HttpMethod,
                            Controller = ep.Controller,
                            Action = ep.Action,
                            IsActive = true,
                            CreatedAt = DateTime.UtcNow,
                            UpdatedAt = DateTime.UtcNow
                        });
                        created++;
                    }
                    else
                    {
                        bool needUpdate = (match.Controller != ep.Controller) || (match.Action != ep.Action) || !match.IsActive;
                        if (needUpdate)
                        {
                            match.Controller = ep.Controller;
                            match.Action = ep.Action;
                            match.IsActive = true;
                            match.UpdatedAt = DateTime.UtcNow;
                            _db.ApiEndpoints.Update(match);
                            updated++;
                        }
                    }
                }

                await _db.SaveChangesAsync();
                return Result<object>.Ok(new { created, updated, total = created + updated }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error syncing backend endpoints");
                return Result<object>.Fail("Failed to sync backend endpoints", 500);
            }
        }

        public async Task<Result<List<ApiEndpoint>>> GetBackendEndpointsAsync()
        {
            try
            {
                var list = await _db.ApiEndpoints
                    .OrderBy(x => x.Controller)
                    .ThenBy(x => x.Action)
                    .ThenBy(x => x.HttpMethod)
                    .ToListAsync();
                return Result<List<ApiEndpoint>>.Ok(list, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving backend endpoints");
                return Result<List<ApiEndpoint>>.Fail("Failed to retrieve backend endpoints", 500);
            }
        }

        public async Task<Result<object>> SyncFrontendPathsAsync(List<string> paths)
        {
            try
            {
                if (paths == null || paths.Count == 0)
                    return Result<object>.Fail("No paths provided", 400);

                var existing = await _db.FrontendMenus.AsNoTracking().ToListAsync();
                var created = 0;
                var updated = 0;

                foreach (var raw in paths)
                {
                    var path = raw?.Trim();
                    if (string.IsNullOrWhiteSpace(path)) continue;

                    var key = path.Trim('/').Replace('/', ':').ToLowerInvariant();
                    var displayName = path.Trim('/').Split('/', StringSplitOptions.RemoveEmptyEntries).LastOrDefault() ?? path.Trim('/');

                    var match = existing.FirstOrDefault(x => x.Path != null && x.Path.Equals(path, StringComparison.OrdinalIgnoreCase));
                    if (match == null)
                    {
                        _db.FrontendMenus.Add(new FrontendMenu
                        {
                            Id = Guid.NewGuid(),
                            Key = key,
                            DisplayName = displayName,
                            Path = path,
                            Type = FrontendItemType.Page,
                            IsActive = true,
                            SortOrder = 0,
                            CreatedAt = DateTime.UtcNow,
                            UpdatedAt = DateTime.UtcNow
                        });
                        created++;
                    }
                    else
                    {
                        match.Key = key;
                        match.DisplayName = displayName;
                        match.Type = FrontendItemType.Page;
                        match.IsActive = true;
                        match.UpdatedAt = DateTime.UtcNow;
                        _db.FrontendMenus.Update(match);
                        updated++;
                    }
                }

                await _db.SaveChangesAsync();
                return Result<object>.Ok(new { created, updated, total = created + updated }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error syncing frontend paths");
                return Result<object>.Fail("Failed to sync frontend paths", 500);
            }
        }
    }
}