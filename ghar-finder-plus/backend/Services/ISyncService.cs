using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface ISyncService
    {
        Task<Result<object>> SyncBackendEndpointsAsync();
        Task<Result<List<ApiEndpoint>>> GetBackendEndpointsAsync();
        Task<Result<object>> SyncFrontendPathsAsync(List<string> paths);
    }
}