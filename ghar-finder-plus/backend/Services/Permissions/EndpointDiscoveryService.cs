using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class EndpointDiscoveryService : IEndpointDiscoveryService
    {
        private readonly ILogger<EndpointDiscoveryService> _logger;
        private readonly GharKhojDbContext _db;
        private readonly IEnumerable<EndpointDataSource> _endpointSources;

        public EndpointDiscoveryService(ILogger<EndpointDiscoveryService> logger,
                                        GharKhojDbContext db,
                                        IEnumerable<EndpointDataSource> endpointSources)
        {
            _logger = logger;
            _db = db;
            _endpointSources = endpointSources;
        }

        public async Task<int> SyncEndpointsAsync(CancellationToken cancellationToken = default)
        {
            var endpoints = new List<(string method, string template)>();

            foreach (var source in _endpointSources)
            {
                foreach (var endpoint in source.Endpoints)
                {
                    if (endpoint is RouteEndpoint re)
                    {
                        var httpMethods = endpoint.Metadata
                            .OfType<HttpMethodMetadata>()
                            .FirstOrDefault()?.HttpMethods ?? new[] { "GET" };

                        var template = re.RoutePattern.RawText ?? re.RoutePattern.ToString();
                        foreach (var m in httpMethods)
                        {
                            var method = m.ToUpperInvariant();
                            if (!string.IsNullOrWhiteSpace(template))
                            {
                                endpoints.Add((method, template));
                            }
                        }
                    }
                }
            }

            // Deduplicate
            endpoints = endpoints.Distinct().ToList();

            int created = 0;
            foreach (var (method, template) in endpoints)
            {
                var existing = await _db.ApiEndpoints
                    .FirstOrDefaultAsync(a => a.HttpMethod == method && a.RouteTemplate == template, cancellationToken);

                if (existing == null)
                {
                    _db.ApiEndpoints.Add(new ApiEndpoint
                    {
                        Id = Guid.NewGuid(),
                        HttpMethod = method,
                        RouteTemplate = template,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    });
                    created++;
                }
                else
                {
                    existing.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _db.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("Endpoint discovery synced {Created} new endpoints. Total tracked: {Total}", created, await _db.ApiEndpoints.CountAsync(cancellationToken));
            return created;
        }
    }
}