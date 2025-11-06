using System.Collections.Generic;

namespace GharKhoj.Api.DTOs
{
    public class UpdateUserRolesDto
    {
        public List<string> Roles { get; set; } = new List<string>();
    }
}