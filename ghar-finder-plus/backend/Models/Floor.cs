using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class Floor
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid PropertyId { get; set; }

        [Required]
        public int FloorNumber { get; set; }

        // Navigation
        [ForeignKey("PropertyId")]
        public virtual Property Property { get; set; } = null!;
        public virtual ICollection<Unit> Units { get; set; } = new List<Unit>();
    }
}