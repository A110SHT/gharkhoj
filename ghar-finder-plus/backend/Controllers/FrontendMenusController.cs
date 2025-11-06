using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.DTOs;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FrontendMenusController : ControllerBase
    {
        private readonly IFrontendMenuService _service;
        private readonly ILogger<FrontendMenusController> _logger;

        public FrontendMenusController(IFrontendMenuService service, ILogger<FrontendMenusController> logger)
        {
            _service = service;
            _logger = logger;
        }


        [HttpGet]
        [Authorize]
        [SwaggerOperation(Summary = "List frontend menus", Description = "Returns all frontend menu items as flat DTOs")]
        public async Task<IActionResult> GetMenus()
        {
            var result = await _service.GetMenusAsync();
            return ApiResponse.CreateResult(this, result);
        }



        [HttpPost]
        [Authorize]
        [SwaggerOperation(Summary = "Create frontend menu", Description = "Creates a new frontend menu item")]
        public async Task<IActionResult> CreateMenu([FromBody] CreateFrontendMenuDto dto)
        {
            var result = await _service.CreateMenuAsync(dto);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPut("{id}")]
        [Authorize]
        [SwaggerOperation(Summary = "Update frontend menu", Description = "Updates a frontend menu item")]
        public async Task<IActionResult> UpdateMenu([FromRoute] Guid id, [FromBody] UpdateFrontendMenuDto dto)
        {
            var result = await _service.UpdateMenuAsync(id, dto);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpDelete("{id}")]
        [Authorize]
        [SwaggerOperation(Summary = "Delete frontend menu", Description = "Deletes a frontend menu item")]
        public async Task<IActionResult> DeleteMenu([FromRoute] Guid id)
        {
            var result = await _service.DeleteMenuAsync(id);
            return ApiResponse.CreateResult(this, result);
        }



        [HttpGet("{id}/mappings")]
        [Authorize]
        [SwaggerOperation(Summary = "List menu mappings", Description = "Returns mappings for a menu item")]
        public async Task<IActionResult> GetMappings([FromRoute] Guid id)
        {
            var result = await _service.GetMappingsAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("mappings")]
        [Authorize]
        [SwaggerOperation(Summary = "Add menu mapping", Description = "Links a menu item to an API endpoint")]
        public async Task<IActionResult> AddMapping([FromBody] MappingUpsertDto dto)
        {
            var result = await _service.AddMappingAsync(dto);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpDelete("mappings/{id}")]
        [Authorize]
        [SwaggerOperation(Summary = "Remove menu mapping", Description = "Unlinks a menu item from an API endpoint")]
        public async Task<IActionResult> RemoveMapping([FromRoute] Guid id)
        {
            var result = await _service.RemoveMappingAsync(id);
            return ApiResponse.CreateResult(this, result);
        }
    }
}