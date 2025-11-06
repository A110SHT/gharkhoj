using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class FrontendToEndpointMapping : BaseEntity
    {
        

        [Required]
        public Guid FrontendMenuId { get; set; }

        [Required]
        public Guid ApiEndpointId { get; set; }

        [MaxLength(64)]
        public string? Requirement { get; set; } // optional: e.g., "OwnerOnly", "AdminOnly"

        [ForeignKey("FrontendMenuId")] public virtual FrontendMenu FrontendMenu { get; set; } = null!;
        [ForeignKey("ApiEndpointId")] public virtual ApiEndpoint ApiEndpoint { get; set; } = null!;
    }
}