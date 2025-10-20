using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IMeterReadingService
    {
        Task<Result<MeterReadingListDto>> GetMeterReadingsAsync(int page, int pageSize, Guid? propertyId, Guid? floorUnitId, string? readingType, DateTime? fromDate, DateTime? toDate, Guid currentUserId, bool isAdmin);
        Task<Result<MeterReadingListDto>> GetMeterReadingsByPropertyAsync(Guid propertyId, int page, int pageSize, Guid currentUserId, bool isAdmin);
        Task<Result<MeterReadingListDto>> GetMyMeterReadingsAsync(int page, int pageSize, Guid currentUserId);
        Task<Result<MeterReadingDto>> GetMeterReadingAsync(Guid id);
        Task<Result<MeterReadingDto>> CreateMeterReadingAsync(CreateMeterReadingDto dto, Guid currentUserId, string clientIp);
        Task<Result<bool>> DeleteMeterReadingAsync(Guid id, Guid currentUserId, string clientIp);
    }
}