using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.DTOs;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// User management controller for user administration and profile management
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("User management endpoints for user administration and profile operations")]
    public class UsersController : ControllerBase
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<UsersController> _logger;
        private readonly IUserService _userService;
        private readonly IFileUploadService _fileUploadService;

        public UsersController(GharKhojDbContext context, IMapper mapper, ILogger<UsersController> logger, IUserService userService, IFileUploadService fileUploadService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _userService = userService;
            _fileUploadService = fileUploadService;
        }

        /// <summary>
        /// Get all users with pagination and filtering (Admin only)
        /// </summary>
        /// <param name="pageNumber">Page number for pagination (default: 1)</param>
        /// <param name="pageSize">Number of items per page (default: 10)</param>
        /// <param name="search">Search term for user email or full name</param>
        /// <param name="role">Filter by user role (admin, landlord, tenant)</param>
        /// <returns>Paginated list of users with their roles and basic information</returns>
        /// <response code="200">Users retrieved successfully</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - admin access required</response>
        /// <response code="500">Internal server error</response>
        [HttpGet]
        [Authorize]
        [SwaggerOperation(
            Summary = "Get All Users",
            Description = "Retrieves a paginated list of all users with optional search and role filtering. Admin access required."
        )]
        [SwaggerResponse(200, "Users retrieved successfully", typeof(UserListDto))]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - admin access required")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] string? role = null)
        {
            var result = await _userService.GetUsersAsync(pageNumber, pageSize, search, role);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get a specific user by their unique identifier
        /// </summary>
        /// <param name="id">The unique identifier of the user</param>
        /// <returns>User details including roles and profile information</returns>
        /// <response code="200">User retrieved successfully</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - can only access own profile unless admin</response>
        /// <response code="404">User not found</response>
        /// <response code="500">Internal server error</response>
        [HttpGet("{id}")]
        [SwaggerOperation(
            Summary = "Get User by ID",
            Description = "Retrieves detailed information about a specific user. Users can only access their own profile unless they are admins."
        )]
        [SwaggerResponse(200, "User retrieved successfully", typeof(UserDto))]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - can only access own profile unless admin")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetUser(Guid id)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin") || User.IsInRole("SuperAdmin");
            var result = await _userService.GetUserByIdAsync(id, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Create a new user (Admin only)
        /// </summary>
        /// <param name="createUserDto">User creation data including email, name, and roles</param>
        /// <returns>The newly created user with assigned roles</returns>
        /// <response code="201">User created successfully</response>
        /// <response code="400">Invalid user data or email already exists</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - admin access required</response>
        /// <response code="500">Internal server error</response>
        [HttpPost]
        [Authorize]
        [SwaggerOperation(
            Summary = "Create New User",
            Description = "Creates a new user account with specified roles. Admin access required."
        )]
        [SwaggerResponse(201, "User created successfully", typeof(UserDto))]
        [SwaggerResponse(400, "Invalid user data or email already exists")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - admin access required")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> CreateUser(CreateUserDto createUserDto)
        {
            var adminUserId = User.GetCurrentUserId();
            var result = await _userService.CreateUserAsync(createUserDto, adminUserId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Update user profile
        /// </summary>
        /// <param name="id">The unique identifier of the user to update</param>
        /// <param name="updateUserDto">User update data including name, phone, and avatar</param>
        /// <returns>The updated user information</returns>
        /// <response code="200">User updated successfully</response>
        /// <response code="400">Invalid user data</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - can only update own profile unless admin</response>
        /// <response code="404">User not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPut("{id}")]
        [SwaggerOperation(
            Summary = "Update User Profile",
            Description = "Updates user profile information. Users can only update their own profile unless they are admins."
        )]
        [SwaggerResponse(200, "User updated successfully", typeof(UserDto))]
        [SwaggerResponse(400, "Invalid user data")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - can only update own profile unless admin")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> UpdateUser(Guid id, UpdateUserDto updateUserDto)
        {
            var currentUserId = User.GetCurrentUserId();
           var isAdmin = User.IsInRole("Admin") || User.IsInRole("SuperAdmin");
            var result = await _userService.UpdateUserAsync(id, updateUserDto, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Upload and set user avatar image
        /// </summary>
        /// <param name="id">The unique identifier of the user</param>
        /// <param name="file">Avatar image file</param>
        /// <returns>Updated user with avatarUrl</returns>
        /// <response code="200">Avatar uploaded and user updated successfully</response>
        /// <response code="400">Invalid image file</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - can only update own profile unless admin</response>
        /// <response code="404">User not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPost("{id}/avatar")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadAvatar(Guid id, IFormFile file)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _userService.UploadAvatarAsync(id, file, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }


        [HttpDelete("{id}")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Delete User",
            Description = "Deletes a user account. Admins cannot delete their own account. Admin access required."
        )]
        [SwaggerResponse(204, "User deleted successfully")]
        [SwaggerResponse(400, "Cannot delete own account")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - admin access required")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> DeleteUser(Guid id)
        {
            var adminUserId = User.GetCurrentUserId();
            var result = await _userService.DeleteUserAsync(id, adminUserId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Assign role to user (Admin only)
        /// </summary>
        /// <param name="assignRoleDto">Role assignment data including user ID and role</param>
        /// <returns>Success message confirming role assignment</returns>
        /// <response code="200">Role assigned successfully</response>
        /// <response code="400">User already has the role or invalid data</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - admin access required</response>
        /// <response code="404">User not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPost("assign-role")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Assign Role to User",
            Description = "Assigns a specific role to a user. Admin access required."
        )]
        [SwaggerResponse(200, "Role assigned successfully")]
        [SwaggerResponse(400, "User already has the role or invalid data")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - admin access required")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> AssignRole(AssignRoleDto assignRoleDto)
        {
            var adminUserId = User.GetCurrentUserId();
            var result = await _userService.AssignRoleAsync(assignRoleDto, adminUserId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Remove role from user (Admin only)
        /// </summary>
        /// <param name="userId">The unique identifier of the user</param>
        /// <param name="role">The role to remove (admin, landlord, tenant)</param>
        /// <returns>Success message confirming role removal</returns>
        /// <response code="200">Role removed successfully</response>
        /// <response code="400">Invalid role specified</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - admin access required</response>
        /// <response code="404">User does not have the specified role</response>
        /// <response code="500">Internal server error</response>
        [HttpDelete("{userId}/roles/{role}")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Remove Role from User",
            Description = "Removes a specific role from a user. Admin access required."
        )]
        [SwaggerResponse(200, "Role removed successfully")]
        [SwaggerResponse(400, "Invalid role specified")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - admin access required")]
        [SwaggerResponse(404, "User does not have the specified role")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> RemoveRole(Guid userId, string role)
        {
            var adminUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin") || User.IsInRole("SuperAdmin");
            var result = await _userService.RemoveRoleAsync(userId, role, adminUserId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Update roles for a user in bulk (Admin only)
        /// </summary>
        /// <param name="userId">The unique identifier of the user</param>
        /// <param name="dto">Payload containing the complete set of desired roles</param>
        /// <returns>Updated user with final roles</returns>
        /// <response code="200">Roles updated successfully</response>
        /// <response code="400">Invalid role specified or removal of SuperAdmin attempted</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - admin access required</response>
        /// <response code="404">User not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPut("{userId}/roles")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Bulk Update User Roles",
            Description = "Updates the user's roles in a single operation by providing the complete list of desired roles. Admin access required."
        )]
        [SwaggerResponse(200, "Roles updated successfully", typeof(UserDto))]
        [SwaggerResponse(400, "Invalid role specified or removal of SuperAdmin attempted")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - admin access required")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> UpdateUserRoles(Guid userId, UpdateUserRolesDto dto)
        {
            var adminUserId = User.GetCurrentUserId();
            var result = await _userService.UpdateUserRolesAsync(userId, dto.Roles, adminUserId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Change user password
        /// </summary>
        /// <param name="id">The unique identifier of the user</param>
        /// <param name="dto">Password change payload</param>
        /// <returns>Success message on password update</returns>
        /// <response code="200">Password changed successfully</response>
        /// <response code="400">Invalid request or incorrect current password</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - can only change own password unless admin</response>
        /// <response code="404">User not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPost("{id}/change-password")]
        [SwaggerOperation(
            Summary = "Change User Password",
            Description = "Changes the password for the specified user. Users can change their own password; admins can change any user's password."
        )]
        [SwaggerResponse(200, "Password changed successfully")]
        [SwaggerResponse(400, "Invalid request or incorrect current password")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - can only change own password unless admin")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> ChangePassword(Guid id, ChangePasswordDto dto)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin") || User.IsInRole("SuperAdmin");
            var result = await _userService.ChangePasswordAsync(id, dto, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        
    }
}