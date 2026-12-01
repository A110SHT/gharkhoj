using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// IMemoryCache-backed implementation of ICacheService.
    /// Designed so it can be replaced by a Redis-backed implementation later without changing call sites.
    /// </summary>
    public class MemoryCacheService : ICacheService
    {
        private readonly IMemoryCache _cache;
        private readonly ILogger<MemoryCacheService> _logger;

        public MemoryCacheService(IMemoryCache cache, ILogger<MemoryCacheService> logger)
        {
            _cache = cache;
            _logger = logger;
        }

        public Task<T?> GetAsync<T>(string key, CancellationToken ct = default)
        {
            if (_cache.TryGetValue(key, out var obj) && obj is T typed)
            {
                return Task.FromResult<T?>(typed);
            }
            return Task.FromResult<T?>(default);
        }

        public Task SetAsync<T>(string key, T value, TimeSpan? ttl = null, CancellationToken ct = default)
        {
            var options = new MemoryCacheEntryOptions();
            if (ttl.HasValue)
            {
                options.AbsoluteExpirationRelativeToNow = ttl;
            }
            _cache.Set(key, value!, options);
            return Task.CompletedTask;
        }

        public async Task<T> GetOrCreateAsync<T>(string key, Func<CancellationToken, Task<T>> factory, TimeSpan ttl, CancellationToken ct = default)
        {
            if (_cache.TryGetValue(key, out var obj) && obj is T cached)
            {
                return cached;
            }

            var created = await factory(ct);
            var options = new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = ttl
            };
            _cache.Set(key, created!, options);
            return created;
        }

        public Task RemoveAsync(string key, CancellationToken ct = default)
        {
            _cache.Remove(key);
            return Task.CompletedTask;
        }

        public bool TryGetValue<T>(string key, out T? value)
        {
            if (_cache.TryGetValue(key, out var obj) && obj is T typed)
            {
                value = typed;
                return true;
            }
            value = default;
            return false;
        }
    }
}