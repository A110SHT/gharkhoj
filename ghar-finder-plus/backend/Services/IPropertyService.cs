using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;
using Microsoft.AspNetCore.Http;

namespace GharKhoj.Api.Services
{
    public interface IPropertyService
    {
        Task<Result<PropertyListDto>> GetPropertiesAsync(
            int pageNumber = 1,
            int pageSize = 10,
            string? search = null,
            string? city = null,
            string? propertyType = null,
            string? status = null,
            decimal? minPrice = null,
            decimal? maxPrice = null,
            int? bedrooms = null,
            int? bathrooms = null);

        Task<Result<PropertyDto>> GetPropertyAsync(Guid id);

        Task<Result<PropertyDto>> CreatePropertyAsync(CreatePropertyDto createPropertyDto, Guid currentUserId, bool isAdmin);

        Task<Result<PropertyDto>> UpdatePropertyAsync(Guid id, UpdatePropertyDto updatePropertyDto, Guid currentUserId, bool isAdmin);

        Task<Result<string>> DeletePropertyAsync(Guid id, Guid currentUserId, bool isAdmin);

        Task<Result<List<PropertyDto>>> GetPropertiesByOwnerAsync(Guid ownerId, Guid currentUserId, bool isAdmin);

        Task<Result<List<string>>> UploadPropertyImagesAsync(Guid propertyId, IFormFileCollection files, Guid currentUserId, bool isAdmin);

        Task<Result<object>> DeletePropertyImageAsync(Guid propertyId, string fileName, Guid currentUserId, bool isAdmin);

        // Lightweight count operations for homepage and analytics
        Task<Result<int>> GetPropertyCountAsync(
            string? search = null,
            string? city = null,
            string? propertyType = null,
            string? status = null,
            decimal? minPrice = null,
            decimal? maxPrice = null,
            int? bedrooms = null,
            int? bathrooms = null);

        Task<Result<Dictionary<string, int>>> GetBulkPropertyCountsAsync(List<BulkPropertyCountItemDto> items);
    }
}