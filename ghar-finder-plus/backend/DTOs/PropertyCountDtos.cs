namespace GharKhoj.Api.DTOs
{
    public class PropertyCountResponseDto
    {
        public int TotalCount { get; set; }
    }

    public class BulkPropertyCountItemDto
    {
        public string Key { get; set; } = string.Empty; // identifier for mapping results
        public string? Search { get; set; }
        public string? City { get; set; }
        public string? PropertyType { get; set; }
        public string? Status { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public int? Bedrooms { get; set; }
        public int? Bathrooms { get; set; }
    }

    public class BulkPropertyCountRequestDto
    {
        public List<BulkPropertyCountItemDto> Items { get; set; } = new();
    }

    public class BulkPropertyCountResponseDto
    {
        public Dictionary<string, int> Counts { get; set; } = new();
    }
}