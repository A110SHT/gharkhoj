using GharKhoj.Api.Models;

namespace GharKhoj.Api.DTOs
{
    public class PaymentDto
    {
        public Guid Id { get; set; }
        public Guid InvoiceId { get; set; }
        public Guid TenantId { get; set; }
        public decimal Amount { get; set; }
        public DateTime PaymentDate { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string? TransactionId { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Navigation properties
        public string? InvoiceNumber { get; set; }
        public string? TenantName { get; set; }
        public string? PropertyTitle { get; set; }
    }

    public class CreatePaymentDto
    {
        public Guid InvoiceId { get; set; }
        public Guid TenantId { get; set; }
        public decimal Amount { get; set; }
        public DateTime PaymentDate { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string? TransactionId { get; set; }
        public string? Notes { get; set; }
    }

    public class PaymentListDto
    {
        public List<PaymentDto> Payments { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}