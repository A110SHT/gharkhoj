using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;
using System.Text.Json;

namespace GharKhoj.Api.Services
{
    public class HomepageService : IHomepageService
    {
        private readonly ISettingsService _settingsService;
        private readonly IPropertyService _propertyService;
        private readonly ILogger<HomepageService> _logger;

        public HomepageService(ISettingsService settingsService, IPropertyService propertyService, ILogger<HomepageService> logger)
        {
            _settingsService = settingsService;
            _propertyService = propertyService;
            _logger = logger;
        }

        private HomepageSettingsDto BuildDefaultSettings(List<string>? allowedTypes)
        {
            var defaultTiles = new List<PropertyTileDto>();
            var types = (allowedTypes != null && allowedTypes.Count > 0) ? allowedTypes : new List<string> { "Apartment", "House", "Villa" };
            foreach (var t in types.Take(3))
            {
                defaultTiles.Add(new PropertyTileDto { TypeKey = t, Label = t, ShowCount = true });
            }
            return new HomepageSettingsDto
            {
                Banner = new BannerDto
                {
                    MediaType = "image",
                    Url = "/placeholder.svg",
                    Title = "Find Your Perfect Home",
                    Subtitle = "Browse curated listings from trusted owners and agencies",
                    CtaLabel = "Browse Properties",
                    CtaUrl = "/properties"
                },
                PopularAreas = new List<string> { "Bhaisepati", "Thamel", "Jawalakhel", "Jhamsikhel", "Baneshwor", "Sanepa" },
                PropertyTiles = defaultTiles
            };
        }

        public async Task<Result<HomepageSettingsDto>> GetSettingsAsync()
        {
            try
            {
                var dd = await _settingsService.GetDropdownListsAsync();
                var allowedTypes = dd.Success ? (dd.Value.PropertyTypes ?? new List<string>()) : new List<string>();
                var defaults = BuildDefaultSettings(allowedTypes);
                var settings = await _settingsService.GetSettingAsync("homepage_settings", "Homepage")
                               ?? JsonSerializer.Serialize(defaults);
                var dto = JsonSerializer.Deserialize<HomepageSettingsDto>(settings) ?? defaults;

                // Enforce constraints: max 16, valid types
                dto.PopularAreas = (dto.PopularAreas ?? new List<string>()).Take(16).ToList();
                dto.PropertyTiles = (dto.PropertyTiles ?? new List<PropertyTileDto>()).Take(16).ToList();
                if (allowedTypes.Count > 0)
                {
                    dto.PropertyTiles = dto.PropertyTiles
                        .Where(pt => !string.IsNullOrWhiteSpace(pt.TypeKey) && allowedTypes.Contains(pt.TypeKey))
                        .ToList();
                }

                return Result<HomepageSettingsDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving homepage settings");
                return Result<HomepageSettingsDto>.Fail("Failed to retrieve homepage settings", 500);
            }
        }

        public async Task<Result<object>> UpdateSettingsAsync(HomepageSettingsDto settings)
        {
            try
            {
                if (settings == null)
                {
                    return Result<object>.Fail("Invalid payload", 400);
                }

                var dd = await _settingsService.GetDropdownListsAsync();
                var allowedTypes = dd.Success ? (dd.Value.PropertyTypes ?? new List<string>()) : new List<string>();

                // Normalize and validate
                var mediaType = (settings.Banner?.MediaType ?? "image").ToLower();
                if (mediaType != "image" && mediaType != "video") mediaType = "image";
                if (settings.Banner == null) settings.Banner = new BannerDto { MediaType = mediaType, Url = "/placeholder.svg" };
                else settings.Banner.MediaType = mediaType;

                settings.PopularAreas = (settings.PopularAreas ?? new List<string>())
                    .Where(a => !string.IsNullOrWhiteSpace(a))
                    .Select(a => a.Trim())
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .Take(16)
                    .ToList();

                settings.PropertyTiles = (settings.PropertyTiles ?? new List<PropertyTileDto>())
                    .Where(t => !string.IsNullOrWhiteSpace(t.TypeKey))
                    .Select(t => new PropertyTileDto
                    {
                        TypeKey = t.TypeKey.Trim(),
                        Label = string.IsNullOrWhiteSpace(t.Label) ? t.TypeKey.Trim() : t.Label.Trim(),
                        ShowCount = t.ShowCount,
                        ImageUrl = string.IsNullOrWhiteSpace(t.ImageUrl) ? null : t.ImageUrl.Trim()
                    })
                    .Take(16)
                    .ToList();

                if (allowedTypes.Count > 0)
                {
                    settings.PropertyTiles = settings.PropertyTiles
                        .Where(pt => allowedTypes.Contains(pt.TypeKey))
                        .ToList();
                }

                var json = JsonSerializer.Serialize(settings);
                await _settingsService.SetSettingAsync("homepage_settings", json, "Homepage", "Homepage banner, areas, and tiles configuration");
                return Result<object>.Ok(new { message = "Homepage settings updated" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating homepage settings");
                return Result<object>.Fail("Failed to update homepage settings", 500);
            }
        }

        public async Task<Result<HomepageSummaryDto>> GetHomepageSummaryAsync()
        {
            try
            {
                // Load settings and allowed types
                var dd = await _settingsService.GetDropdownListsAsync();
                var allowedTypes = dd.Success ? (dd.Value.PropertyTypes ?? new List<string>()) : new List<string>();
                var settingsRes = await GetSettingsAsync();
                var settings = settingsRes.Success && settingsRes.Value != null
                    ? settingsRes.Value
                    : BuildDefaultSettings(allowedTypes);

                // Determine types and areas to count
                var typesToCount = (settings.PropertyTiles ?? new List<PropertyTileDto>())
                    .Select(t => t.TypeKey)
                    .Where(t => !string.IsNullOrWhiteSpace(t))
                    .Distinct()
                    .ToList();
                if (typesToCount.Count == 0)
                {
                    typesToCount = (allowedTypes.Count > 0 ? allowedTypes : new List<string> { "Apartment", "House", "Villa" })
                        .Take(3)
                        .ToList();
                }

                var areasToCount = (settings.PopularAreas ?? new List<string>());
                if (areasToCount.Count == 0)
                {
                    areasToCount = new List<string> { "Bhaisepati", "Thamel", "Jawalakhel", "Jhamsikhel", "Baneshwor", "Sanepa" };
                }

                // Prepare bulk count items
                var items = new List<BulkPropertyCountItemDto>();
                foreach (var t in typesToCount)
                {
                    items.Add(new BulkPropertyCountItemDto { Key = $"type:{t}", PropertyType = t });
                }
                foreach (var a in areasToCount)
                {
                    items.Add(new BulkPropertyCountItemDto { Key = $"area:{a}", Search = a });
                }

                var countsRes = await _propertyService.GetBulkPropertyCountsAsync(items);
                var counts = countsRes.Success ? countsRes.Value : new Dictionary<string, int>();

                var typeDtos = typesToCount.Select(t => new TypeCountDto
                {
                    Type = t,
                    Count = counts.TryGetValue($"type:{t}", out var c) ? c : 0
                }).ToList();

                var areaDtos = areasToCount.Select(a => new AreaCountDto
                {
                    Area = a,
                    Count = counts.TryGetValue($"area:{a}", out var c) ? c : 0
                }).ToList();

                var dto = new HomepageSummaryDto
                {
                    PropertyTypes = typeDtos,
                    Areas = areaDtos
                };

                return Result<HomepageSummaryDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error aggregating homepage summary");
                return Result<HomepageSummaryDto>.Fail("Failed to aggregate homepage data", 500);
            }
        }
    }
}