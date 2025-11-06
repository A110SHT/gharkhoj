namespace GharKhoj.Api.DTOs
{
    public class RoleCreateDto
    {
        public string Role { get; set; } = string.Empty;
        public bool IsPubliclyRegisterable { get; set; } = false;
    }
}