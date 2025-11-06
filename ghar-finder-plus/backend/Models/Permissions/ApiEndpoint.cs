using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.Models
{
    public class ApiEndpoint : BaseEntity
    {
        

        [MaxLength(128)]
        public string? Controller { get; set; }

        [MaxLength(128)]
        public string? Action { get; set; }

        [MaxLength(16)]
        public string HttpMethod { get; set; } = "GET";

        [MaxLength(512)]
        public string RouteTemplate { get; set; } = string.Empty;

        // IsActive and audit fields inherited from BaseEntity

        public virtual ICollection<FrontendToEndpointMapping> FrontendMappings { get; set; } = new List<FrontendToEndpointMapping>();
        public virtual ICollection<RoleApiPermission> RolePermissions { get; set; } = new List<RoleApiPermission>();
    }
}