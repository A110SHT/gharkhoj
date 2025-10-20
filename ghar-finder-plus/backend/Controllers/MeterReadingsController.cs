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
    [SwaggerTag("Meter readings endpoints for listing, filtering, and managing utility meter readings")]
    public class MeterReadingsController : ControllerBase
    {
        private readonly ILogger<MeterReadingsController> _logger;
        private readonly IMeterReadingService _service;

        public MeterReadingsController(ILogger<MeterReadingsController> logger, IMeterReadingService service)
        {
            _logger = logger;
            _service = service;
        }

        [HttpGet]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get meter readings", Description = "Retrieve meter readings with pagination and optional filters")]
        [SwaggerResponse(200, "Meter readings retrieved", typeof(MeterReadingListDto))]
        public async Task<IActionResult> GetMeterReadings(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] Guid? propertyId = null,
            [FromQuery] Guid? floorUnitId = null,
            [FromQuery] string? readingType = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _service.GetMeterReadingsAsync(page, pageSize, propertyId, floorUnitId, readingType, fromDate, toDate, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("me")]
        [Authorize(Policy = "TenantOrAdmin")]
        [SwaggerOperation(Summary = "Get my meter readings", Description = "Retrieve meter readings for the logged-in tenant")]
        [SwaggerResponse(200, "Meter readings retrieved", typeof(MeterReadingListDto))]
        public async Task<IActionResult> GetMyMeterReadings([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            var result = await _service.GetMyMeterReadingsAsync(page, pageSize, currentUserId);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("{id}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get meter reading by ID", Description = "Retrieve a specific meter reading record")]
        [SwaggerResponse(200, "Meter reading retrieved", typeof(MeterReadingDto))]
        [SwaggerResponse(404, "Meter reading not found")]
        public async Task<IActionResult> GetMeterReading(Guid id)
        {
            var result = await _service.GetMeterReadingAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("property/{propertyId}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Get meter readings by property", Description = "Retrieve meter readings for a property")]
        [SwaggerResponse(200, "Meter readings retrieved", typeof(MeterReadingListDto))]
        public async Task<IActionResult> GetMeterReadingsByProperty(Guid propertyId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _service.GetMeterReadingsByPropertyAsync(propertyId, page, pageSize, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Create meter reading", Description = "Create a new meter reading record")]
        [SwaggerResponse(201, "Meter reading created", typeof(MeterReadingDto))]
        public async Task<IActionResult> CreateMeterReading(CreateMeterReadingDto dto)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized(new { error = "User not authenticated" });
            }
            var result = await _service.CreateMeterReadingAsync(dto, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(Summary = "Delete meter reading", Description = "Delete a meter reading record")]
        [SwaggerResponse(204, "Meter reading deleted")]
        public async Task<IActionResult> DeleteMeterReading(Guid id)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized(new { error = "User not authenticated" });
            }
            var result = await _service.DeleteMeterReadingAsync(id, currentUserId, GetClientIpAddress());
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