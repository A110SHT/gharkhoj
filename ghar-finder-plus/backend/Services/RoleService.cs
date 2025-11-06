using Microsoft.Extensions.Configuration;
using System.Collections.Generic;
using System.Linq;

namespace GharKhoj.Api.Services
{
    public class RoleService : IRoleService
    {
        private readonly HashSet<string> _allowedRoles;

        public RoleService(IConfiguration configuration)
        {
            var roles = configuration.GetSection("Roles:Allowed").Get<string[]>() ??
                        new[] { "Landlord", "Tenant", "Agent" };
            _allowedRoles = new HashSet<string>(roles.Select(r => r.Trim()),
                System.StringComparer.OrdinalIgnoreCase);
        }

        public IReadOnlyCollection<string> GetAllowedRoles() => _allowedRoles.ToList();

        public bool IsValidRole(string? role)
        {
            if (string.IsNullOrWhiteSpace(role)) return false;
            return _allowedRoles.Contains(role);
        }

        // Add dynamic role to allowed set
        public bool AddAllowedRole(string role)
        {
            if (string.IsNullOrWhiteSpace(role)) return false;
            return _allowedRoles.Add(role.Trim());
        }

        // Remove role from allowed set
        public bool RemoveAllowedRole(string role)
        {
            if (string.IsNullOrWhiteSpace(role)) return false;
            return _allowedRoles.Remove(role.Trim());
        }
    }
}