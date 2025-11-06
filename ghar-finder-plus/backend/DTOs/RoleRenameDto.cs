using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.DTOs
{
    public class RoleRenameDto
    {
        [Required]
        public string OldName { get; set; } = string.Empty;

        [Required]
        [MinLength(2)]
        [MaxLength(32)]
        public string NewName { get; set; } = string.Empty;
    }
}