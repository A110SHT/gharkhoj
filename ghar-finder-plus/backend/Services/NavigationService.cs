using System.Security.Claims;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class NavigationService : INavigationService
    {
        private readonly GharKhojDbContext _db;
        private readonly ILogger<NavigationService> _logger;

        public NavigationService(GharKhojDbContext db, ILogger<NavigationService> logger)
        {
            _db = db;
            _logger = logger;
        }

        public class MenuNodeDto
        {
            public Guid Id { get; set; }
            public string Key { get; set; } = string.Empty;
            public string? DisplayName { get; set; }
            public string? Path { get; set; }
            public string Type { get; set; } = "Menu";
            public int SortOrder { get; set; }
            public string? Icon { get; set; }
            public List<MenuNodeDto> Children { get; set; } = new();
        }

        public async Task<Result<object>> GetNavigationForUserAsync(ClaimsPrincipal user)
        {
            try
            {
                var isSuperAdmin = user.IsInRole("SuperAdmin") ||
                                   user.Claims.Any(c => c.Type == ClaimTypes.Role && string.Equals(c.Value, "SuperAdmin", StringComparison.OrdinalIgnoreCase)) ||
                                   user.Claims.Any(c => c.Type.Equals("role", StringComparison.OrdinalIgnoreCase) && string.Equals(c.Value, "SuperAdmin", StringComparison.OrdinalIgnoreCase));

                var allMenus = await _db.FrontendMenus
                    .Where(m => m.IsActive)
                    .OrderBy(m => m.SortOrder)
                    .ToListAsync();

                HashSet<Guid> allowedMenuIds;
                if (isSuperAdmin)
                {
                    allowedMenuIds = allMenus.Select(m => m.Id).ToHashSet();
                }
                else
                {
                    var roles = user.Claims
                        .Where(c => c.Type == ClaimTypes.Role || c.Type.Equals("role", StringComparison.OrdinalIgnoreCase))
                        .Select(c => c.Value.ToLowerInvariant())
                        .Distinct()
                        .ToList();

                    var roleNameSet = new HashSet<string>(roles);
                    if (roleNameSet.Contains("owner") || roleNameSet.Contains("landlord"))
                    {
                        roleNameSet.Add("owner");
                        roleNameSet.Add("landlord");
                    }

                    var roleIds = await _db.Roles
                        .Where(r => roleNameSet.Contains(r.Name.ToLower()))
                        .Select(r => r.Id)
                        .ToListAsync();

                    allowedMenuIds = (await _db.RoleFrontendPermissions
                        .Where(p => roleIds.Contains(p.RoleId) && p.IsAllowed)
                        .Select(p => p.FrontendMenuId)
                        .ToListAsync()).ToHashSet();
                }

                var tree = BuildTree(allMenus, allowedMenuIds);
                return Result<object>.Ok(tree, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error building navigation menu for current user");
                return Result<object>.Fail("An error occurred while retrieving navigation", 500);
            }
        }

        private static List<MenuNodeDto> BuildTree(List<FrontendMenu> allMenus, HashSet<Guid> allowedIds)
        {
            var byParent = allMenus
                .GroupBy(m => m.ParentId ?? Guid.Empty)
                .ToDictionary(g => g.Key, g => g.ToList());

            List<MenuNodeDto> BuildChildren(Guid? parentId)
            {
                var lookupKey = parentId ?? Guid.Empty;
                if (!byParent.TryGetValue(lookupKey, out var children)) return new List<MenuNodeDto>();
                var result = new List<MenuNodeDto>();
                foreach (var child in children.OrderBy(c => c.SortOrder))
                {
                    var childNodes = BuildChildren(child.Id);
                    var isAllowed = allowedIds.Contains(child.Id) || childNodes.Any();
                    if (!isAllowed) continue;
                    result.Add(new MenuNodeDto
                    {
                        Id = child.Id,
                        Key = child.Key,
                        DisplayName = child.DisplayName,
                        Path = child.Path,
                        Type = child.Type.ToString(),
                        SortOrder = child.SortOrder,
                        Icon = child.Icon,
                        Children = childNodes
                    });
                }
                return result;
            }

            return BuildChildren(null);
        }
    }
}