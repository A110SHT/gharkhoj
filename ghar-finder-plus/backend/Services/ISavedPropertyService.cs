using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface ISavedPropertyService
    {
        Task<Result<SavedPropertyListDto>> GetSavedAsync(Guid userId, int pageNumber = 1, int pageSize = 10);

        Task<Result<SavedPropertyDto>> SaveAsync(Guid userId, Guid propertyId);

        Task<Result<string>> UnsaveAsync(Guid userId, Guid propertyId);
    }
}