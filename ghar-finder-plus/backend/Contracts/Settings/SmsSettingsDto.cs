namespace GharKhoj.Api.Contracts.Settings
{
    public class SmsSettingsDto
    {
        public string Provider { get; set; } = string.Empty;
        public string ApiUrl { get; set; } = string.Empty;
        public string From { get; set; } = string.Empty;
        public bool Enabled { get; set; }
        public bool IsConfigured { get; set; }
    }
}