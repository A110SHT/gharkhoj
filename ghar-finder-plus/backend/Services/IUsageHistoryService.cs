using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IUsageHistoryService
    {
        Task<Result<UsageHistoryListDto>> GetUsageHistoriesAsync(int page, int pageSize, Guid? propertyId, Guid? tenantId, string? chargeType, DateTime? fromDate, DateTime? toDate, Guid currentUserId, bool isAdmin);
        Task<Result<UsageHistoryDto>> GetUsageHistoryAsync(Guid id);
        Task<Result<UsageHistoryListDto>> GetUsageHistoriesByPropertyAsync(Guid propertyId, int page, int pageSize, Guid currentUserId, bool isAdmin);
        Task<Result<UsageHistoryListDto>> GetUsageHistoriesByTenantAsync(Guid tenantId, int page, int pageSize, Guid currentUserId, bool isAdmin);
        Task<Result<UsageHistoryListDto>> GetMyUsageHistoriesAsync(Guid currentUserId, int page, int pageSize);
        Task<Result<UsageHistoryDto>> CreateUsageHistoryAsync(CreateUsageHistoryDto dto, Guid currentUserId, string clientIp);
        Task<Result<bool>> DeleteUsageHistoryAsync(Guid id, Guid currentUserId, string clientIp);
    }
}