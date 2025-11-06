using System.Threading;
using System.Threading.Tasks;

namespace GharKhoj.Api.Services
{
    public interface IEndpointDiscoveryService
    {
        Task<int> SyncEndpointsAsync(CancellationToken cancellationToken = default);
    }
}