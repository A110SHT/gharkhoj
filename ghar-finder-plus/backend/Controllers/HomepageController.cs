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
    }
}