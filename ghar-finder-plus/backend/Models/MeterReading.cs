using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public enum ReadingType
    {
        Electricity,
        Water,
        Gas
    }

    public class MeterReading
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid PropertyId { get; set; }

        [Required]
        public ReadingType ReadingType { get; set; }

        [Required]
        [Column(TypeName = "decimal(10,2)")]
        public decimal Reading { get; set; }

        [Required]
        public DateTime ReadingDate { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? PreviousReading { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? Usage { get; set; }

        [MaxLength(20)]
        public string? Unit { get; set; }

        public string? Notes { get; set; }

        [Required]
        public Guid RecordedBy { get; set; }

        // Optional association to a floor unit
        public Guid? FloorUnitId { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [ForeignKey("PropertyId")]
        public virtual Property Property { get; set; } = null!;

        [ForeignKey("RecordedBy")]
        public virtual User RecordedByUser { get; set; } = null!;

        [ForeignKey("FloorUnitId")]
        public virtual Unit? FloorUnit { get; set; }
    }
}