namespace GharKhoj.Api.DTOs
{
    public class SettingDto
    {
        public Guid Id { get; set; }
        public Guid? UserId { get; set; }
        public string Key { get; set; } = string.Empty;
        public string Value { get; set; } = string.Empty;
        public string? Category { get; set; }
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        // Navigation properties
        public string? UserName { get; set; }
    }

    public class CreateSettingDto
    {
        public Guid? UserId { get; set; }
        public string Key { get; set; } = string.Empty;
        public string Value { get; set; } = string.Empty;
        public string? Category { get; set; }
        public string? Description { get; set; }
    }

    public class UpdateSettingDto
    {
        public string? Value { get; set; }
        public string? Category { get; set; }
        public string? Description { get; set; }
    }

    public class SettingListDto
    {
        public List<SettingDto> Settings { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}