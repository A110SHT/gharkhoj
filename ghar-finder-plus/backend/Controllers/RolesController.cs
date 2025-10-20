using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Roles controller exposes allowed roles configured in the system
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class RolesController : ControllerBase
    {
        private readonly IRoleService _roleService;
        private readonly ILogger<RolesController> _logger;

        public RolesController(IRoleService roleService, ILogger<RolesController> logger)
        {
            _roleService = roleService;
            _logger = logger;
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
        public IActionResult GetAllowedRoles()
        {
            try
            {
                var roles = _roleService.GetAllowedRoles();
                return ApiResponse.CreateResult(this, Result<IEnumerable<string>>.Ok(roles, 200));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving allowed roles");
                return ApiResponse.CreateResult(this, Result<IEnumerable<string>>.Fail("An error occurred while retrieving roles", 500));
            }
        }
    }
}