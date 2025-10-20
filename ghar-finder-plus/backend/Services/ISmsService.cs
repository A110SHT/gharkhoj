namespace GharKhoj.Api.Services
{
    public interface ISmsService
    {
        Task<bool> SendSmsAsync(string phoneNumber, string message);
        Task<bool> SendVerificationCodeAsync(string phoneNumber, string code);
        Task<bool> SendPasswordResetCodeAsync(string phoneNumber, string code);
        Task<bool> SendGenericSmsAsync(string phoneNumber, string message);
        Task<SmsDeliveryStatus> GetDeliveryStatusAsync(string messageId);
    }

    public class SmsDeliveryStatus
    {
        public string MessageId { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? DeliveredAt { get; set; }
        public string? ErrorMessage { get; set; }
    }
}