using System.Collections.Generic;

namespace GharKhoj.Api.Services
{
    public interface IRoleService
    {
        IReadOnlyCollection<string> GetAllowedRoles();
        bool IsValidRole(string? role);
        bool AddAllowedRole(string role);
        bool RemoveAllowedRole(string role);
    }
}