using System.Security.Claims;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface INavigationService
    {
        Task<Result<object>> GetNavigationForUserAsync(ClaimsPrincipal user);
    }
}