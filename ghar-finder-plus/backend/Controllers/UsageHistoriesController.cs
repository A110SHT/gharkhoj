using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("Usage history endpoints for listing, filtering, and managing utility/rent changes")]
    public class UsageHistoriesController : ControllerBase
    {
        private readonly ILogger<UsageHistoriesController> _logger;
        private readonly IUsageHistoryService _service;

        public UsageHistoriesController(ILogger<UsageHistoriesController> logger, IUsageHistoryService service)
        {
            _logger = logger;
            _service = service;
        }

        [HttpGet]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get usage histories", Description = "Retrieve usage histories with pagination and optional filters")]
        [SwaggerResponse(200, "Usage histories retrieved", typeof(UsageHistoryListDto))]
        public async Task<IActionResult> GetUsageHistories(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] Guid? propertyId = null,
            [FromQuery] Guid? tenantId = null,
            [FromQuery] string? chargeType = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _service.GetUsageHistoriesAsync(page, pageSize, propertyId, tenantId, chargeType, fromDate, toDate, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("{id}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get usage history by ID", Description = "Retrieve a specific usage history record")]
        [SwaggerResponse(200, "Usage history retrieved", typeof(UsageHistoryDto))]
        [SwaggerResponse(404, "Usage history not found")]
        public async Task<IActionResult> GetUsageHistory(Guid id)
        {
            var result = await _service.GetUsageHistoryAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("property/{propertyId}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get usage histories by property", Description = "Retrieve usage histories for a property")]
        [SwaggerResponse(200, "Usage histories retrieved", typeof(UsageHistoryListDto))]
        public async Task<IActionResult> GetUsageHistoriesByProperty(Guid propertyId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _service.GetUsageHistoriesByPropertyAsync(propertyId, page, pageSize, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("tenant/{tenantId}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get usage histories by tenant", Description = "Retrieve usage histories for a tenant")]
        [SwaggerResponse(200, "Usage histories retrieved", typeof(UsageHistoryListDto))]
        public async Task<IActionResult> GetUsageHistoriesByTenant(Guid tenantId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _service.GetUsageHistoriesByTenantAsync(tenantId, page, pageSize, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("me")]
        [Authorize(Policy = "TenantOrAdmin")]
        [SwaggerOperation(Summary = "Get my usage histories", Description = "Retrieve usage histories for the current logged-in tenant")]
        [SwaggerResponse(200, "Usage histories retrieved", typeof(UsageHistoryListDto))]
        public async Task<IActionResult> GetMyUsageHistories([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized(new { error = "User not authenticated" });
            }
            var result = await _service.GetMyUsageHistoriesAsync(currentUserId, page, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Create usage history", Description = "Create a new usage history record")]
        [SwaggerResponse(201, "Usage history created", typeof(UsageHistoryDto))]
        public async Task<IActionResult> CreateUsageHistory(CreateUsageHistoryDto dto)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized(new { error = "User not authenticated" });
            }
            var result = await _service.CreateUsageHistoryAsync(dto, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Delete usage history", Description = "Delete a usage history record")]
        [SwaggerResponse(204, "Usage history deleted")]
        public async Task<IActionResult> DeleteUsageHistory(Guid id)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized(new { error = "User not authenticated" });
            }
            var result = await _service.DeleteUsageHistoryAsync(id, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        private string GetClientIpAddress()
        {
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',')[0].Trim();
            }

            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }
    }
}