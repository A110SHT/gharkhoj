using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IFrontendMenuService
    {
        Task<Result<List<FrontendMenuListDto>>> GetMenusAsync();
        Task<Result<FrontendMenuListDto>> CreateMenuAsync(CreateFrontendMenuDto dto);
        Task<Result<FrontendMenuListDto>> UpdateMenuAsync(Guid id, UpdateFrontendMenuDto dto);
        Task<Result<string>> DeleteMenuAsync(Guid id);

        Task<Result<List<FrontendToEndpointMapping>>> GetMappingsAsync(Guid frontendMenuId);
        Task<Result<FrontendToEndpointMapping>> AddMappingAsync(MappingUpsertDto dto);
        Task<Result<string>> RemoveMappingAsync(Guid id);
    }
}