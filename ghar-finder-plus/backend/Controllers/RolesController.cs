using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.DTOs;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Roles controller exposes allowed roles configured in the system
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class RolesController : ControllerBase
    {
        private readonly ILogger<RolesController> _logger;
        private readonly IRoleManagementService _roleManagementService;

        public RolesController(ILogger<RolesController> logger, IRoleManagementService roleManagementService)
        {
            _logger = logger;
            _roleManagementService = roleManagementService;
        }

        /// <summary>
        /// Get the list of allowed roles
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Get allowed roles",
            Description = "Returns the list of roles that can be assigned to users"
        )]
        [SwaggerResponse(200, "Roles retrieved successfully", typeof(IEnumerable<string>))]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetAllowedRoles([FromQuery] bool publicOnly = false)
        {
            try
            {
                var result = await _roleManagementService.GetAllowedRolesAsync(publicOnly);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving allowed roles");
                return ApiResponse.CreateResult(this, Result<IEnumerable<string>>.Fail("An error occurred while retrieving roles", 500));
            }
        }

        /// <summary>
        /// Add a new allowed role (Admin only)
        /// </summary>
        [HttpPost]
        [Authorize]
        [SwaggerOperation(Summary = "Add allowed role", Description = "Adds a new role to the allowed list")]
        [SwaggerResponse(200, "Role added successfully")]
        [SwaggerResponse(400, "Invalid role specified")]
        [SwaggerResponse(409, "Role already exists")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> AddRole([FromBody] RoleCreateDto dto)
        {
            try
            {
                var result = await _roleManagementService.AddAllowedRoleAsync(dto);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error adding allowed role");
                return ApiResponse.CreateResult(this, Result<object>.Fail("An error occurred while adding role", 500));
            }
        }

        /// <summary>
        /// Remove an allowed role (Admin only). Fails if role is assigned to any user.
        /// </summary>
        [HttpDelete("{role}")]
        [Authorize]
        [SwaggerOperation(Summary = "Remove allowed role", Description = "Removes a role from the allowed list and unassigns it from users")]
        [SwaggerResponse(200, "Role removed successfully")]
        [SwaggerResponse(400, "Invalid role")]
        [SwaggerResponse(404, "Role not found in dynamic list")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> RemoveRole(string role)
        {
            try
            {
                var result = await _roleManagementService.RemoveRoleAsync(role);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error removing allowed role");
                return ApiResponse.CreateResult(this, Result<object>.Fail("An error occurred while removing role", 500));
            }
        }

        /// <summary>
        /// Get publicly registerable roles
        /// </summary>
        [HttpGet("public")]
        [AllowAnonymous]
        [SwaggerOperation(Summary = "Get public roles", Description = "Returns the subset of allowed roles marked as publicly registerable")]
        [SwaggerResponse(200, "Public roles retrieved successfully", typeof(IEnumerable<string>))]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetPublicRoles()
        {
            try
            {
                var result = await _roleManagementService.GetPublicRolesAsync();
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving public roles");
                return ApiResponse.CreateResult(this, Result<IEnumerable<string>>.Fail("An error occurred while retrieving public roles", 500));
            }
        }

        /// <summary>
        /// Set a role's public registration flag (Admin only)
        /// </summary>
        [HttpPut("public/{role}")]
        [Authorize]
        [SwaggerOperation(Summary = "Set public flag", Description = "Marks an allowed role as publicly registerable or not")]
        [SwaggerResponse(200, "Role public flag updated successfully")]
        [SwaggerResponse(400, "Invalid role or not allowed")]
        [SwaggerResponse(404, "Role not found in allowed list")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> SetPublicFlag([FromRoute] string role, [FromBody] RolePublicUpdateDto dto)
        {
            try
            {
                var result = await _roleManagementService.SetPublicFlagAsync(role, dto.IsPublic);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating role public flag");
                return ApiResponse.CreateResult(this, Result<object>.Fail("An error occurred while updating public flag", 500));
            }
        }

        /// <summary>
        /// Rename a dynamic allowed role (Admin only)
        /// </summary>
        [HttpPut("rename")]
        [Authorize]
        [SwaggerOperation(Summary = "Rename role", Description = "Renames a role in the dynamic allowed list and updates users/public list accordingly")]
        [SwaggerResponse(200, "Role renamed successfully")]
        [SwaggerResponse(400, "Invalid role or conflict")]
        [SwaggerResponse(404, "Role not found in dynamic list")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> RenameRole([FromBody] RoleRenameDto dto)
        {
            try
            {
                var result = await _roleManagementService.RenameRoleAsync(dto);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error renaming role");
                return ApiResponse.CreateResult(this, Result<object>.Fail("An error occurred while renaming the role", 500));
            }
        }
        
        [HttpGet("{role}/frontend-permissions")]
        [Authorize]
        [SwaggerOperation(Summary = "Get allowed frontend menu paths for role", Description = "Returns allowed menu paths for the specified role to drive UI visibility")]
        public async Task<IActionResult> GetFrontendMenuPathsByRole([FromRoute] string role)
        {
            if (string.IsNullOrWhiteSpace(role))
            {
                return ApiResponse.CreateResult(this, Result<object>.Fail("Role is required", 400));
            }
            var normalized = role.Trim();

            var result = await _roleManagementService.GetFrontendMenuPathsByRoleAsync(normalized);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get allowed frontend menu IDs for role
        /// </summary>
        [HttpGet("{role}/frontend-permissions/ids")]
        [Authorize]
        [SwaggerOperation(Summary = "Get allowed frontend menu IDs for role", Description = "Returns allowed menu IDs for the specified role to drive UI visibility")]
        public async Task<IActionResult> GetFrontendMenuIdsByRole([FromRoute] string role)
        {
            if (string.IsNullOrWhiteSpace(role))
            {
                return ApiResponse.CreateResult(this, Result<object>.Fail("Role is required", 400));
            }
            var normalized = role.Trim();

            var result = await _roleManagementService.GetFrontendMenuIdsByRoleAsync(normalized);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Set allowed state of a frontend menu for a role (upsert)
        /// </summary>
        public class FrontendPermissionUpdateDto
        {
            public bool IsAllowed { get; set; }
        }

        [HttpPost("{role}/frontend-permissions/{menuId}")]
        [Authorize]
        [SwaggerOperation(Summary = "Toggle frontend permission", Description = "Creates or updates a role's permission for a specific frontend menu and syncs backend API permissions")]
        public async Task<IActionResult> SetFrontendPermissionForRole([FromRoute] string role, [FromRoute] Guid menuId, [FromBody] FrontendPermissionUpdateDto dto)
        {
            if (string.IsNullOrWhiteSpace(role))
            {
                return ApiResponse.CreateResult(this, Result<object>.Fail("Role is required", 400));
            }
            var normalized = role.Trim();

            var result = await _roleManagementService.SetFrontendPermissionForRoleAsync(normalized, menuId, dto?.IsAllowed ?? false);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// List role API permissions with optional filters
        /// </summary>
        [HttpGet("api-permissions")]
        [Authorize]
        [SwaggerOperation(Summary = "List role API permissions", Description = "Joins Roles, RoleApiPermissions, and ApiEndpoints with optional role and search filters")]
        public async Task<IActionResult> GetRoleApiPermissions([FromQuery] string? role, [FromQuery] string? search)
        {
            var result = await _roleManagementService.GetRoleApiPermissionsAsync(role, search);
            return ApiResponse.CreateResult(this, result);
        }
    }
}