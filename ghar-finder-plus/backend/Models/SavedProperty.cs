using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class SavedProperty : BaseEntity
    {
        

        [Required]
        public Guid UserId { get; set; }

        [Required]
        public Guid PropertyId { get; set; }

        // BaseEntity provides CreatedAt; use CreatedAt as saved timestamp

        // Navigation properties
        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;

        [ForeignKey("PropertyId")]
        public virtual Property Property { get; set; } = null!;
    }
}