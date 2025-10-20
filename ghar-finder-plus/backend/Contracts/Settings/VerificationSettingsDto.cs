namespace GharKhoj.Api.Contracts.Settings
{
    public class VerificationSettingsDto
    {
        public bool EmailVerificationEnabled { get; set; }
        public bool PhoneVerificationEnabled { get; set; }
        public int EmailTokenExpiryMinutes { get; set; }
        public int PhoneCodeExpiryMinutes { get; set; }
        public int MaxVerificationAttempts { get; set; }
    }
}