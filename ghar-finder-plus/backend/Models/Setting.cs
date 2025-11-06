using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class Setting : BaseEntity
    {
        

        [Required]
        public Guid UserId { get; set; }

        [Required]
        [MaxLength(100)]
        public string Key { get; set; } = string.Empty;

        public string? Value { get; set; }

        [MaxLength(50)]
        public string? Category { get; set; }

        public string? Description { get; set; }

        // BaseEntity provides CreatedAt/UpdatedAt and audit fields

        // Navigation properties
        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;
    }
}