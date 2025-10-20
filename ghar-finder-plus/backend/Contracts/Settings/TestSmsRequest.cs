using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.Contracts.Settings
{
    public class TestSmsRequest
    {
        [Required]
        [Phone]
        public string PhoneNumber { get; set; } = string.Empty;
    }
}