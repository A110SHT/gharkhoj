using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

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

        public async Task<Result<HomepageSummaryDto>> GetHomepageSummaryAsync()
        {
            try
            {
                var dropdowns = await _settingsService.GetDropdownListsAsync();
                var propertyTypes = dropdowns.Success
                    ? (dropdowns.Value.PropertyTypes ?? new List<string> { "Apartment", "House", "Villa" })
                    : new List<string> { "Apartment", "House", "Villa" };

                var areas = new List<string>
                {
                    "Bhaisepati", "Thamel", "Jawalakhel", "Jhamsikhel", "Baneshwor", "Sanepa"
                };

                // Count for types
                var typeTasks = propertyTypes.Select(async t =>
                {
                    var res = await _propertyService.GetPropertyCountAsync(propertyType: t);
                    var count = res.Success ? res.Value : 0;
                    return new TypeCountDto { Type = t, Count = count };
                }).ToArray();

                // Count for areas (search uses address/city fields)
                var areaTasks = areas.Select(async a =>
                {
                    var res = await _propertyService.GetPropertyCountAsync(search: a);
                    var count = res.Success ? res.Value : 0;
                    return new AreaCountDto { Area = a, Count = count };
                }).ToArray();

                await Task.WhenAll(typeTasks);
                await Task.WhenAll(areaTasks);

                var dto = new HomepageSummaryDto
                {
                    PropertyTypes = typeTasks.Select(t => t.Result).ToList(),
                    Areas = areaTasks.Select(a => a.Result).ToList()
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