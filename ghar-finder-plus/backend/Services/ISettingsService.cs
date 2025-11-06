using GharKhoj.Api.Models;
using GharKhoj.Api.Contracts.Settings;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface ISettingsService
    {
        Task<string?> GetSettingAsync(string key, string? category = null);
        Task<T?> GetSettingAsync<T>(string key, T defaultValue, string? category = null);
        Task SetSettingAsync(string key, string value, string? category = null, string? description = null);
        Task<Dictionary<string, string>> GetSettingsByCategoryAsync(string category);
        Task DeleteSettingAsync(string key, string? category = null);
        Task<bool> SettingExistsAsync(string key, string? category = null);

        // Per-user settings
        Task<string?> GetUserSettingAsync(Guid userId, string key, string? category = null);
        Task<T?> GetUserSettingAsync<T>(Guid userId, string key, T defaultValue, string? category = null);
        Task SetUserSettingAsync(Guid userId, string key, string value, string? category = null, string? description = null);
        Task<Dictionary<string, string>> GetUserSettingsByCategoryAsync(Guid userId, string category);
        Task DeleteUserSettingAsync(Guid userId, string key, string? category = null);
        Task<bool> UserSettingExistsAsync(Guid userId, string key, string? category = null);

        // Action-level orchestrations to keep controllers thin
        Task<Result<EmailSettingsDto>> GetEmailSettingsAsync();
        Task<Result<SmsSettingsDto>> GetSmsSettingsAsync();

        // System dropdown lists (managed by Admin)
        Task<Result<DropdownListsDto>> GetDropdownListsAsync();
        Task<Result<object>> UpdateDropdownListsAsync(DropdownListsDto lists);

        Task<Result<NotificationSettingsDto>> GetUserNotificationSettingsAsync(Guid userId);
        Task<Result<object>> UpdateUserNotificationSettingsAsync(Guid userId, NotificationSettingsDto settings);

        Task<Result<PrivacySettingsDto>> GetUserPrivacySettingsAsync(Guid userId);
        Task<Result<object>> UpdateUserPrivacySettingsAsync(Guid userId, PrivacySettingsDto settings);

        Task<Result<VerificationSettingsDto>> GetVerificationSettingsAsync();
        Task<Result<object>> UpdateVerificationSettingsAsync(VerificationSettingsDto settings);

        Task<Result<object>> TestEmailConfigurationAsync(TestEmailRequest request);
        Task<Result<object>> TestSmsConfigurationAsync(TestSmsRequest request);
    }
}