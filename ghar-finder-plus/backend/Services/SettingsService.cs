using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using GharKhoj.Api.Contracts.Settings;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public class SettingsService : ISettingsService
    {
        private readonly GharKhojDbContext _context;
        private readonly ILogger<SettingsService> _logger;
        private readonly IConfiguration _configuration;
        private readonly IEmailService _emailService;
        private readonly ISmsService _smsService;
        private Guid? _systemUserIdCache = null;

        public SettingsService(
            GharKhojDbContext context,
            ILogger<SettingsService> logger,
            IConfiguration configuration,
            IEmailService emailService,
            ISmsService smsService)
        {
            _context = context;
            _logger = logger;
            _configuration = configuration;
            _emailService = emailService;
            _smsService = smsService;
        }

        private async Task<Guid> GetSystemUserIdAsync()
        {
            if (_systemUserIdCache.HasValue)
                return _systemUserIdCache.Value;

            try
            {
                var superAdminRole = await _context.UserRoles
                    .AsNoTracking()
                    .FirstOrDefaultAsync(ur => ur.Role.ToLower() == "superadmin");

                if (superAdminRole != null)
                {
                    _systemUserIdCache = superAdminRole.UserId;
                    return _systemUserIdCache.Value;
                }

                var adminRole = await _context.UserRoles
                    .AsNoTracking()
                    .FirstOrDefaultAsync(ur => ur.Role.ToLower() == "admin");

                if (adminRole != null)
                {
                    _systemUserIdCache = adminRole.UserId;
                    return _systemUserIdCache.Value;
                }

                var anyUser = await _context.Users.AsNoTracking().Select(u => u.Id).FirstOrDefaultAsync();
                if (anyUser != Guid.Empty)
                {
                    _systemUserIdCache = anyUser;
                    _logger.LogWarning("No SuperAdmin/Admin found; using first user {UserId} as system settings owner", anyUser);
                    return _systemUserIdCache.Value;
                }

                throw new InvalidOperationException("No users found to associate system settings. Ensure SuperAdmin seeding runs.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error resolving system user ID for settings");
                throw;
            }
        }

        public async Task<string?> GetSettingAsync(string key, string? category = null)
        {
            try
            {
                var systemUserId = await GetSystemUserIdAsync();
                var setting = await _context.Settings
                    .FirstOrDefaultAsync(s => s.Key == key && s.Category == category && s.UserId == systemUserId);

                if (setting == null)
                {
                    setting = await _context.Settings
                        .FirstOrDefaultAsync(s => s.Key == key && s.UserId == systemUserId);
                }
                
                return setting?.Value;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving setting {Key} in category {Category}", key, category);
                return null;
            }
        }

        public async Task<T?> GetSettingAsync<T>(string key, T defaultValue, string? category = null)
        {
            try
            {
                var value = await GetSettingAsync(key, category);
                if (string.IsNullOrEmpty(value))
                    return defaultValue;

                if (typeof(T) == typeof(bool))
                {
                    return (T)(object)bool.Parse(value);
                }
                else if (typeof(T) == typeof(int))
                {
                    return (T)(object)int.Parse(value);
                }
                else if (typeof(T) == typeof(string))
                {
                    return (T)(object)value;
                }
                else
                {
                    return JsonSerializer.Deserialize<T>(value);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error parsing setting {Key} to type {Type}", key, typeof(T).Name);
                return defaultValue;
            }
        }

        public async Task SetSettingAsync(string key, string value, string? category = null, string? description = null)
        {
            try
            {
                var systemUserId = await GetSystemUserIdAsync();
                var setting = await _context.Settings
                    .FirstOrDefaultAsync(s => s.Key == key && s.UserId == systemUserId);

                if (setting != null)
                {
                    setting.Value = value;
                    setting.UpdatedAt = DateTime.UtcNow;
                    if (setting.Category != category)
                        setting.Category = category;
                    if (!string.IsNullOrEmpty(description))
                        setting.Description = description;
                }
                else
                {
                    setting = new Setting
                    {
                        Id = Guid.NewGuid(),
                        UserId = systemUserId,
                        Key = key,
                        Value = value,
                        Category = category,
                        Description = description,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };
                    _context.Settings.Add(setting);
                }

                await _context.SaveChangesAsync();
                _logger.LogInformation("Setting {Key} updated successfully", key);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error setting {Key} to {Value}", key, value);
                throw;
            }
        }

        public async Task<Dictionary<string, string>> GetSettingsByCategoryAsync(string category)
        {
            try
            {
                var systemUserId = await GetSystemUserIdAsync();
                var settings = await _context.Settings
                    .Where(s => s.Category == category && s.UserId == systemUserId)
                    .ToDictionaryAsync(s => s.Key, s => s.Value ?? string.Empty);

                return settings;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving settings for category {Category}", category);
                return new Dictionary<string, string>();
            }
        }

        public async Task DeleteSettingAsync(string key, string? category = null)
        {
            try
            {
                var systemUserId = await GetSystemUserIdAsync();
                var setting = await _context.Settings
                    .FirstOrDefaultAsync(s => s.Key == key &&
                                            s.Category == category &&
                                            s.UserId == systemUserId);

                if (setting != null)
                {
                    setting.IsDeleted = true;
                    setting.IsActive = false;
                    setting.DeletedOn = DateTime.UtcNow;
                    setting.DeletedBy = systemUserId;
                    await _context.SaveChangesAsync();
                    _logger.LogInformation("Setting {Key} deleted successfully", key);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting setting {Key}", key);
                throw;
            }
        }

        public async Task<bool> SettingExistsAsync(string key, string? category = null)
        {
            try
            {
                var systemUserId = await GetSystemUserIdAsync();
                return await _context.Settings
                    .AnyAsync(s => s.Key == key && s.UserId == systemUserId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking if setting {Key} exists", key);
                return false;
            }
        }

        public async Task<string?> GetUserSettingAsync(Guid userId, string key, string? category = null)
        {
            try
            {
                var setting = await _context.Settings
                    .FirstOrDefaultAsync(s => s.Key == key && s.Category == category && s.UserId == userId);
                return setting?.Value;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user setting {Key} in category {Category} for user {UserId}", key, category, userId);
                return null;
            }
        }

        public async Task<T?> GetUserSettingAsync<T>(Guid userId, string key, T defaultValue, string? category = null)
        {
            try
            {
                var value = await GetUserSettingAsync(userId, key, category);
                if (string.IsNullOrEmpty(value))
                    return defaultValue;

                if (typeof(T) == typeof(bool))
                {
                    return (T)(object)bool.Parse(value);
                }
                else if (typeof(T) == typeof(int))
                {
                    return (T)(object)int.Parse(value);
                }
                else if (typeof(T) == typeof(string))
                {
                    return (T)(object)value;
                }
                else
                {
                    return JsonSerializer.Deserialize<T>(value);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error parsing user setting {Key} to type {Type} for user {UserId}", key, typeof(T).Name, userId);
                return defaultValue;
            }
        }

        public async Task SetUserSettingAsync(Guid userId, string key, string value, string? category = null, string? description = null)
        {
            try
            {
                var setting = await _context.Settings
                    .FirstOrDefaultAsync(s => s.Key == key && s.Category == category && s.UserId == userId);

                if (setting != null)
                {
                    setting.Value = value;
                    setting.UpdatedAt = DateTime.UtcNow;
                    if (!string.IsNullOrEmpty(description))
                        setting.Description = description;
                }
                else
                {
                    setting = new Setting
                    {
                        Id = Guid.NewGuid(),
                        UserId = userId,
                        Key = key,
                        Value = value,
                        Category = category,
                        Description = description,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };
                    _context.Settings.Add(setting);
                }

                await _context.SaveChangesAsync();
                _logger.LogInformation("User setting {Key} updated successfully for user {UserId}", key, userId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error setting user {UserId} setting {Key} to {Value}", userId, key, value);
                throw;
            }
        }

        public async Task<Dictionary<string, string>> GetUserSettingsByCategoryAsync(Guid userId, string category)
        {
            try
            {
                var settings = await _context.Settings
                    .Where(s => s.Category == category && s.UserId == userId)
                    .ToDictionaryAsync(s => s.Key, s => s.Value ?? string.Empty);

                return settings;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user settings for category {Category} and user {UserId}", category, userId);
                return new Dictionary<string, string>();
            }
        }

        public async Task DeleteUserSettingAsync(Guid userId, string key, string? category = null)
        {
            try
            {
                var setting = await _context.Settings
                    .FirstOrDefaultAsync(s => s.Key == key && s.Category == category && s.UserId == userId);

                if (setting != null)
                {
                    setting.IsDeleted = true;
                    setting.IsActive = false;
                    setting.DeletedOn = DateTime.UtcNow;
                    setting.DeletedBy = userId;
                    await _context.SaveChangesAsync();
                    _logger.LogInformation("User setting {Key} deleted successfully for user {UserId}", key, userId);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting user setting {Key} for user {UserId}", key, userId);
                throw;
            }
        }

        public async Task<bool> UserSettingExistsAsync(Guid userId, string key, string? category = null)
        {
            try
            {
                return await _context.Settings
                    .AnyAsync(s => s.Key == key && s.Category == category && s.UserId == userId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking if user setting {Key} exists for user {UserId}", key, userId);
                return false;
            }
        }

        public async Task<Result<EmailSettingsDto>> GetEmailSettingsAsync()
        {
            try
            {
                var dto = new EmailSettingsDto
                {
                    SmtpHost = _configuration["Email:SmtpHost"] ?? string.Empty,
                    SmtpPort = int.TryParse(_configuration["Email:SmtpPort"], out var port) ? port : 587,
                    EnableSsl = bool.TryParse(_configuration["Email:EnableSsl"], out var ssl) ? ssl : true,
                    FromAddress = _configuration["Email:FromAddress"] ?? string.Empty,
                    FromName = _configuration["Email:FromName"] ?? string.Empty,
                    IsConfigured = !string.IsNullOrEmpty(_configuration["Email:Username"]) &&
                                  !string.IsNullOrEmpty(_configuration["Email:Password"]) 
                };

                return Result<EmailSettingsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving email settings");
                return Result<EmailSettingsDto>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<SmsSettingsDto>> GetSmsSettingsAsync()
        {
            try
            {
                var dto = new SmsSettingsDto
                {
                    Provider = _configuration["SMS:Provider"] ?? string.Empty,
                    ApiUrl = _configuration["SMS:ApiUrl"] ?? string.Empty,
                    From = _configuration["SMS:From"] ?? string.Empty,
                    Enabled = bool.TryParse(_configuration["SMS:Enabled"], out var enabled) ? enabled : true,
                    IsConfigured = !string.IsNullOrEmpty(_configuration["SMS:Token"]) 
                };

                return Result<SmsSettingsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving SMS settings");
                return Result<SmsSettingsDto>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<NotificationSettingsDto>> GetUserNotificationSettingsAsync(Guid userId)
        {
            if (userId == Guid.Empty)
                return Result<NotificationSettingsDto>.Fail("Unauthorized", 401);

            try
            {
                var dto = new NotificationSettingsDto
                {
                    Email = await GetUserSettingAsync(userId, "EmailNotificationsEnabled", true, "UserNotifications"),
                    Sms = await GetUserSettingAsync(userId, "SmsNotificationsEnabled", false, "UserNotifications"),
                    Push = await GetUserSettingAsync(userId, "PushNotificationsEnabled", true, "UserNotifications"),
                    NewProperties = await GetUserSettingAsync(userId, "NewPropertiesNotificationsEnabled", true, "UserNotifications"),
                    PriceUpdates = await GetUserSettingAsync(userId, "PriceUpdatesNotificationsEnabled", false, "UserNotifications"),
                    Inquiries = await GetUserSettingAsync(userId, "InquiriesNotificationsEnabled", true, "UserNotifications")
                };

                return Result<NotificationSettingsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user notification settings for {UserId}", userId);
                return Result<NotificationSettingsDto>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<object>> UpdateUserNotificationSettingsAsync(Guid userId, NotificationSettingsDto settings)
        {
            if (userId == Guid.Empty)
                return Result<object>.Fail("Unauthorized", 401);

            try
            {
                await SetUserSettingAsync(userId, "EmailNotificationsEnabled", settings.Email.ToString(), "UserNotifications", "Enable or disable email notifications");
                await SetUserSettingAsync(userId, "SmsNotificationsEnabled", settings.Sms.ToString(), "UserNotifications", "Enable or disable SMS notifications");
                await SetUserSettingAsync(userId, "PushNotificationsEnabled", settings.Push.ToString(), "UserNotifications", "Enable or disable push notifications");
                await SetUserSettingAsync(userId, "NewPropertiesNotificationsEnabled", settings.NewProperties.ToString(), "UserNotifications", "Notify about new properties");
                await SetUserSettingAsync(userId, "PriceUpdatesNotificationsEnabled", settings.PriceUpdates.ToString(), "UserNotifications", "Notify about price updates");
                await SetUserSettingAsync(userId, "InquiriesNotificationsEnabled", settings.Inquiries.ToString(), "UserNotifications", "Notify about inquiries or application updates");

                _logger.LogInformation("User notification settings updated successfully for {UserId}", userId);
                return Result<object>.Ok(new { message = "Notification settings updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating user notification settings for {UserId}", userId);
                return Result<object>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<PrivacySettingsDto>> GetUserPrivacySettingsAsync(Guid userId)
        {
            if (userId == Guid.Empty)
                return Result<PrivacySettingsDto>.Fail("Unauthorized", 401);

            try
            {
                var dto = new PrivacySettingsDto
                {
                    ProfileVisibility = await GetUserSettingAsync(userId, "ProfileVisibility", "public", "UserPrivacy"),
                    ShowContact = await GetUserSettingAsync(userId, "ShowContactEnabled", true, "UserPrivacy"),
                    ShowActivity = await GetUserSettingAsync(userId, "ShowActivityEnabled", false, "UserPrivacy")
                };

                return Result<PrivacySettingsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user privacy settings for {UserId}", userId);
                return Result<PrivacySettingsDto>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<object>> UpdateUserPrivacySettingsAsync(Guid userId, PrivacySettingsDto settings)
        {
            if (userId == Guid.Empty)
                return Result<object>.Fail("Unauthorized", 401);

            try
            {
                await SetUserSettingAsync(userId, "ProfileVisibility", settings.ProfileVisibility, "UserPrivacy", "Profile visibility setting");
                await SetUserSettingAsync(userId, "ShowContactEnabled", settings.ShowContact.ToString(), "UserPrivacy", "Show contact information");
                await SetUserSettingAsync(userId, "ShowActivityEnabled", settings.ShowActivity.ToString(), "UserPrivacy", "Show activity status");

                _logger.LogInformation("User privacy settings updated successfully for {UserId}", userId);
                return Result<object>.Ok(new { message = "Privacy settings updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating user privacy settings for {UserId}", userId);
                return Result<object>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<VerificationSettingsDto>> GetVerificationSettingsAsync()
        {
            try
            {
                var dto = new VerificationSettingsDto
                {
                    EmailVerificationEnabled = await GetSettingAsync("EmailVerificationEnabled", true, "Verification"),
                    PhoneVerificationEnabled = await GetSettingAsync("PhoneVerificationEnabled", true, "Verification"),
                    EmailTokenExpiryMinutes = await GetSettingAsync("EmailTokenExpiryMinutes", 60, "Verification"),
                    PhoneCodeExpiryMinutes = await GetSettingAsync("PhoneCodeExpiryMinutes", 10, "Verification"),
                    MaxVerificationAttempts = await GetSettingAsync("MaxVerificationAttempts", 3, "Verification")
                };

                return Result<VerificationSettingsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving verification settings");
                return Result<VerificationSettingsDto>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<object>> UpdateVerificationSettingsAsync(VerificationSettingsDto settings)
        {
            try
            {
                await SetSettingAsync("EmailVerificationEnabled", settings.EmailVerificationEnabled.ToString(), "Verification", "Enable or disable email verification for user registration");
                await SetSettingAsync("PhoneVerificationEnabled", settings.PhoneVerificationEnabled.ToString(), "Verification", "Enable or disable phone verification for user registration");
                await SetSettingAsync("EmailTokenExpiryMinutes", settings.EmailTokenExpiryMinutes.ToString(), "Verification", "Email verification token expiry time in minutes");
                await SetSettingAsync("PhoneCodeExpiryMinutes", settings.PhoneCodeExpiryMinutes.ToString(), "Verification", "Phone verification code expiry time in minutes");
                await SetSettingAsync("MaxVerificationAttempts", settings.MaxVerificationAttempts.ToString(), "Verification", "Maximum number of verification attempts allowed");

                _logger.LogInformation("Verification settings updated successfully");
                return Result<object>.Ok(new { message = "Verification settings updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating verification settings");
                return Result<object>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<object>> TestEmailConfigurationAsync(TestEmailRequest request)
        {
            try
            {
                var success = await _emailService.SendGenericEmailAsync(
                    request.Email,
                    "Test Email - GharKhoj Configuration",
                    "<h2>Email Configuration Test</h2><p>This is a test email to verify your email configuration is working correctly.</p><p>Best regards,<br>GharKhoj Team</p>"
                );

                if (success)
                {
                    return Result<object>.Ok(new { message = "Test email sent successfully" });
                }

                return Result<object>.Fail("Failed to send test email", 400);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending test email");
                return Result<object>.Fail("Internal server error", 500);
            }
        }

        public async Task<Result<object>> TestSmsConfigurationAsync(TestSmsRequest request)
        {
            try
            {
                var success = await _smsService.SendGenericSmsAsync(
                    request.PhoneNumber,
                    "Test SMS from GharKhoj: Your SMS configuration is working correctly!"
                );

                if (success)
                {
                    return Result<object>.Ok(new { message = "Test SMS sent successfully" });
                }

                return Result<object>.Fail("Failed to send test SMS", 400);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending test SMS");
                return Result<object>.Fail("Internal server error", 500);
            }
        }

        // Dropdown lists (system-level) with dynamic groups
        public async Task<Result<DropdownListsDto>> GetDropdownListsAsync()
        {
            try
            {
                var category = "Dropdowns";

                // Try reading unified groups first
                var groups = await GetSettingAsync<Dictionary<string, List<string>>>(
                    "dropdown_groups",
                    new Dictionary<string, List<string>>(),
                    category
                ) ?? new Dictionary<string, List<string>>();

                // Backward compatibility: also read legacy keys and use defaults if empty
                var propertyTypes = await GetSettingAsync<List<string>>("property_types", new List<string>(), category) ?? new List<string>();
                var rentalScopes = await GetSettingAsync<List<string>>("rental_scopes", new List<string>(), category) ?? new List<string>();
                var amenities = await GetSettingAsync<List<string>>("amenities", new List<string>(), category) ?? new List<string>();

                if (propertyTypes.Count == 0)
                    propertyTypes = new List<string> { "Apartment", "House", "Villa", "Studio", "Office" };
                if (rentalScopes.Count == 0)
                    rentalScopes = new List<string> { "full_house", "units" };
                if (amenities.Count == 0)
                    amenities = new List<string> { "Parking", "Wi-Fi", "Air Conditioning", "Gym", "Swimming Pool", "Security", "Pet Friendly" };

                // If no groups persisted yet, seed with the legacy sections
                if (groups.Count == 0)
                {
                    groups["Property Types"] = propertyTypes;
                    groups["Rental Scopes"] = rentalScopes;
                    groups["Amenities"] = amenities;
                }

                var dto = new DropdownListsDto
                {
                    Groups = groups,
                    // Legacy fields included for any consumers still using them
                    PropertyTypes = propertyTypes,
                    RentalScopes = rentalScopes,
                    Amenities = amenities
                };

                return Result<DropdownListsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting dropdown lists");
                return Result<DropdownListsDto>.Fail("Failed to retrieve dropdown lists", 500);
            }
        }

        public async Task<Result<object>> UpdateDropdownListsAsync(DropdownListsDto lists)
        {
            try
            {
                if (lists == null)
                {
                    return Result<object>.Fail("Invalid payload", 400);
                }

                var category = "Dropdowns";

                // Normalize: prefer groups, fallback to legacy fields
                var normalizedGroups = (lists.Groups != null && lists.Groups.Count > 0)
                    ? lists.Groups
                    : new Dictionary<string, List<string>>
                    {
                        ["Property Types"] = lists.PropertyTypes ?? new List<string>(),
                        ["Rental Scopes"] = lists.RentalScopes ?? new List<string>(),
                        ["Amenities"] = lists.Amenities ?? new List<string>()
                    };

                var groupsJson = JsonSerializer.Serialize(normalizedGroups);
                await SetSettingAsync("dropdown_groups", groupsJson, category, "Configurable dropdown groups (name -> options)");

                // Keep legacy keys in sync when present to avoid breaking older consumers
                var pt = JsonSerializer.Serialize(normalizedGroups.ContainsKey("Property Types") ? normalizedGroups["Property Types"] : (lists.PropertyTypes ?? new List<string>()));
                var rs = JsonSerializer.Serialize(normalizedGroups.ContainsKey("Rental Scopes") ? normalizedGroups["Rental Scopes"] : (lists.RentalScopes ?? new List<string>()));
                var am = JsonSerializer.Serialize(normalizedGroups.ContainsKey("Amenities") ? normalizedGroups["Amenities"] : (lists.Amenities ?? new List<string>()));

                await SetSettingAsync("property_types", pt, category, "Configurable property type options");
                await SetSettingAsync("rental_scopes", rs, category, "Configurable rental scope options");
                await SetSettingAsync("amenities", am, category, "Configurable amenities options");

                return Result<object>.Ok(new { message = "Dropdown lists updated" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating dropdown lists");
                return Result<object>.Fail("Failed to update dropdown lists", 500);
            }
        }
    }
}