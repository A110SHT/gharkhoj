namespace GharKhoj.Api.DTOs
{
    public class FrontendMenuListDto
    {
        public Guid Id { get; set; }
        public string Key { get; set; } = string.Empty;
        public string? DisplayName { get; set; }
        public string? Path { get; set; }
        public bool IsActive { get; set; }
        public Guid? ParentId { get; set; }
        public string Type { get; set; } = "Menu";
        public int SortOrder { get; set; } = 0;
        public string? Icon { get; set; }
    }

    public class CreateFrontendMenuDto
    {
        public string Key { get; set; } = string.Empty;
        public string? DisplayName { get; set; }
        public string? Path { get; set; }
        public string Type { get; set; } = "Menu";
        public Guid? ParentId { get; set; }
        public int SortOrder { get; set; } = 0;
        public bool IsActive { get; set; } = true;
        public string? Icon { get; set; }
    }

    public class UpdateFrontendMenuDto
    {
        public string? Key { get; set; }
        public string? DisplayName { get; set; }
        public string? Path { get; set; }
        public string? Type { get; set; }
        public Guid? ParentId { get; set; }
        public int? SortOrder { get; set; }
        public bool? IsActive { get; set; }
        public string? Icon { get; set; }
    }

    public class MappingUpsertDto
    {
        public Guid FrontendMenuId { get; set; }
        public Guid ApiEndpointId { get; set; }
        public string? Requirement { get; set; }
    }
}