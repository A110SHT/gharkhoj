using System.Threading;
using System.Threading.Tasks;

namespace GharKhoj.Api.Services
{
    public interface ISuperAdminSeeder
    {
        Task SeedAsync(CancellationToken cancellationToken = default);
    }
}