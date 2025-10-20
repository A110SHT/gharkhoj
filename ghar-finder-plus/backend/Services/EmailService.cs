using System.Text;
using GharKhoj.Api.DTOs;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MimeKit;
using MailKit.Net.Smtp;
using MailKit.Security;

namespace GharKhoj.Api.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;
        private readonly string _smtpHost;
        private readonly int _smtpPort;
        private readonly bool _enableSsl;
        private readonly string _username;
        private readonly string _password;
        private readonly string _fromAddress;
        private readonly string _fromName;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
            _smtpHost = _configuration["Email:SmtpHost"] ?? "smtp.gmail.com";
            _smtpPort = int.Parse(_configuration["Email:SmtpPort"] ?? "587");
            _enableSsl = bool.Parse(_configuration["Email:EnableSsl"] ?? "true");
            _username = _configuration["Email:Username"] ?? string.Empty;
            _password = _configuration["Email:Password"] ?? string.Empty;
            _fromAddress = _configuration["Email:FromAddress"] ?? "noreply@gharkhoj.com";
            _fromName = _configuration["Email:FromName"] ?? "GharKhoj Property Management";
        }

        public async Task<bool> SendInvoiceEmailAsync(string recipientEmail, string recipientName, InvoiceDto invoice)
        {
            try
            {
                var subject = $"Invoice #{invoice.InvoiceNumber} - GharKhoj Property Management";
                var body = GenerateInvoiceEmailBody(recipientName, invoice);
                
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send invoice email to {Email}", recipientEmail);
                return false;
            }
        }

        public async Task<bool> SendPaymentConfirmationEmailAsync(string recipientEmail, string recipientName, PaymentDto payment)
        {
            try
            {
                var subject = "Payment Confirmation - GharKhoj";
                var body = $@"
                <h2>Payment Confirmation</h2>
                <p>Dear {payment.TenantName},</p>
                <p>We have received your payment. Here are the details:</p>
                <ul>
                    <li><strong>Amount:</strong> ${payment.Amount:F2}</li>
                    <li><strong>Payment Date:</strong> {payment.PaymentDate:yyyy-MM-dd}</li>
                    <li><strong>Payment Method:</strong> {payment.PaymentMethod}</li>
                    <li><strong>Transaction ID:</strong> {payment.TransactionId ?? "N/A"}</li>
                    <li><strong>Status:</strong> {payment.Status}</li>
                </ul>
                <p>Thank you for your payment!</p>
                <p>Best regards,<br>GharKhoj Team</p>
            ";
                
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send payment confirmation email to {Email}", recipientEmail);
                return false;
            }
        }

        public async Task<bool> SendPaymentReminderEmailAsync(string recipientEmail, string recipientName, InvoiceDto invoice)
        {
            try
            {
                var subject = $"Payment Reminder - Invoice #{invoice.InvoiceNumber}";
                var body = GeneratePaymentReminderEmailBody(recipientName, invoice);
                
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send payment reminder email to {Email}", recipientEmail);
                return false;
            }
        }

        public async Task<bool> SendWelcomeEmailAsync(string recipientEmail, string recipientName)
        {
            try
            {
                var subject = "Welcome to GharKhoj Property Management";
                var body = GenerateWelcomeEmailBody(recipientName);
                
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send welcome email to {Email}", recipientEmail);
                return false;
            }
        }

        public async Task<bool> SendPasswordResetEmailAsync(string recipientEmail, string resetToken)
        {
            try
            {
                var subject = "Password Reset - GharKhoj Property Management";
                var body = GeneratePasswordResetEmailBody(resetToken);
                
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send password reset email to {Email}", recipientEmail);
                return false;
            }
        }

        public async Task<bool> SendEmailVerificationAsync(string recipientEmail, string recipientName, string verificationToken)
        {
            try
            {
                var subject = "Email Verification - GharKhoj Property Management";
                var body = GenerateEmailVerificationBody(recipientName, verificationToken);
                
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email verification to {Email}", recipientEmail);
                return false;
            }
        }

        public async Task<bool> SendGenericEmailAsync(string recipientEmail, string subject, string body)
        {
            try
            {
                return await SendEmailAsync(recipientEmail, subject, body);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send generic email to {Email}", recipientEmail);
                return false;
            }
        }

        private async Task<bool> SendEmailAsync(string recipientEmail, string subject, string body)
        {
            try
            {
                var message = new MimeMessage();
                message.From.Add(new MailboxAddress(_fromName, _fromAddress));
                message.To.Add(MailboxAddress.Parse(recipientEmail));
                message.Subject = subject;

                var builder = new BodyBuilder
                {
                    HtmlBody = body
                };
                message.Body = builder.ToMessageBody();

                using var smtp = new MailKit.Net.Smtp.SmtpClient();

                SecureSocketOptions socketOptions;
                if (_enableSsl)
                {
                    // Prefer StartTLS on 587, SSL on connect for 465
                    socketOptions = _smtpPort == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;
                }
                else
                {
                    socketOptions = SecureSocketOptions.Auto;
                }

                await smtp.ConnectAsync(_smtpHost, _smtpPort, socketOptions);

                if (!string.IsNullOrEmpty(_username))
                {
                    await smtp.AuthenticateAsync(_username, _password);
                }

                await smtp.SendAsync(message);
                await smtp.DisconnectAsync(true);

                _logger.LogInformation("Email sent successfully to {Email}", recipientEmail);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {Email}", recipientEmail);
                return false;
            }
        }

        private string GenerateInvoiceEmailBody(string recipientName, InvoiceDto invoice)
        {
            var sb = new StringBuilder();
            sb.AppendLine("<html><body>");
            sb.AppendLine($"<h2>Invoice #{invoice.InvoiceNumber}</h2>");
            sb.AppendLine($"<p>Dear {recipientName},</p>");
            sb.AppendLine("<p>Please find your invoice details below:</p>");
            sb.AppendLine($"<p><strong>Invoice Date:</strong> {invoice.IssueDate:dd/MM/yyyy}</p>");
            sb.AppendLine($"<p><strong>Due Date:</strong> {invoice.DueDate:dd/MM/yyyy}</p>");
            sb.AppendLine($"<p><strong>Total Amount:</strong> ${invoice.TotalAmount:F2}</p>");
            sb.AppendLine($"<p><strong>Status:</strong> {invoice.Status}</p>");
            
            if (invoice.Items?.Any() == true)
            {
                sb.AppendLine("<h3>Invoice Items:</h3>");
                sb.AppendLine("<table border='1' style='border-collapse: collapse; width: 100%;'>");
                sb.AppendLine("<tr><th>Description</th><th>Quantity</th><th>Unit Price</th><th>Total</th></tr>");
                
                foreach (var item in invoice.Items)
                {
                    sb.AppendLine($"<tr><td>{item.Description}</td><td>{item.Quantity}</td><td>${item.UnitPrice:F2}</td><td>${item.TotalPrice:F2}</td></tr>");
                }
                
                sb.AppendLine("</table>");
            }
            
            sb.AppendLine("<p>Thank you for your business!</p>");
            sb.AppendLine("<p>Best regards,<br>GharKhoj Property Management Team</p>");
            sb.AppendLine("</body></html>");
            
            return sb.ToString();
        }

        private string GeneratePaymentConfirmationEmailBody(string recipientName, PaymentDto payment)
        {
            var sb = new StringBuilder();
            sb.AppendLine("<html><body>");
            sb.AppendLine("<h2>Payment Confirmation</h2>");
            sb.AppendLine($"<p>Dear {recipientName},</p>");
            sb.AppendLine("<p>We have successfully received your payment. Here are the details:</p>");
            sb.AppendLine($"<p><strong>Payment Date:</strong> {payment.PaymentDate:dd/MM/yyyy}</p>");
            sb.AppendLine($"<p><strong>Amount:</strong> ${payment.Amount:F2}</p>");
            sb.AppendLine($"<p><strong>Payment Method:</strong> {payment.PaymentMethod}</p>");
            sb.AppendLine($"<p><strong>Transaction ID:</strong> {payment.TransactionId ?? "N/A"}</p>");
            sb.AppendLine("<p>Thank you for your prompt payment!</p>");
            sb.AppendLine("<p>Best regards,<br>GharKhoj Property Management Team</p>");
            sb.AppendLine("</body></html>");
            
            return sb.ToString();
        }

        private string GeneratePaymentReminderEmailBody(string recipientName, InvoiceDto invoice)
        {
            var sb = new StringBuilder();
            sb.AppendLine("<html><body>");
            sb.AppendLine("<h2>Payment Reminder</h2>");
            sb.AppendLine($"<p>Dear {recipientName},</p>");
            sb.AppendLine($"<p>This is a friendly reminder that Invoice #{invoice.InvoiceNumber} is due for payment.</p>");
            sb.AppendLine($"<p><strong>Invoice Date:</strong> {invoice.IssueDate:dd/MM/yyyy}</p>");
            sb.AppendLine($"<p><strong>Due Date:</strong> {invoice.DueDate:dd/MM/yyyy}</p>");
            sb.AppendLine($"<p><strong>Amount Due:</strong> ${invoice.TotalAmount:F2}</p>");
            sb.AppendLine("<p>Please make your payment at your earliest convenience to avoid any late fees.</p>");
            sb.AppendLine("<p>If you have already made this payment, please disregard this reminder.</p>");
            sb.AppendLine("<p>Best regards,<br>GharKhoj Property Management Team</p>");
            sb.AppendLine("</body></html>");
            
            return sb.ToString();
        }

        private string GenerateWelcomeEmailBody(string recipientName)
        {
            var sb = new StringBuilder();
            sb.AppendLine("<html><body>");
            sb.AppendLine("<h2>Welcome to GharKhoj Property Management!</h2>");
            sb.AppendLine($"<p>Dear {recipientName},</p>");
            sb.AppendLine("<p>Welcome to GharKhoj Property Management System! We're excited to have you on board.</p>");
            sb.AppendLine("<p>With our platform, you can:</p>");
            sb.AppendLine("<ul>");
            sb.AppendLine("<li>Manage your properties efficiently</li>");
            sb.AppendLine("<li>Track rent payments and invoices</li>");
            sb.AppendLine("<li>Monitor property maintenance</li>");
            sb.AppendLine("<li>Generate detailed reports</li>");
            sb.AppendLine("</ul>");
            sb.AppendLine("<p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>");
            sb.AppendLine("<p>Best regards,<br>GharKhoj Property Management Team</p>");
            sb.AppendLine("</body></html>");
            
            return sb.ToString();
        }

        private string GeneratePasswordResetEmailBody(string resetToken)
        {
            var sb = new StringBuilder();
            sb.AppendLine("<html><body>");
            sb.AppendLine("<h2>Password Reset Request</h2>");
            sb.AppendLine("<p>You have requested to reset your password for your GharKhoj account.</p>");
            sb.AppendLine("<p>Please use the following token to reset your password:</p>");
            sb.AppendLine($"<p><strong>Reset Token:</strong> {resetToken}</p>");
            sb.AppendLine("<p>This token will expire in 24 hours for security reasons.</p>");
            sb.AppendLine("<p>If you did not request this password reset, please ignore this email.</p>");
            sb.AppendLine("<p>Best regards,<br>GharKhoj Property Management Team</p>");
            sb.AppendLine("</body></html>");
            
            return sb.ToString();
        }

        private string GenerateEmailVerificationBody(string recipientName, string verificationToken)
        {
            var sb = new StringBuilder();
            sb.AppendLine("<html><body>");
            sb.AppendLine("<h2>Email Verification - GharKhoj Property Management</h2>");
            sb.AppendLine($"<p>Dear {recipientName},</p>");
            sb.AppendLine("<p>Thank you for registering with GharKhoj Property Management System!</p>");
            sb.AppendLine("<p>To complete your registration, please verify your email address by using the verification token below:</p>");
            sb.AppendLine($"<div style='background-color: #f5f5f5; padding: 15px; margin: 20px 0; border-radius: 5px;'>");
            sb.AppendLine($"<p style='font-size: 18px; font-weight: bold; color: #333; text-align: center; margin: 0;'>{verificationToken}</p>");
            sb.AppendLine("</div>");
            sb.AppendLine("<p>This verification token will expire in 60 minutes for security reasons.</p>");
            sb.AppendLine("<p>If you did not create an account with us, please ignore this email.</p>");
            sb.AppendLine("<p>Best regards,<br>GharKhoj Property Management Team</p>");
            sb.AppendLine("</body></html>");
            
            return sb.ToString();
        }

        public void Dispose()
        {
            // No persistent SMTP client to dispose; using-scoped client per send.
        }
    }
}