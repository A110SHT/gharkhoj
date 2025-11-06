using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.Models
{
    public class Role : BaseEntity
    {
        

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? Description { get; set; }

        public virtual ICollection<RoleFrontendPermission> FrontendPermissions { get; set; } = new List<RoleFrontendPermission>();
        public virtual ICollection<RoleApiPermission> ApiPermissions { get; set; } = new List<RoleApiPermission>();
    }
}