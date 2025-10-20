using GharKhoj.Api.DTOs;

namespace GharKhoj.Api.Services
{
    public interface IEmailService
    {
        Task<bool> SendInvoiceEmailAsync(string recipientEmail, string recipientName, InvoiceDto invoice);
        Task<bool> SendPaymentConfirmationEmailAsync(string recipientEmail, string recipientName, PaymentDto payment);
        Task<bool> SendPaymentReminderEmailAsync(string recipientEmail, string recipientName, InvoiceDto invoice);
        Task<bool> SendWelcomeEmailAsync(string recipientEmail, string recipientName);
        Task<bool> SendPasswordResetEmailAsync(string recipientEmail, string resetToken);
        Task<bool> SendEmailVerificationAsync(string recipientEmail, string recipientName, string verificationToken);
        Task<bool> SendGenericEmailAsync(string recipientEmail, string subject, string body);
    }
}