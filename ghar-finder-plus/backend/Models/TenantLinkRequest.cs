using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class TenantLinkRequest
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        public Guid PropertyId { get; set; }

        [Required]
        public Guid InviterUserId { get; set; }

        [MaxLength(255)]
        public string? InviteeEmail { get; set; }

        [MaxLength(20)]
        public string? InviteePhone { get; set; }

        [Required]
        [MaxLength(128)]
        public string Token { get; set; } = string.Empty;

        public DateTime TokenExpiresAt { get; set; }

        [MaxLength(32)]
        public string Status { get; set; } = "pending"; // pending, verified, rejected, expired

        public Guid? InviteeUserId { get; set; }

        public DateTime? AcceptedAt { get; set; }
        public DateTime? RejectedAt { get; set; }

        public string? Message { get; set; }

        // Optional unit number when property rental scope is 'units'
        [MaxLength(64)]
        public string? UnitNumber { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey("PropertyId")]
        public virtual Property Property { get; set; } = null!;

        [ForeignKey("InviterUserId")]
        public virtual User InviterUser { get; set; } = null!;

        [ForeignKey("InviteeUserId")]
        public virtual User? InviteeUser { get; set; }
    }
}