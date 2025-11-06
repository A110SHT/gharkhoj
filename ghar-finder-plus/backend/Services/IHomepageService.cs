using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IHomepageService
    {
        Task<Result<HomepageSummaryDto>> GetHomepageSummaryAsync();
    }
}