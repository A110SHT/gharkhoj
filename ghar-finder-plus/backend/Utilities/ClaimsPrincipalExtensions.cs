using System;
using System.Security.Claims;

namespace GharKhoj.Api.Utilities
{
    public static class ClaimsPrincipalExtensions
    {
        public static Guid GetCurrentUserId(this ClaimsPrincipal user)
        {
            if (user == null) return Guid.Empty;

            var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)
                               ?? user.FindFirst("sub")
                               ?? user.FindFirst("id");

            return userIdClaim != null && Guid.TryParse(userIdClaim.Value, out var userId)
                ? userId
                : Guid.Empty;
        }
    }
}