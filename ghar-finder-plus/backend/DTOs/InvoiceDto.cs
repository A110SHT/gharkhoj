using GharKhoj.Api.Models;

namespace GharKhoj.Api.DTOs
{
    public class InvoiceDto
    {
        public Guid Id { get; set; }
        public string InvoiceNumber { get; set; } = string.Empty;
        public Guid PropertyId { get; set; }
        public Guid TenantId { get; set; }
        public Guid IssuedBy { get; set; }
        public DateTime IssueDate { get; set; }
        public DateTime DueDate { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal PaidAmount { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        // Navigation properties
        public string? PropertyTitle { get; set; }
        public string? TenantName { get; set; }
        public string? IssuedByName { get; set; }
        public string? UnitNumber { get; set; }
        public List<InvoiceItemDto> Items { get; set; } = new();
    }

    public class CreateInvoiceDto
    {
        public Guid PropertyId { get; set; }
        public Guid TenantId { get; set; }
        public Guid IssuedBy { get; set; }
        public DateTime IssueDate { get; set; }
        public DateTime DueDate { get; set; }
        public decimal TotalAmount { get; set; }
        public string? Notes { get; set; }
        public List<CreateInvoiceItemDto> Items { get; set; } = new();
    }

    public class UpdateInvoiceDto
    {
        public DateTime? IssueDate { get; set; }
        public DateTime? DueDate { get; set; }
        public decimal? TotalAmount { get; set; }
        public string? Status { get; set; }
        public string? Notes { get; set; }
    }

    public class InvoiceListDto
    {
        public List<InvoiceDto> Invoices { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class InvoiceItemDto
    {
        public Guid Id { get; set; }
        public Guid InvoiceId { get; set; }
        public string Description { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal TotalPrice { get; set; }
        public string? Category { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateInvoiceItemDto
    {
        public string Description { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public string? Category { get; set; }
    }

    // Bulk creation request DTO
    public class BulkCreateInvoicesDto
    {
        // 1-12 (aligned with Invoice.BillingMonth)
        public int BillingMonth { get; set; }
        public int BillingYear { get; set; }
        public Guid? PropertyId { get; set; }
        public int? DueDay { get; set; } // optional, default 11
        public string? Notes { get; set; }
    }

    // Bulk creation result DTO
    public class BulkCreateResultDto
    {
        public int CreatedCount { get; set; }
        public int FailedCount { get; set; }
        public List<InvoiceDto> Invoices { get; set; } = new();
        public List<BulkCreateFailureDto> Failures { get; set; } = new();
    }

    public class BulkCreateFailureDto
    {
        public Guid TenantId { get; set; }
        public Guid PropertyId { get; set; }
        public string Error { get; set; } = string.Empty;
    }
}