using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using AutoMapper;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using Swashbuckle.AspNetCore.Annotations;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SavedPropertiesController : ControllerBase
    {
        private readonly ISavedPropertyService _savedService;
        private readonly IMapper _mapper;
        private readonly ILogger<SavedPropertiesController> _logger;

        public SavedPropertiesController(ISavedPropertyService savedService, IMapper mapper, ILogger<SavedPropertiesController> logger)
        {
            _savedService = savedService;
            _mapper = mapper;
            _logger = logger;
        }

        /// <summary>
        /// Get saved properties for current user
        /// </summary>
        [HttpGet]
        [Authorize]
        [SwaggerOperation(Summary = "List Saved Properties", Description = "Returns paginated list of properties saved by the current user")]
        [SwaggerResponse(200, "Saved properties retrieved successfully", typeof(SavedPropertyListDto))]
        public async Task<IActionResult> GetSaved([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            var result = await _savedService.GetSavedAsync(currentUserId, page, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Save a property for current user
        /// </summary>
        [HttpPost]
        [Authorize]
        [SwaggerOperation(Summary = "Save Property", Description = "Saves a property to the current user's saved list")]
        [SwaggerResponse(201, "Property saved successfully", typeof(SavedPropertyDto))]
        [SwaggerResponse(400, "Invalid request or already saved")]
        [SwaggerResponse(404, "Property not found")]
        public async Task<IActionResult> SaveProperty([FromBody] CreateSavedPropertyDto dto)
        {
            var currentUserId = User.GetCurrentUserId();
            var result = await _savedService.SaveAsync(currentUserId, dto.PropertyId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Unsave a property for current user
        /// </summary>
        [HttpDelete("{propertyId}")]
        [Authorize]
        [SwaggerOperation(Summary = "Unsave Property", Description = "Removes a property from the current user's saved list")]
        [SwaggerResponse(200, "Property unsaved successfully")]
        [SwaggerResponse(404, "Saved property not found")]
        public async Task<IActionResult> UnsaveProperty(Guid propertyId)
        {
            var currentUserId = User.GetCurrentUserId();
            var result = await _savedService.UnsaveAsync(currentUserId, propertyId);
            return ApiResponse.CreateResult(this, result);
        }
    }
}