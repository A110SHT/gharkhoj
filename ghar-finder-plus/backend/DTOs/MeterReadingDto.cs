using GharKhoj.Api.Models;

namespace GharKhoj.Api.DTOs
{
    public class MeterReadingDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public string ReadingType { get; set; } = string.Empty;
        public decimal Reading { get; set; }
        public DateTime ReadingDate { get; set; }
        public decimal? PreviousReading { get; set; }
        public decimal? Usage { get; set; }
        public string? Unit { get; set; }
        public string? Notes { get; set; }
        public Guid RecordedBy { get; set; }
        public Guid? FloorUnitId { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Navigation properties
        public string? PropertyTitle { get; set; }
        public string? RecordedByName { get; set; }
    }

    public class CreateMeterReadingDto
    {
        public Guid PropertyId { get; set; }
        public ReadingType ReadingType { get; set; }
        public decimal Reading { get; set; }
        public DateTime ReadingDate { get; set; }
        public decimal? PreviousReading { get; set; }
        public decimal? Usage { get; set; }
        public string? Unit { get; set; }
        public string? Notes { get; set; }
        public Guid RecordedBy { get; set; }
        public Guid? FloorUnitId { get; set; }
        // Optional: unit label when client doesn't know Unit Id
        public string? UnitNumber { get; set; }
    }

    public class MeterReadingListDto
    {
        public List<MeterReadingDto> MeterReadings { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}