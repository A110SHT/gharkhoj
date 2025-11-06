using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public class RoleFrontendPermission : BaseEntity
    {
        

        [Required]
        public Guid RoleId { get; set; }

        [Required]
        public Guid FrontendMenuId { get; set; }

        public bool IsAllowed { get; set; } = true;

        [ForeignKey("FrontendMenuId")] public virtual FrontendMenu FrontendMenu { get; set; } = null!;
        [ForeignKey("RoleId")] public virtual Role Role { get; set; } = null!;
    }
}