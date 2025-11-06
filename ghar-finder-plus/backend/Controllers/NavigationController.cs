using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.Services;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NavigationController : ControllerBase
    {
        private readonly ILogger<NavigationController> _logger;
        private readonly INavigationService _navigationService;

        public NavigationController(ILogger<NavigationController> logger, INavigationService navigationService)
        {
            _logger = logger;
            _navigationService = navigationService;
        }

        [HttpGet]
        [Authorize]
        [SwaggerOperation(Summary = "Get permitted navigation menu", Description = "Returns the hierarchical menu for the current user based on role permissions")]
        public async Task<IActionResult> GetNavigation()
        {
            var result = await _navigationService.GetNavigationForUserAsync(User);
            return ApiResponse.CreateResult(this, result);
        }
    }
}