using GharKhoj.Api.Models;

namespace GharKhoj.Api.DTOs
{
    public class UsageHistoryDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public Guid? TenantId { get; set; }
        public Guid? FloorUnitId { get; set; }
        public string ChargeType { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateTime UsageDate { get; set; }
        public DateTime EffectiveFrom { get; set; }
        public decimal? Quantity { get; set; }
        public string? Unit { get; set; }
        public string? Description { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Navigation properties
        public string? PropertyTitle { get; set; }
        public string? TenantName { get; set; }
    }

    public class CreateUsageHistoryDto
    {
        public Guid PropertyId { get; set; }
        public Guid? TenantId { get; set; }
        public Guid? FloorUnitId { get; set; }
        public ChargeType ChargeType { get; set; }
        public decimal Amount { get; set; }
        public DateTime UsageDate { get; set; }
        public DateTime? EffectiveFrom { get; set; }
        public decimal? Quantity { get; set; }
        public string? Unit { get; set; }
        public string? Description { get; set; }
    }

    public class UsageHistoryListDto
    {
        public List<UsageHistoryDto> UsageHistories { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}