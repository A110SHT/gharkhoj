using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Data;
using Microsoft.EntityFrameworkCore;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ApiEndpointsController : ControllerBase
    {
        private readonly GharKhojDbContext _db;
        private readonly ILogger<ApiEndpointsController> _logger;

        public ApiEndpointsController(GharKhojDbContext db, ILogger<ApiEndpointsController> logger)
        {
            _db = db;
            _logger = logger;
        }

        [HttpGet]
        [Authorize]
        [SwaggerOperation(Summary = "List discovered API endpoints", Description = "Returns endpoints discovered from ASP.NET Core routing with optional filters")]
        public async Task<IActionResult> GetEndpoints(
            [FromQuery] string? controller,
            [FromQuery] string? action,
            [FromQuery] string? method,
            [FromQuery] bool? isActive)
        {
            var query = _db.ApiEndpoints.AsQueryable();

            if (!string.IsNullOrWhiteSpace(controller))
                query = query.Where(e => e.Controller.ToLower() == controller.ToLower());
            if (!string.IsNullOrWhiteSpace(action))
                query = query.Where(e => e.Action.ToLower() == action.ToLower());
            if (!string.IsNullOrWhiteSpace(method))
                query = query.Where(e => e.HttpMethod.ToLower() == method.ToLower());
            if (isActive.HasValue)
                query = query.Where(e => e.IsActive == isActive.Value);

            var endpoints = await query
                .OrderBy(e => e.Controller)
                .ThenBy(e => e.Action)
                .ThenBy(e => e.HttpMethod)
                .ToListAsync();

            return ApiResponse.CreateResult(this, Result<object>.Ok(endpoints, 200));
        }

        [HttpGet("{id}")]
        [Authorize]
        [SwaggerOperation(Summary = "Get endpoint by id", Description = "Returns a single discovered endpoint by identifier")]
        public async Task<IActionResult> GetEndpointById([FromRoute] Guid id)
        {
            var endpoint = await _db.ApiEndpoints.FirstOrDefaultAsync(e => e.Id == id);
            if (endpoint == null)
                return ApiResponse.CreateResult(this, Result<object>.Fail("Endpoint not found", 404));

            return ApiResponse.CreateResult(this, Result<object>.Ok(endpoint, 200));
        }
    }
}