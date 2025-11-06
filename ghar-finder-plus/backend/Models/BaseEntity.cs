using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.Models
{
    public abstract class BaseEntity
    {
        [Key]
        public Guid Id { get; set; }

        // Activation & soft delete flags
        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; } = false;

        // Audit timestamps
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? DeletedOn { get; set; }
        // Audit actors (User Ids)
        public Guid? CreatedBy { get; set; }
        public Guid? UpdatedBy { get; set; }
        public Guid? DeletedBy { get; set; }
    }
}