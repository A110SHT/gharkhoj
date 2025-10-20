using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    /// <summary>
    /// Audit log entity for tracking user actions and system events
    /// </summary>
    [Table("AuditLogs")]
    public class AuditLog
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        /// <summary>
        /// User who performed the action (null for system events)
        /// </summary>
        public Guid? UserId { get; set; }

        /// <summary>
        /// Type of event (Authentication, Property, User, System)
        /// </summary>
        [Required]
        [MaxLength(50)]
        public string EventType { get; set; } = string.Empty;

        /// <summary>
        /// Specific action performed (Login, Create, Update, Delete, etc.)
        /// </summary>
        [Required]
        [MaxLength(100)]
        public string Action { get; set; } = string.Empty;

        /// <summary>
        /// Entity ID that was affected (PropertyId, UserId, etc.)
        /// </summary>
        public Guid? EntityId { get; set; }

        /// <summary>
        /// Type of entity affected (Property, User, etc.)
        /// </summary>
        [MaxLength(50)]
        public string? EntityType { get; set; }

        /// <summary>
        /// Detailed description of the action
        /// </summary>
        [MaxLength(1000)]
        public string? Details { get; set; }

        /// <summary>
        /// IP address of the user
        /// </summary>
        [MaxLength(45)] // IPv6 max length
        public string? IpAddress { get; set; }

        /// <summary>
        /// User agent string
        /// </summary>
        [MaxLength(500)]
        public string? UserAgent { get; set; }

        /// <summary>
        /// Whether the action was successful
        /// </summary>
        public bool Success { get; set; } = true;

        /// <summary>
        /// Error message if action failed
        /// </summary>
        [MaxLength(1000)]
        public string? ErrorMessage { get; set; }

        /// <summary>
        /// Additional data in JSON format
        /// </summary>
        [Column(TypeName = "jsonb")]
        public string? AdditionalData { get; set; }

        /// <summary>
        /// Timestamp when the event occurred
        /// </summary>
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}