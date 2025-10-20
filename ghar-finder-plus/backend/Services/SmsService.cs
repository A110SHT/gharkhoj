using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace GharKhoj.Api.Services
{
    public class SmsService : ISmsService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<SmsService> _logger;
        private readonly HttpClient _httpClient;
        private readonly string _apiUrl;
        private readonly string _token;
        private readonly string _from;
        private readonly bool _enabled;

        public SmsService(IConfiguration configuration, ILogger<SmsService> logger, HttpClient httpClient)
        {
            _configuration = configuration;
            _logger = logger;
            _httpClient = httpClient;
            
            _apiUrl = _configuration["SMS:ApiUrl"] ?? "https://api.sparrowsms.com/v2";
            _token = _configuration["SMS:Token"] ?? "";
            _from = _configuration["SMS:From"] ?? "GharKhoj";
            _enabled = bool.Parse(_configuration["SMS:Enabled"] ?? "true");
        }

        public async Task<bool> SendSmsAsync(string phoneNumber, string message)
        {
            if (!_enabled)
            {
                _logger.LogWarning("SMS service is disabled");
                return false;
            }

            if (string.IsNullOrEmpty(_token))
            {
                _logger.LogError("SMS token is not configured");
                return false;
            }

            try
            {
                var payload = new
                {
                    token = _token,
                    from = _from,
                    to = FormatPhoneNumber(phoneNumber),
                    text = message
                };

                var json = JsonSerializer.Serialize(payload);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync($"{_apiUrl}/sms", content);
                var responseContent = await response.Content.ReadAsStringAsync();

                if (response.IsSuccessStatusCode)
                {
                    _logger.LogInformation("SMS sent successfully to {PhoneNumber}", phoneNumber);
                    return true;
                }
                else
                {
                    _logger.LogError("Failed to send SMS to {PhoneNumber}. Response: {Response}", phoneNumber, responseContent);
                    return false;
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending SMS to {PhoneNumber}", phoneNumber);
                return false;
            }
        }

        public async Task<bool> SendVerificationCodeAsync(string phoneNumber, string code)
        {
            var message = $"Your GharKhoj verification code is: {code}. This code will expire in 10 minutes. Do not share this code with anyone.";
            return await SendSmsAsync(phoneNumber, message);
        }

        public async Task<bool> SendPasswordResetCodeAsync(string phoneNumber, string code)
        {
            var message = $"Your GharKhoj password reset code is: {code}. This code will expire in 10 minutes. If you did not request this, please ignore.";
            return await SendSmsAsync(phoneNumber, message);
        }

        public async Task<bool> SendGenericSmsAsync(string phoneNumber, string message)
        {
            return await SendSmsAsync(phoneNumber, message);
        }

        public async Task<SmsDeliveryStatus> GetDeliveryStatusAsync(string messageId)
        {
            if (!_enabled || string.IsNullOrEmpty(_token))
            {
                return new SmsDeliveryStatus
                {
                    MessageId = messageId,
                    Status = "Service Disabled",
                    ErrorMessage = "SMS service is disabled or not configured"
                };
            }

            try
            {
                var response = await _httpClient.GetAsync($"{_apiUrl}/status?token={_token}&id={messageId}");
                var responseContent = await response.Content.ReadAsStringAsync();

                if (response.IsSuccessStatusCode)
                {
                    // Parse Sparrow SMS response format
                    var statusData = JsonSerializer.Deserialize<JsonElement>(responseContent);
                    
                    return new SmsDeliveryStatus
                    {
                        MessageId = messageId,
                        Status = statusData.GetProperty("status").GetString() ?? "Unknown",
                        DeliveredAt = statusData.TryGetProperty("delivered_at", out var deliveredAt) 
                            ? DateTime.TryParse(deliveredAt.GetString(), out var date) ? date : null 
                            : null
                    };
                }
                else
                {
                    return new SmsDeliveryStatus
                    {
                        MessageId = messageId,
                        Status = "Error",
                        ErrorMessage = responseContent
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting SMS delivery status for message {MessageId}", messageId);
                return new SmsDeliveryStatus
                {
                    MessageId = messageId,
                    Status = "Error",
                    ErrorMessage = ex.Message
                };
            }
        }

        private string FormatPhoneNumber(string phoneNumber)
        {
            // Remove any non-digit characters
            var cleaned = new string(phoneNumber.Where(char.IsDigit).ToArray());
            
            // For Nepal numbers, ensure proper format
            if (cleaned.StartsWith("977"))
            {
                return cleaned;
            }
            else if (cleaned.StartsWith("9") && cleaned.Length == 10)
            {
                return "977" + cleaned;
            }
            else if (cleaned.Length == 10 && !cleaned.StartsWith("0"))
            {
                return "977" + cleaned;
            }
            
            return cleaned;
        }
    }
}