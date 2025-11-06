using System.Collections.Generic;

namespace GharKhoj.Api.Contracts.Settings
{
    public class DropdownListsDto
    {
        // Dynamic groups: key is the main dropdown name, value is its options
        public Dictionary<string, List<string>> Groups { get; set; } = new Dictionary<string, List<string>>();

        // Legacy fields retained for backward compatibility/fallback
        public List<string> PropertyTypes { get; set; } = new List<string>();
        public List<string> RentalScopes { get; set; } = new List<string>();
        public List<string> Amenities { get; set; } = new List<string>();
    }
}