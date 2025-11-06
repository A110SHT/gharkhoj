using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IRoleManagementService
    {
        Task<Result<object>> RenameRoleAsync(RoleRenameDto dto);
        Task<Result<object>> RemoveRoleAsync(string role);
        Task<Result<object>> SetFrontendPermissionForRoleAsync(string role, Guid menuId, bool isAllowed);
        Task<Result<object>> GetRoleApiPermissionsAsync(string? role, string? search);
        Task<Result<object>> GetFrontendMenuPathsByRoleAsync(string role);
        Task<Result<object>> GetFrontendMenuIdsByRoleAsync(string role);
        Task<Result<object>> GetAllowedRolesAsync(bool publicOnly);
        Task<Result<object>> AddAllowedRoleAsync(RoleCreateDto dto);
        Task<Result<object>> GetPublicRolesAsync();
        Task<Result<object>> SetPublicFlagAsync(string role, bool isPublic);
    }
}