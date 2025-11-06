namespace GharKhoj.Api.DTOs
{
    public class RoleApiPermissionDto
    {
        public string Role { get; set; } = string.Empty;
        public string Controller { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public string? HttpMethod { get; set; }
        public string? RouteTemplate { get; set; }
    }
}