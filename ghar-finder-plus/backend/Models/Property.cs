using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class Property : BaseEntity
    {
        

        [Required]
        [MaxLength(255)]
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }

        [Required]
        [Column(TypeName = "decimal(10,2)")]
        public decimal Price { get; set; }

        [Required]
        [MaxLength(255)]
        public string Address { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string City { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string State { get; set; } = string.Empty;

        [Required]
        [MaxLength(20)]
        public string ZipCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Country { get; set; } = string.Empty;

        [Required]
        public int Bedrooms { get; set; }

        [Required]
        public int Bathrooms { get; set; }

        [Required]
        public int SquareFeet { get; set; }

        [MaxLength(50)]
        public string? PropertyType { get; set; }

        [MaxLength(50)]
        public string? Status { get; set; } = "available";

        [MaxLength(20)]
        public string RentalScope { get; set; } = "full_house"; // 'full_house' or 'units'

        public string? DisplayImage { get; set; }
        public string[]? Images { get; set; }

        public string[]? Amenities { get; set; }

        // Geo-location
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }

        // Utility pricing (per unit)
        [Column(TypeName = "decimal(10,2)")]
        public decimal? WaterPricePerUnit { get; set; }
        [Column(TypeName = "decimal(10,2)")]
        public decimal? ElectricityPricePerUnit { get; set; }

        // Additional services offered, stored as JSON string
        public string? ServicesJson { get; set; }

        [Required]
        public Guid OwnerId { get; set; }

        // BaseEntity provides CreatedAt/UpdatedAt and audit fields

        // Navigation properties
        [ForeignKey("OwnerId")]
        public virtual User Owner { get; set; } = null!;
        public virtual ICollection<Floor> Floors { get; set; } = new List<Floor>();
        public virtual ICollection<Tenant> Tenants { get; set; } = new List<Tenant>();
        public virtual ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();
        public virtual ICollection<UsageHistory> UsageHistories { get; set; } = new List<UsageHistory>();
        public virtual ICollection<MeterReading> MeterReadings { get; set; } = new List<MeterReading>();
        public virtual ICollection<TenantLinkRequest> TenantLinkRequests { get; set; } = new List<TenantLinkRequest>();
        public virtual ICollection<SavedProperty> SavedProperties { get; set; } = new List<SavedProperty>();
    }
}