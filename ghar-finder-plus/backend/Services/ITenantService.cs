using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface ITenantService
    {
        Task<Result<TenantListDto>> GetTenantsAsync(int pageNumber = 1, int pageSize = 10, string? search = null, Guid? propertyId = null, string? status = null);
        Task<Result<TenantDto>> GetTenantAsync(Guid id);
        Task<Result<TenantDto>> GetTenantByUserAsync(Guid userId);
        Task<Result<TenantDto>> CreateTenantAsync(CreateTenantDto createTenantDto);
        Task<Result<TenantDto>> UpdateTenantAsync(Guid id, UpdateTenantDto updateTenantDto);
        Task<Result<string>> DeleteTenantAsync(Guid id);
        Task<Result<TenantListDto>> GetTenantsByPropertyAsync(Guid propertyId, int pageNumber = 1, int pageSize = 10);
    }
}