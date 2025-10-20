namespace GharKhoj.Api.Contracts.TenantLinks
{
    public class VerifyLinkDto
    {
        public string Token { get; set; } = string.Empty;
        public bool Accept { get; set; }
    }
}