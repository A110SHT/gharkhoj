namespace GharKhoj.Api.Contracts.Settings
{
    public class NotificationSettingsDto
    {
        public bool Email { get; set; }
        public bool Sms { get; set; }
        public bool Push { get; set; }
        public bool NewProperties { get; set; }
        public bool PriceUpdates { get; set; }
        public bool Inquiries { get; set; }
    }
}