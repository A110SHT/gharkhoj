using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class Payment : BaseEntity
    {
        

        [Required]
        public Guid InvoiceId { get; set; }

        [Required]
        public Guid TenantId { get; set; }

        [Required]
        [Column(TypeName = "decimal(10,2)")]
        public decimal Amount { get; set; }

        [Required]
        public DateTime PaymentDate { get; set; }

        [Required]
        [MaxLength(50)]
        public string PaymentMethod { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? TransactionId { get; set; }

        [MaxLength(50)]
        public string Status { get; set; } = "completed";

        public string? Notes { get; set; }

        // BaseEntity provides CreatedAt/UpdatedAt and audit fields

        // Navigation properties
        [ForeignKey("InvoiceId")]
        public virtual Invoice Invoice { get; set; } = null!;

        [ForeignKey("TenantId")]
        public virtual Tenant Tenant { get; set; } = null!;
    }
}