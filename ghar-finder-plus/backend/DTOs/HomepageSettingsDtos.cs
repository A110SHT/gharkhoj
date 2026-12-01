using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.DTOs
{
    public class BannerDto
    {
        [Required]
        [RegularExpression("^(image|video)$", ErrorMessage = "mediaType must be 'image' or 'video'")]
        public string MediaType { get; set; } = "image"; // image | video

        [Required]
        [MaxLength(2048)]
        public string Url { get; set; } = string.Empty; // image/video source URL

        [MaxLength(128)]
        public string Title { get; set; } = string.Empty;

        [MaxLength(256)]
        public string Subtitle { get; set; } = string.Empty;

        [MaxLength(64)]
        public string CtaLabel { get; set; } = string.Empty;

        [MaxLength(512)]
        public string CtaUrl { get; set; } = string.Empty;
    }

    public class PropertyTileDto
    {
        [Required]
        [MaxLength(64)]
        public string TypeKey { get; set; } = string.Empty; // must match allowed property types

        [MaxLength(128)]
        public string Label { get; set; } = string.Empty; // optional display label

        public bool ShowCount { get; set; } = true; // whether to show count badge on tile

        [MaxLength(2048)]
        public string? ImageUrl { get; set; } // optional custom image for tile
    }

    public class HomepageSettingsDto
    {
        public BannerDto Banner { get; set; } = new BannerDto
        {
            MediaType = "image",
            Url = "/placeholder.svg",
            Title = "Find Your Perfect Home",
            Subtitle = "Browse curated listings from trusted owners and agencies",
            CtaLabel = "Browse Properties",
            CtaUrl = "/properties"
        };

        public List<string> PopularAreas { get; set; } = new(); // max 16

        public List<PropertyTileDto> PropertyTiles { get; set; } = new(); // max 16
    }
}