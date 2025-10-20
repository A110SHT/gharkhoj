using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public enum ChargeType
    {
        Electricity,
        Water,
        Gas,
        Internet,
        Maintenance,
        Other
    }

    public class UsageHistory
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid PropertyId { get; set; }

        // TenantId is now optional to support property/unit-level rates
        public Guid? TenantId { get; set; }

        [Required]
        public ChargeType ChargeType { get; set; }

        [Required]
        [Column(TypeName = "decimal(10,2)")]
        public decimal Amount { get; set; }

        [Required]
        public DateTime UsageDate { get; set; }

        [Required]
        public DateTime EffectiveFrom { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? Quantity { get; set; }

        [MaxLength(20)]
        public string? Unit { get; set; }

        public Guid? FloorUnitId { get; set; }

        public string? Description { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [ForeignKey("PropertyId")]
        public virtual Property Property { get; set; } = null!;

        [ForeignKey("TenantId")]
        public virtual Tenant? Tenant { get; set; }

        [ForeignKey("FloorUnitId")]
        public virtual Unit? FloorUnit { get; set; }
    }
}