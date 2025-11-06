using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http;
using AutoMapper;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// User service implementing user retrieval and business checks.
    /// </summary>
    public class UserService : IUserService
    {
        private readonly GharKhojDbContext _context;
        private readonly ILogger<UserService> _logger;
        private readonly IMapper _mapper;
        private readonly IFileUploadService _fileUploadService;
        private readonly IRoleService _roleService;
        private readonly IAuthService _authService;

        public UserService(GharKhojDbContext context, ILogger<UserService> logger, IMapper mapper, IFileUploadService fileUploadService, IRoleService roleService, IAuthService authService)
        {
            _context = context;
            _logger = logger;
            _mapper = mapper;
            _fileUploadService = fileUploadService;
            _roleService = roleService;
            _authService = authService;
        }

        public async Task<Result<UserDto>> GetUserByIdAsync(Guid id, Guid? currentUserId, bool isAdmin)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == id);

                if (user == null)
                {
                    return Result<UserDto>.Fail($"User with ID {id} not found", 404);
                }

                if (!isAdmin && currentUserId.HasValue && currentUserId.Value != id)
                {
                    return Result<UserDto>.Fail("You can only access your own profile", 403);
                }

                var dto = _mapper.Map<UserDto>(user);
                return Result<UserDto>.Ok(dto, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user {UserId}", id);
                return Result<UserDto>.Fail("An error occurred while retrieving the user", 500);
            }
        }

        public async Task<Result<UserListDto>> GetUsersAsync(int pageNumber, int pageSize, string? search, string? role)
        {
            try
            {
                var query = _context.Users
                    .Include(u => u.UserRoles)
                    .AsQueryable();

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(u => u.Email.Contains(search) ||
                                           (u.FullName != null && u.FullName.Contains(search)));
                }

                if (!string.IsNullOrEmpty(role))
                {
                    var roleLower = role.ToLower();
                    query = query.Where(u => u.UserRoles.Any(ur => ur.Role.ToLower() == roleLower));
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var users = await query
                    .OrderBy(u => u.Email)
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var userDtos = _mapper.Map<List<UserDto>>(users);

                var dto = new UserListDto
                {
                    Users = userDtos,
                    TotalCount = totalCount,
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<UserListDto>.Ok(dto, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving users");
                return Result<UserListDto>.Fail("An error occurred while retrieving users", 500);
            }
        }

        public async Task<Result<UserDto>> CreateUserAsync(CreateUserDto createUserDto, Guid adminUserId)
        {
            try
            {
                if (await _context.Users.AnyAsync(u => u.Email == createUserDto.Email))
                {
                    return Result<UserDto>.Fail("A user with this email already exists", 400);
                }

                var user = _mapper.Map<User>(createUserDto);

                // If admin sets IsVerified, mark email verified and activate account
                if (createUserDto.IsVerified)
                {
                    user.IsEmailVerified = true;
                    user.Status = UserStatus.Active;
                    user.EmailVerificationToken = null;
                    user.EmailVerificationTokenExpiry = null;
                }

                _context.Users.Add(user);

                foreach (var role in createUserDto.Roles)
                {
                    // Validate role using role service
                    if (!_roleService.IsValidRole(role))
                    {
                        return Result<UserDto>.Fail($"Invalid role specified: {role}", 400);
                    }
                    var userRole = new UserRole
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id,
                        Role = role,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.UserRoles.Add(userRole);
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation("User created: {Email} by {AdminId}", user.Email, adminUserId);

                var createdUser = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstAsync(u => u.Id == user.Id);

                var userDto = _mapper.Map<UserDto>(createdUser);
                return Result<UserDto>.Ok(userDto, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating user");
                return Result<UserDto>.Fail("An error occurred while creating the user", 500);
            }
        }

        public async Task<Result<UserDto>> UpdateUserAsync(Guid id, UpdateUserDto updateUserDto, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == id);

                if (user == null)
                {
                    return Result<UserDto>.Fail($"User with ID {id} not found", 404);
                }

                if (!isAdmin && currentUserId != id)
                {
                    return Result<UserDto>.Fail("You can only update your own profile", 403);
                }

                _mapper.Map(updateUserDto, user);
                user.UpdatedAt = DateTime.UtcNow;

                // Handle email verification toggle (admin only)
                if (updateUserDto.IsVerified.HasValue)
                {
                    if (!isAdmin)
                    {
                        return Result<UserDto>.Fail("Only admins can change verification status", 403);
                    }

                    if (updateUserDto.IsVerified.Value)
                    {
                        user.IsEmailVerified = true;
                        user.Status = UserStatus.Active;
                        user.EmailVerificationToken = null;
                        user.EmailVerificationTokenExpiry = null;
                    }
                    else
                    {
                        user.IsEmailVerified = false;
                        user.Status = UserStatus.PendingVerification;
                        user.EmailVerificationToken = null;
                        user.EmailVerificationTokenExpiry = null;
                    }
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation("User updated: {UserId} by {UpdatedBy}", id, currentUserId);

                var userDto = _mapper.Map<UserDto>(user);
                return Result<UserDto>.Ok(userDto, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating user {UserId}", id);
                return Result<UserDto>.Fail("An error occurred while updating the user", 500);
            }
        }

        public async Task<Result<UserDto>> UploadAvatarAsync(Guid id, IFormFile file, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == id);

                if (user == null)
                {
                    return Result<UserDto>.Fail($"User with ID {id} not found", 404);
                }

                if (!isAdmin && currentUserId != id)
                {
                    return Result<UserDto>.Fail("You can only update your own profile", 403);
                }

                // Validate and upload avatar via FileUploadService
                // Note: Using controller-injected service earlier; here we need IFileUploadService
                // We'll validate via an injected service in constructor
                if (_fileUploadService == null || !_fileUploadService.IsValidImageFile(file))
                {
                    return Result<UserDto>.Fail("Invalid image file", 400);
                }

                var fileName = await _fileUploadService.UploadImageAsync(file, folder: "avatars");
                var avatarUrl = _fileUploadService.GetImageUrl(fileName, folder: "avatars");

                user.AvatarUrl = avatarUrl;
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("User avatar updated: {UserId} by {UpdatedBy}", id, currentUserId);

                var userDto = _mapper.Map<UserDto>(user);
                return Result<UserDto>.Ok(userDto, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error uploading avatar for user {UserId}", id);
                return Result<UserDto>.Fail("An error occurred while uploading the avatar", 500);
            }
        }

        public async Task<Result<string>> DeleteUserAsync(Guid id, Guid adminUserId)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == id);

                if (user == null)
                {
                    return Result<string>.Fail($"User with ID {id} not found", 404);
                }

                if (adminUserId == id)
                {
                    return Result<string>.Fail("You cannot delete your own account", 400);
                }

                if (user.UserRoles.Any(ur => string.Equals(ur.Role, "SuperAdmin", StringComparison.OrdinalIgnoreCase)))
                {
                    return Result<string>.Fail("SuperAdmin users cannot be deleted", 400);
                }

                user.IsDeleted = true;
                user.IsActive = false;
                user.DeletedOn = DateTime.UtcNow;
                user.DeletedBy = adminUserId;
                await _context.SaveChangesAsync();

                _logger.LogInformation("User deleted: {UserId} by {AdminId}", id, adminUserId);

                return Result<string>.Ok("User deleted", 204);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting user {UserId}", id);
                return Result<string>.Fail("An error occurred while deleting the user", 500);
            }
        }

        public async Task<Result<object>> AssignRoleAsync(AssignRoleDto assignRoleDto, Guid adminUserId)
        {
            try
            {
                var user = await _context.Users.FindAsync(assignRoleDto.UserId);
                if (user == null)
                {
                    return Result<object>.Fail($"User with ID {assignRoleDto.UserId} not found", 404);
                }

                if (!_roleService.IsValidRole(assignRoleDto.Role))
                {
                    return Result<object>.Fail($"Invalid role specified: {assignRoleDto.Role}", 400);
                }
                var existingRole = await _context.UserRoles
                    .FirstOrDefaultAsync(ur => ur.UserId == assignRoleDto.UserId && ur.Role == assignRoleDto.Role);

                if (existingRole != null)
                {
                    return Result<object>.Fail($"User already has the {assignRoleDto.Role} role", 400);
                }

                var userRole = new UserRole
                {
                    Id = Guid.NewGuid(),
                    UserId = assignRoleDto.UserId,
                    Role = assignRoleDto.Role,
                    CreatedAt = DateTime.UtcNow
                };

                _context.UserRoles.Add(userRole);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Role {Role} assigned to user {UserId} by {AdminId}", assignRoleDto.Role, assignRoleDto.UserId, adminUserId);

                return Result<object>.Ok(new { message = $"Role {assignRoleDto.Role} assigned successfully" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error assigning role to user");
                return Result<object>.Fail("An error occurred while assigning the role", 500);
            }
        }

        public async Task<Result<object>> RemoveRoleAsync(Guid userId, string role, Guid adminUserId)
        {
            try
            {
                if (string.Equals(role, "SuperAdmin", StringComparison.OrdinalIgnoreCase))
                {
                    return Result<object>.Fail("SuperAdmin role cannot be removed", 400);
                }

                var userRole = await _context.UserRoles
                    .FirstOrDefaultAsync(ur => ur.UserId == userId && ur.Role.ToLower() == role.ToLower());

                if (userRole == null)
                {
                    return Result<object>.Fail($"User does not have the {role} role", 404);
                }

                userRole.IsDeleted = true;
                userRole.IsActive = false;
                userRole.DeletedOn = DateTime.UtcNow;
                userRole.DeletedBy = adminUserId;
                await _context.SaveChangesAsync();

                _logger.LogInformation("Role {Role} removed from user {UserId} by {AdminId}", role, userId, adminUserId);

                return Result<object>.Ok(new { message = $"Role {role} removed successfully" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error removing role from user");
                return Result<object>.Fail("An error occurred while removing the role", 500);
            }
        }

        // Bulk update roles for a user in a single operation
        public async Task<Result<UserDto>> UpdateUserRolesAsync(Guid userId, IEnumerable<string> roles, Guid adminUserId)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == userId);

                if (user == null)
                {
                    return Result<UserDto>.Fail($"User with ID {userId} not found", 404);
                }

                var desired = roles?.Select(r => r.Trim()).Where(r => !string.IsNullOrWhiteSpace(r)).ToList() ?? new List<string>();
                // Validate all roles
                foreach (var role in desired)
                {
                    if (!_roleService.IsValidRole(role))
                    {
                        return Result<UserDto>.Fail($"Invalid role specified: {role}", 400);
                    }
                }

                var existingLower = user.UserRoles.Select(ur => ur.Role.ToLower()).ToHashSet();
                var desiredLower = desired.Select(r => r.ToLower()).ToHashSet();

                // Prevent removing SuperAdmin via bulk update
                var hasSuperAdmin = existingLower.Contains("superadmin");
                var wantsSuperAdmin = desiredLower.Contains("superadmin");
                if (hasSuperAdmin && !wantsSuperAdmin)
                {
                    return Result<UserDto>.Fail("SuperAdmin role cannot be removed", 400);
                }

                // Compute diffs
                var toAdd = desiredLower.Except(existingLower).ToList();
                var toRemove = existingLower.Except(desiredLower).ToList();

                // Add roles
                foreach (var roleLower in toAdd)
                {
                    var original = desired.First(r => r.Equals(roleLower, StringComparison.OrdinalIgnoreCase));
                    _context.UserRoles.Add(new Models.UserRole
                    {
                        Id = Guid.NewGuid(),
                        UserId = user.Id,
                        Role = original,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                // Remove roles (except SuperAdmin already blocked)
                foreach (var roleLower in toRemove)
                {
                    var ur = user.UserRoles.FirstOrDefault(x => x.Role.ToLower() == roleLower);
                    if (ur != null)
                    {
                        ur.IsDeleted = true;
                        ur.IsActive = false;
                        ur.DeletedOn = DateTime.UtcNow;
                        ur.DeletedBy = adminUserId;
                    }
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation("Roles updated for user {UserId} by {AdminId}: add={Add}, remove={Remove}", userId, adminUserId, toAdd.Count, toRemove.Count);

                // Reload and map
                var updatedUser = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == userId);

                var dto = _mapper.Map<UserDto>(updatedUser!);
                return Result<UserDto>.Ok(dto, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating roles for user {UserId}", userId);
                return Result<UserDto>.Fail("An error occurred while updating roles", 500);
            }
        }

        public async Task<Result<object>> ChangePasswordAsync(Guid userId, ChangePasswordDto changePasswordDto, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
                if (user == null)
                {
                    return Result<object>.Fail($"User with ID {userId} not found", 404);
                }

                var changingOwnPassword = currentUserId == userId;

                if (!isAdmin && !changingOwnPassword)
                {
                    return Result<object>.Fail("You can only change your own password", 403);
                }

                // Defensive validation (model binding also validates)
                if (string.IsNullOrWhiteSpace(changePasswordDto.NewPassword) || changePasswordDto.NewPassword.Length < 6)
                {
                    return Result<object>.Fail("New password must be at least 6 characters", 400);
                }

                if (changePasswordDto.NewPassword != changePasswordDto.ConfirmNewPassword)
                {
                    return Result<object>.Fail("Passwords do not match", 400);
                }

                // Admins can change other users' passwords without current password
                var mustVerifyCurrent = !isAdmin || changingOwnPassword;
                if (mustVerifyCurrent)
                {
                    if (string.IsNullOrWhiteSpace(changePasswordDto.CurrentPassword))
                    {
                        return Result<object>.Fail("Current password is required", 400);
                    }
                    var verified = _authService.VerifyPassword(changePasswordDto.CurrentPassword, user.PasswordHash);
                    if (!verified)
                    {
                        return Result<object>.Fail("Current password is incorrect", 400);
                    }
                }

                user.PasswordHash = _authService.HashPassword(changePasswordDto.NewPassword);
                user.PasswordResetToken = null;
                user.FailedLoginAttempts = 0;
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Password changed for user {UserId} by {ActorId} (admin: {IsAdmin})", userId, currentUserId, isAdmin);

                return Result<object>.Ok(new { message = "Password updated successfully" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error changing password for user {UserId}", userId);
                return Result<object>.Fail("An error occurred while changing the password", 500);
            }
        }
    }
}