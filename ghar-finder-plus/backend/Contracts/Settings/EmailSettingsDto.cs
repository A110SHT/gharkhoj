namespace GharKhoj.Api.Contracts.Settings
{
    public class EmailSettingsDto
    {
        public string SmtpHost { get; set; } = string.Empty;
        public int SmtpPort { get; set; }
        public bool EnableSsl { get; set; }
        public string FromAddress { get; set; } = string.Empty;
        public string FromName { get; set; } = string.Empty;
        public bool IsConfigured { get; set; }
    }
}