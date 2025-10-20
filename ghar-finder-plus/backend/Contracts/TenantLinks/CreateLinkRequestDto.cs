namespace GharKhoj.Api.Contracts.TenantLinks
{
    public class CreateLinkRequestDto
    {
        public Guid PropertyId { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? UnitNumber { get; set; }
        public string? Message { get; set; }
    }
}