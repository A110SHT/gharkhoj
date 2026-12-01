using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using Swashbuckle.AspNetCore.Annotations;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("Homepage aggregate endpoint for curated areas, types, and counts")]
    public class HomepageController : ControllerBase
    {
        private readonly IHomepageService _homepageService;

        public HomepageController(IHomepageService homepageService)
        {
            _homepageService = homepageService;
        }

        /// <summary>
        /// Get aggregated homepage data (areas and property types with counts)
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Get Homepage Summary",
            Description = "Returns curated areas and property types with counts for homepage"
        )]
        [SwaggerResponse(200, "Homepage summary retrieved", typeof(HomepageSummaryDto))]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetSummary()
        {
            var result = await _homepageService.GetHomepageSummaryAsync();
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get homepage settings (banner, popular areas, property tiles)
        /// </summary>
        [HttpGet("settings")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Get Homepage Settings",
            Description = "Returns the current homepage configuration including banner, popular areas, and property tiles"
        )]
        [SwaggerResponse(200, "Homepage settings retrieved", typeof(HomepageSettingsDto))]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetSettings()
        {
            var result = await _homepageService.GetSettingsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Update homepage settings (banner, popular areas, property tiles)
        /// </summary>
        [HttpPut("settings")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Update Homepage Settings",
            Description = "Updates the homepage configuration. Controllers remain thin; validation enforced in service layer"
        )]
        [SwaggerResponse(200, "Homepage settings updated")]
        [SwaggerResponse(400, "Invalid request")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> UpdateSettings([FromBody] HomepageSettingsDto settings)
        {
            var result = await _homepageService.UpdateSettingsAsync(settings);
            return ApiResponse.CreateResult(this, result);
        }
    }
}