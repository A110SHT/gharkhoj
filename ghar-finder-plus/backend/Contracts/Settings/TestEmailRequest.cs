using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.Contracts.Settings
{
    public class TestEmailRequest
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
    }
}