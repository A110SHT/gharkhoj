namespace GharKhoj.Api.Contracts.Settings
{
    public class PrivacySettingsDto
    {
        public string ProfileVisibility { get; set; } = "public";
        public bool ShowContact { get; set; }
        public bool ShowActivity { get; set; }
    }
}