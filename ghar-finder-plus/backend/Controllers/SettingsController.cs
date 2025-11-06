using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.Contracts.Settings;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SettingsController : ControllerBase
    {
        private readonly ISettingsService _settingsService;
        private readonly ILogger<SettingsController> _logger;

        public SettingsController(
            ISettingsService settingsService,
            ILogger<SettingsController> logger)
        {
            _settingsService = settingsService;
            _logger = logger;
        }

        [HttpGet("email")]
        public async Task<IActionResult> GetEmailSettings()
        {
            var result = await _settingsService.GetEmailSettingsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("sms")]
        public async Task<IActionResult> GetSmsSettings()
        {
            var result = await _settingsService.GetSmsSettingsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("user/notifications")]
        public async Task<IActionResult> GetUserNotificationSettings()
        {
            var userId = User.GetCurrentUserId();
            if (userId == Guid.Empty) return Unauthorized();
            var result = await _settingsService.GetUserNotificationSettingsAsync(userId);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("user/notifications")]
        public async Task<IActionResult> UpdateUserNotificationSettings([FromBody] NotificationSettingsDto settings)
        {
            var userId = User.GetCurrentUserId();
            if (userId == Guid.Empty) return Unauthorized();
            var result = await _settingsService.UpdateUserNotificationSettingsAsync(userId, settings);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("user/privacy")]
        public async Task<IActionResult> GetUserPrivacySettings()
        {
            var userId = User.GetCurrentUserId();
            if (userId == Guid.Empty) return Unauthorized();
            var result = await _settingsService.GetUserPrivacySettingsAsync(userId);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("user/privacy")]
        public async Task<IActionResult> UpdateUserPrivacySettings([FromBody] PrivacySettingsDto settings)
        {
            var userId = User.GetCurrentUserId();
            if (userId == Guid.Empty) return Unauthorized();
            var result = await _settingsService.UpdateUserPrivacySettingsAsync(userId, settings);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("verification")]
        public async Task<IActionResult> GetVerificationSettings()
        {
            var result = await _settingsService.GetVerificationSettingsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("verification")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> UpdateVerificationSettings([FromBody] VerificationSettingsDto settings)
        {
            var result = await _settingsService.UpdateVerificationSettingsAsync(settings);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("test-email")]
        public async Task<IActionResult> TestEmailConfiguration([FromBody] TestEmailRequest request)
        {
            var result = await _settingsService.TestEmailConfigurationAsync(request);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("test-sms")]
        public async Task<IActionResult> TestSmsConfiguration([FromBody] TestSmsRequest request)
        {
            var result = await _settingsService.TestSmsConfigurationAsync(request);
            return ApiResponse.CreateResult(this, result);
        }

        [AllowAnonymous]
        [HttpGet("dropdowns")]
        public async Task<IActionResult> GetDropdownLists()
        {
            var result = await _settingsService.GetDropdownListsAsync();
            return ApiResponse.CreateResult(this, result);
        }

        [HttpPost("dropdowns")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<IActionResult> UpdateDropdownLists([FromBody] DropdownListsDto lists)
        {
            var result = await _settingsService.UpdateDropdownListsAsync(lists);
            return ApiResponse.CreateResult(this, result);
        }
    }
}