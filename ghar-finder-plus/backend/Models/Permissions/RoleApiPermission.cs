using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class RoleApiPermission : BaseEntity
    {
        

        [Required]
        public Guid RoleId { get; set; }

        [Required]
        public Guid ApiEndpointId { get; set; }

        public bool IsAllowed { get; set; } = true;

        [ForeignKey("ApiEndpointId")] public virtual ApiEndpoint ApiEndpoint { get; set; } = null!;
        [ForeignKey("RoleId")] public virtual Role Role { get; set; } = null!;
    }
}