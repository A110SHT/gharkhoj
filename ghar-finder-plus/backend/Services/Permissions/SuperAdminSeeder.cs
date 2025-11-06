using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class SuperAdminSeeder : ISuperAdminSeeder
    {
        private readonly ILogger<SuperAdminSeeder> _logger;
        private readonly GharKhojDbContext _db;

        public SuperAdminSeeder(ILogger<SuperAdminSeeder> logger, GharKhojDbContext db)
        {
            _logger = logger;
            _db = db;
        }

        public async Task SeedAsync(CancellationToken cancellationToken = default)
        {
            var superRoleName = "SuperAdmin";

            // Ensure SuperAdmin role exists (get or create)
            var roleEntity = await _db.Roles
                .FirstOrDefaultAsync(r => r.Name.ToLower() == superRoleName.ToLower(), cancellationToken);
            if (roleEntity == null)
            {
                roleEntity = new Role
                {
                    Id = Guid.NewGuid(),
                    Name = superRoleName,
                    Description = "System Super Administrator"
                };
                _db.Roles.Add(roleEntity);
                await _db.SaveChangesAsync(cancellationToken);
                _logger.LogInformation("Created missing role '{Role}' during seeding.", superRoleName);
            }

            var endpointIds = await _db.ApiEndpoints
                .Select(a => a.Id)
                .ToListAsync(cancellationToken);

            // Gather existing permissions to avoid duplicates
            var existingAllowed = await _db.RoleApiPermissions
                .Where(rap => rap.RoleId == roleEntity.Id && rap.IsAllowed)
                .Select(rap => rap.ApiEndpointId)
                .ToListAsync(cancellationToken);
            var existingSet = existingAllowed.ToHashSet();

            int created = 0;
            foreach (var eid in endpointIds)
            {
                if (!existingSet.Contains(eid))
                {
                    _db.RoleApiPermissions.Add(new RoleApiPermission
                    {
                        Id = Guid.NewGuid(),
                        RoleId = roleEntity.Id,
                        ApiEndpointId = eid,
                        IsAllowed = true,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    });
                    created++;
                }
            }

            if (created > 0)
            {
                await _db.SaveChangesAsync(cancellationToken);
                _logger.LogInformation("SuperAdmin seeding granted access to {Count} endpoints", created);
            }
            else
            {
                _logger.LogInformation("SuperAdmin seeding found no new endpoints to grant.");
            }
        }
    }
}