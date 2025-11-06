using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public enum FrontendItemType
    {
        Menu = 0,
        Page = 1,
        Button = 2,
        Widget = 3
    }

    public class FrontendMenu : BaseEntity
    {
        

        [Required]
        [MaxLength(128)]
        public string Key { get; set; } = string.Empty; // unique identifier for UI item

        [MaxLength(256)]
        public string? DisplayName { get; set; }

        [MaxLength(256)]
        public string? Path { get; set; } // route path for pages

        public FrontendItemType Type { get; set; } = FrontendItemType.Menu;

        public int SortOrder { get; set; } = 0;

        public Guid? ParentId { get; set; }

        public string? Icon { get; set; } // optional icon key/name for UI

        [ForeignKey("ParentId")]
        public virtual FrontendMenu? Parent { get; set; }
        public virtual ICollection<FrontendMenu> Children { get; set; } = new List<FrontendMenu>();

        public virtual ICollection<FrontendToEndpointMapping> EndpointMappings { get; set; } = new List<FrontendToEndpointMapping>();
        public virtual ICollection<RoleFrontendPermission> RolePermissions { get; set; } = new List<RoleFrontendPermission>();
    }
}