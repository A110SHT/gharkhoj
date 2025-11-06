using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;
using Microsoft.AspNetCore.Http;

namespace GharKhoj.Api.Services
{
    public interface IUserService
    {
        Task<Result<UserDto>> GetUserByIdAsync(Guid id, Guid? currentUserId, bool isAdmin);
        Task<Result<UserListDto>> GetUsersAsync(int pageNumber, int pageSize, string? search, string? role);
        Task<Result<UserDto>> CreateUserAsync(CreateUserDto createUserDto, Guid adminUserId);
        Task<Result<UserDto>> UpdateUserAsync(Guid id, UpdateUserDto updateUserDto, Guid currentUserId, bool isAdmin);
        Task<Result<UserDto>> UploadAvatarAsync(Guid id, IFormFile file, Guid currentUserId, bool isAdmin);
        Task<Result<string>> DeleteUserAsync(Guid id, Guid adminUserId);
        Task<Result<object>> AssignRoleAsync(AssignRoleDto assignRoleDto, Guid adminUserId);
        Task<Result<object>> RemoveRoleAsync(Guid userId, string role, Guid adminUserId);
        Task<Result<object>> ChangePasswordAsync(Guid userId, ChangePasswordDto changePasswordDto, Guid currentUserId, bool isAdmin);
        // Bulk update roles in a single operation
        Task<Result<UserDto>> UpdateUserRolesAsync(Guid userId, IEnumerable<string> roles, Guid adminUserId);
    }
}