using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class Unit
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid FloorId { get; set; }

        [MaxLength(50)]
        public string? UnitLabel { get; set; }

        [Required]
        public int Bedrooms { get; set; }

        [Required]
        public int Bathrooms { get; set; }

        [Required]
        public int AreaSqft { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? Rent { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? SecurityDeposit { get; set; }

        public string[]? Images { get; set; }

        // Navigation
        [ForeignKey("FloorId")]
        public virtual Floor Floor { get; set; } = null!;
    }
}