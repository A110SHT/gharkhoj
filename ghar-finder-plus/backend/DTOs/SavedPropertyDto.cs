namespace GharKhoj.Api.DTOs
{
    public class SavedPropertyDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public Guid PropertyId { get; set; }
        public DateTime SavedAt { get; set; }
        public PropertyDto? Property { get; set; }
    }

    public class CreateSavedPropertyDto
    {
        public Guid PropertyId { get; set; }
    }

    public class SavedPropertyListDto
    {
        public List<SavedPropertyDto> Data { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}