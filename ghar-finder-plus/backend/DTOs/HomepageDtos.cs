namespace GharKhoj.Api.DTOs
{
    public class AreaCountDto
    {
        public string Area { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class TypeCountDto
    {
        public string Type { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public class HomepageSummaryDto
    {
        public List<AreaCountDto> Areas { get; set; } = new();
        public List<TypeCountDto> PropertyTypes { get; set; } = new();
    }
}