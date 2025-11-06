using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using GharKhoj.Api.Services;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SyncController : ControllerBase
    {
        private readonly ILogger<SyncController> _logger;
        private readonly ISyncService _syncService;

        public SyncController(ILogger<SyncController> logger, ISyncService syncService)
        {
            _logger = logger;
            _syncService = syncService;
        }

        [HttpPost("backend-endpoints")]
        [Authorize]
        [SwaggerOperation(Summary = "Discover and save backend API endpoints", Description = "Scans ASP.NET Core routing table and upserts ApiEndpoints records for each (route, method) pair.")]
        public async Task<IActionResult> SyncBackendEndpoints()
        {
            var result = await _syncService.SyncBackendEndpointsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("backend-endpoints")]
        [Authorize]
        [SwaggerOperation(Summary = "List saved backend API endpoints", Description = "Returns saved ApiEndpoints records for fallback display and mapping.")]
        public async Task<IActionResult> GetBackendEndpoints()
        {
            var result = await _syncService.GetBackendEndpointsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("frontend-paths")]
        [Authorize]
        [SwaggerOperation(Summary = "Save frontend paths as menus", Description = "Upserts FrontendMenu records based on provided routes.")]
        public async Task<IActionResult> SyncFrontendPaths([FromBody] FrontendPathRequestDto req)
        {
            var result = await _syncService.SyncFrontendPathsAsync(req?.Paths ?? new List<string>());
            return ApiResponse.CreateResult(this, result);
        }
    }
}