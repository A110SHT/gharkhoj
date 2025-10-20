using GharKhoj.Api.Models;

namespace GharKhoj.Api.DTOs
{
    public class TenantDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public Guid? UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public decimal SecurityDeposit { get; set; }
        public decimal MonthlyRent { get; set; }
        public string? UnitNumber { get; set; }
        public DateTime LeaseStartDate { get; set; }
        public DateTime LeaseEndDate { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        // Navigation properties
        public string? PropertyTitle { get; set; }
        public string? UserName { get; set; }
    }

    public class CreateTenantDto
    {
        public Guid PropertyId { get; set; }
        public Guid? UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public decimal SecurityDeposit { get; set; }
        public decimal MonthlyRent { get; set; }
        public string? UnitNumber { get; set; }
        public DateTime LeaseStartDate { get; set; }
        public DateTime LeaseEndDate { get; set; }
        public string? Notes { get; set; }
    }

    public class UpdateTenantDto
    {
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public decimal? SecurityDeposit { get; set; }
        public decimal? MonthlyRent { get; set; }
        public string? UnitNumber { get; set; }
        public DateTime? LeaseStartDate { get; set; }
        public DateTime? LeaseEndDate { get; set; }
        public string? Status { get; set; }
        public string? Notes { get; set; }
    }

    public class TenantListDto
    {
        public List<TenantDto> Tenants { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }
}