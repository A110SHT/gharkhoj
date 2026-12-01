using System;
using System.Threading;
using System.Threading.Tasks;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// Abstraction for application-level caching.
    /// Default implementation uses IMemoryCache; can be swapped with Redis/IDistributedCache later without changing callers.
    /// </summary>
    public interface ICacheService
    {
        /// <summary>
        /// Try to get a cached value by key.
        /// </summary>
        Task<T?> GetAsync<T>(string key, CancellationToken ct = default);

        /// <summary>
        /// Set a cached value by key with optional TTL.
        /// </summary>
        Task SetAsync<T>(string key, T value, TimeSpan? ttl = null, CancellationToken ct = default);

        /// <summary>
        /// Get the cached value if present; otherwise compute via factory, cache it for ttl, and return the computed value.
        /// </summary>
        Task<T> GetOrCreateAsync<T>(string key, Func<CancellationToken, Task<T>> factory, TimeSpan ttl, CancellationToken ct = default);

        /// <summary>
        /// Remove a cached entry.
        /// </summary>
        Task RemoveAsync(string key, CancellationToken ct = default);

        /// <summary>
        /// Synchronous try-get helper for quick checks.
        /// </summary>
        bool TryGetValue<T>(string key, out T? value);
    }
}