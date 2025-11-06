using System.Text.Json;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class RoleManagementService : IRoleManagementService
    {
        private readonly GharKhojDbContext _db;
        private readonly ISettingsService _settingsService;
        private readonly IRoleService _roleService;
        private readonly ILogger<RoleManagementService> _logger;

        public RoleManagementService(GharKhojDbContext db, ISettingsService settingsService, IRoleService roleService, ILogger<RoleManagementService> logger)
        {
            _db = db;
            _settingsService = settingsService;
            _roleService = roleService;
            _logger = logger;
        }

        public async Task<Result<object>> GetAllowedRolesAsync(bool publicOnly)
        {
            try
            {
                var roles = _roleService.GetAllowedRoles().ToList();
                if (publicOnly)
                {
                    var publicJson = await _settingsService.GetSettingAsync("roles.public", "System");
                    var publicList = new List<string>();
                    if (!string.IsNullOrEmpty(publicJson))
                    {
                        try { publicList = JsonSerializer.Deserialize<List<string>>(publicJson) ?? new List<string>(); }
                        catch { publicList = new List<string>(); }
                    }
                    var filtered = roles.Where(r => publicList.Any(p => string.Equals(p, r, StringComparison.OrdinalIgnoreCase))).ToList();

                    // Fallback: if no public list configured, default to Tenant or first allowed
                    if (filtered.Count == 0 && roles.Any())
                    {
                        var fallback = roles.FirstOrDefault(r => string.Equals(r, "Tenant", StringComparison.OrdinalIgnoreCase));
                        if (!string.IsNullOrEmpty(fallback)) filtered.Add(fallback);
                        else filtered.Add(roles[0]);
                    }

                    return Result<object>.Ok(filtered, 200);
                }

                return Result<object>.Ok(roles, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving allowed roles");
                return Result<object>.Fail("An error occurred while retrieving roles", 500);
            }
        }

        public async Task<Result<object>> AddAllowedRoleAsync(RoleCreateDto dto)
        {
            try
            {
                if (dto == null || string.IsNullOrWhiteSpace(dto.Role))
                {
                    return Result<object>.Fail("Role is required", 400);
                }

                var role = dto.Role.Trim();
                if (role.Length < 2 || role.Length > 32)
                {
                    return Result<object>.Fail("Role must be between 2 and 32 characters", 400);
                }

                if (_roleService.IsValidRole(role))
                {
                    return Result<object>.Fail($"Role {role} already exists", 409);
                }

                var added = _roleService.AddAllowedRole(role);
                if (!added)
                {
                    return Result<object>.Fail("Failed to add role", 500);
                }

                var existingJson = await _settingsService.GetSettingAsync("roles.allowed", "System");
                var list = new List<string>();
                if (!string.IsNullOrEmpty(existingJson))
                {
                    try { list = JsonSerializer.Deserialize<List<string>>(existingJson) ?? new List<string>(); }
                    catch { list = new List<string>(); }
                }
                if (!list.Any(r => string.Equals(r, role, StringComparison.OrdinalIgnoreCase)))
                {
                    list.Add(role);
                }

                var json = JsonSerializer.Serialize(list);
                await _settingsService.SetSettingAsync("roles.allowed", json, "System", "Additional allowed roles");

                // Update public registration roles if requested
                if (dto.IsPubliclyRegisterable)
                {
                    var publicJson = await _settingsService.GetSettingAsync("roles.public", "System");
                    var publicList = new List<string>();
                    if (!string.IsNullOrEmpty(publicJson))
                    {
                        try { publicList = JsonSerializer.Deserialize<List<string>>(publicJson) ?? new List<string>(); }
                        catch { publicList = new List<string>(); }
                    }
                    if (!publicList.Any(r => string.Equals(r, role, StringComparison.OrdinalIgnoreCase)))
                    {
                        publicList.Add(role);
                        var pubJson = JsonSerializer.Serialize(publicList);
                        await _settingsService.SetSettingAsync("roles.public", pubJson, "System", "Publicly registerable roles");
                    }
                }

                return Result<object>.Ok(new { message = $"Role {role} added successfully" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error adding allowed role");
                return Result<object>.Fail("An error occurred while adding role", 500);
            }
        }

        public async Task<Result<object>> GetPublicRolesAsync()
        {
            try
            {
                var allowed = _roleService.GetAllowedRoles().ToList();
                var publicJson = await _settingsService.GetSettingAsync("roles.public", "System");
                var publicList = new List<string>();
                if (!string.IsNullOrEmpty(publicJson))
                {
                    try { publicList = JsonSerializer.Deserialize<List<string>>(publicJson) ?? new List<string>(); }
                    catch { publicList = new List<string>(); }
                }
                var filtered = allowed.Where(r => publicList.Any(p => string.Equals(p, r, StringComparison.OrdinalIgnoreCase))).ToList();

                // Fallback similar to allowed?publicOnly=true
                if (filtered.Count == 0 && allowed.Any())
                {
                    var fallback = allowed.FirstOrDefault(r => string.Equals(r, "Tenant", StringComparison.OrdinalIgnoreCase));
                    if (!string.IsNullOrEmpty(fallback)) filtered.Add(fallback);
                    else filtered.Add(allowed[0]);
                }

                return Result<object>.Ok(filtered, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving public roles");
                return Result<object>.Fail("An error occurred while retrieving public roles", 500);
            }
        }

        public async Task<Result<object>> SetPublicFlagAsync(string role, bool isPublic)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(role))
                {
                    return Result<object>.Fail("Role is required", 400);
                }
                var normalized = role.Trim();

                // Prevent making critical roles public
                if (string.Equals(normalized, "SuperAdmin", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(normalized, "Admin", StringComparison.OrdinalIgnoreCase))
                {
                    return Result<object>.Fail("Admin/SuperAdmin roles cannot be public", 400);
                }

                // Must be in allowed list
                var allowed = _roleService.GetAllowedRoles();
                if (!allowed.Any(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase)))
                {
                    return Result<object>.Fail($"Role {normalized} is not allowed", 404);
                }

                var publicJson = await _settingsService.GetSettingAsync("roles.public", "System");
                var publicList = new List<string>();
                if (!string.IsNullOrEmpty(publicJson))
                {
                    try { publicList = JsonSerializer.Deserialize<List<string>>(publicJson) ?? new List<string>(); }
                    catch { publicList = new List<string>(); }
                }

                if (isPublic)
                {
                    if (!publicList.Any(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase)))
                    {
                        publicList.Add(normalized);
                    }
                }
                else
                {
                    publicList.RemoveAll(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase));
                }

                var newJson = JsonSerializer.Serialize(publicList);
                await _settingsService.SetSettingAsync("roles.public", newJson, "System", "Publicly registerable roles");

                return Result<object>.Ok(new { message = $"Role {normalized} public flag updated" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating role public flag");
                return Result<object>.Fail("An error occurred while updating public flag", 500);
            }
        }

        public async Task<Result<object>> RenameRoleAsync(RoleRenameDto dto)
        {
            try
            {
                if (dto == null || string.IsNullOrWhiteSpace(dto.OldName) || string.IsNullOrWhiteSpace(dto.NewName))
                {
                    return Result<object>.Fail("OldName and NewName are required", 400);
                }

                var oldName = dto.OldName.Trim();
                var newName = dto.NewName.Trim();

                if (string.Equals(oldName, newName, StringComparison.OrdinalIgnoreCase))
                {
                    return Result<object>.Fail("New name must be different from old name", 400);
                }

                if (newName.Length < 2 || newName.Length > 32)
                {
                    return Result<object>.Fail("Role name must be between 2 and 32 characters", 400);
                }

                // Prevent renaming to or from critical roles
                if (string.Equals(oldName, "Admin", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(oldName, "SuperAdmin", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(newName, "Admin", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(newName, "SuperAdmin", StringComparison.OrdinalIgnoreCase))
                {
                    return Result<object>.Fail("Admin/SuperAdmin roles cannot be renamed to or from", 400);
                }

                // Conflict: if new name already exists in allowed roles
                if (_roleService.IsValidRole(newName))
                {
                    return Result<object>.Fail($"Role {newName} already exists", 409);
                }

                // Only allow renaming dynamic roles present in settings
                var existingJson = await _settingsService.GetSettingAsync("roles.allowed", "System");
                var list = new List<string>();
                if (!string.IsNullOrEmpty(existingJson))
                {
                    try { list = JsonSerializer.Deserialize<List<string>>(existingJson) ?? new List<string>(); }
                    catch { list = new List<string>(); }
                }

                var index = list.FindIndex(r => string.Equals(r, oldName, StringComparison.OrdinalIgnoreCase));
                if (index < 0)
                {
                    return Result<object>.Fail($"Role {oldName} is not a dynamic role", 404);
                }

                // Update dynamic allowed list
                list[index] = newName;
                var json = JsonSerializer.Serialize(list);
                await _settingsService.SetSettingAsync("roles.allowed", json, "System", "Additional allowed roles");

                // Update public list if present
                var publicJson = await _settingsService.GetSettingAsync("roles.public", "System");
                if (!string.IsNullOrEmpty(publicJson))
                {
                    var publicList = new List<string>();
                    try { publicList = JsonSerializer.Deserialize<List<string>>(publicJson) ?? new List<string>(); }
                    catch { publicList = new List<string>(); }
                    var changed = false;
                    for (int i = 0; i < publicList.Count; i++)
                    {
                        if (string.Equals(publicList[i], oldName, StringComparison.OrdinalIgnoreCase))
                        {
                            publicList[i] = newName;
                            changed = true;
                        }
                    }
                    if (changed)
                    {
                        var pubJson = JsonSerializer.Serialize(publicList);
                        await _settingsService.SetSettingAsync("roles.public", pubJson, "System", "Publicly registerable roles");
                    }
                }

                // Update in-memory role service
                _roleService.RemoveAllowedRole(oldName);
                _roleService.AddAllowedRole(newName);

                // Update user roles in DB
                var affected = await _db.UserRoles
                    .Where(ur => ur.Role.ToLower() == oldName.ToLower())
                    .ToListAsync();
                if (affected.Count > 0)
                {
                    foreach (var ur in affected) ur.Role = newName;
                    await _db.SaveChangesAsync();
                }

                return Result<object>.Ok(new { message = $"Role {oldName} renamed to {newName}" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error renaming role");
                return Result<object>.Fail("An error occurred while renaming the role", 500);
            }
        }

        public async Task<Result<object>> RemoveRoleAsync(string role)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(role))
                {
                    return Result<object>.Fail("Role is required", 400);
                }
                var normalized = role.Trim();
        
                // Prevent removing built-in critical roles
                if (string.Equals(normalized, "SuperAdmin", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(normalized, "Admin", StringComparison.OrdinalIgnoreCase))
                {
                    return Result<object>.Fail("Admin/SuperAdmin roles cannot be removed", 400);
                }
        
                // Load dynamic allowed list from settings and ensure role exists there
                var existingJson = await _settingsService.GetSettingAsync("roles.allowed", "System");
                var list = new List<string>();
                if (!string.IsNullOrEmpty(existingJson))
                {
                    try { list = System.Text.Json.JsonSerializer.Deserialize<List<string>>(existingJson) ?? new List<string>(); }
                    catch { list = new List<string>(); }
                }
        
                var index = list.FindIndex(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase));
                if (index < 0)
                {
                    return Result<object>.Fail($"Role {normalized} is not a dynamic role", 404);
                }
        
                // Remove from dynamic allowed list
                list.RemoveAt(index);
                var json = System.Text.Json.JsonSerializer.Serialize(list);
                await _settingsService.SetSettingAsync("roles.allowed", json, "System", "Additional allowed roles");
        
                // Also remove from public list if present
                var publicJson = await _settingsService.GetSettingAsync("roles.public", "System");
                if (!string.IsNullOrEmpty(publicJson))
                {
                    var publicList = new List<string>();
                    try { publicList = System.Text.Json.JsonSerializer.Deserialize<List<string>>(publicJson) ?? new List<string>(); }
                    catch { publicList = new List<string>(); }
                    if (publicList.RemoveAll(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase)) > 0)
                    {
                        var pubJson = System.Text.Json.JsonSerializer.Serialize(publicList);
                        await _settingsService.SetSettingAsync("roles.public", pubJson, "System", "Publicly registerable roles");
                    }
                }
        
                // Update in-memory allowed roles
                _roleService.RemoveAllowedRole(normalized);
        
                // Unassign role from all users (remove UserRole entries)
                var affected = await _db.UserRoles
                    .Where(ur => ur.Role.ToLower() == normalized.ToLower())
                    .ToListAsync();
                if (affected.Count > 0)
                {
                    _db.UserRoles.RemoveRange(affected);
                    await _db.SaveChangesAsync();
                }
        
                return Result<object>.Ok(new { message = $"Role {normalized} removed and unassigned from users" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error removing allowed role");
                return Result<object>.Fail("An error occurred while removing role", 500);
            }
        }

        public async Task<Result<object>> SetFrontendPermissionForRoleAsync(string role, Guid menuId, bool isAllowed)
        {
            using var tx = await _db.Database.BeginTransactionAsync();
            try
            {
                if (string.IsNullOrWhiteSpace(role))
                {
                    _logger.LogWarning("Permission update failed: missing role. menuId={MenuId}", menuId);
                    return Result<object>.Fail("Role is required", 400);
                }
                var normalized = role.Trim();
                _logger.LogInformation("Starting permission update: role={Role}, menuId={MenuId}, isAllowed={IsAllowed}", normalized, menuId, isAllowed);

                if (string.Equals(normalized, "SuperAdmin", StringComparison.OrdinalIgnoreCase))
                {
                    _logger.LogWarning("Permission update rejected for SuperAdmin: role={Role}, menuId={MenuId}", normalized, menuId);
                    return Result<object>.Fail("SuperAdmin has access to all menus and cannot be restricted", 400);
                }

                var roleEntity = await _db.Roles.FirstOrDefaultAsync(r => r.Name.ToLower() == normalized.ToLower());
                if (roleEntity == null)
                {
                    var allowed = _roleService.GetAllowedRoles();
                    if (!allowed.Any(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase)))
                    {
                        _logger.LogWarning("Permission update failed: role not allowed. role={Role}", normalized);
                        return Result<object>.Fail("Role not found or not allowed", 404);
                    }

                    roleEntity = new Models.Role
                    {
                        Id = Guid.NewGuid(),
                        Name = normalized,
                        Description = "Auto-created for frontend permissions"
                    };
                    _db.Roles.Add(roleEntity);
                    await _db.SaveChangesAsync();
                    _logger.LogInformation("Auto-created role for permissions: role={Role}, roleId={RoleId}", normalized, roleEntity.Id);
                }

                var menuEntity = await _db.FrontendMenus.FirstOrDefaultAsync(m => m.Id == menuId);
                if (menuEntity == null)
                {
                    _logger.LogWarning("Permission update failed: menu not found. menuId={MenuId}", menuId);
                    return Result<object>.Fail("Frontend menu not found", 404);
                }

                var now = DateTime.UtcNow;
                var existingFrontend = await _db.RoleFrontendPermissions
                    .FirstOrDefaultAsync(p => p.RoleId == roleEntity.Id && p.FrontendMenuId == menuId);

                if (existingFrontend == null)
                {
                    existingFrontend = new Models.RoleFrontendPermission
                    {
                        Id = Guid.NewGuid(),
                        RoleId = roleEntity.Id,
                        FrontendMenuId = menuId,
                        IsAllowed = isAllowed,
                        CreatedAt = now,
                        UpdatedAt = now
                    };
                    _db.RoleFrontendPermissions.Add(existingFrontend);
                    _logger.LogInformation("Inserted RoleFrontendPermission: roleId={RoleId}, menuId={MenuId}, allowed={Allowed}", roleEntity.Id, menuId, isAllowed);
                }
                else
                {
                    existingFrontend.IsAllowed = isAllowed;
                    existingFrontend.UpdatedAt = now;
                    _logger.LogInformation("Updated RoleFrontendPermission: roleId={RoleId}, menuId={MenuId}, allowed={Allowed}", roleEntity.Id, menuId, isAllowed);
                }

                await _db.SaveChangesAsync();

                // 1) Retrieve mappings BY menuId (not by ApiEndpoints Id), aligned with your sequence
                var mappings = await _db.FrontendToEndpointMappings
                    .Where(m => m.FrontendMenuId == menuId)
                    .ToListAsync();

                // 2) Validate mappings
                if (mappings.Count == 0)
                {
                    _logger.LogWarning("No endpoint mappings for menuId={MenuId}; frontend permission updated but no backend permissions to sync", menuId);
                    // Continue to commit frontend change even if no backend mappings
                }

                // 3) Upsert RoleApiPermissions with verified endpoint mappings
                int updatedApiCount = 0;
                foreach (var map in mappings)
                {
                    var apiEndpoint = await _db.ApiEndpoints.FirstOrDefaultAsync(a => a.Id == map.ApiEndpointId);
                    if (apiEndpoint == null)
                    {
                        _logger.LogWarning("Skipping mapping with missing ApiEndpoint: mappingId={MappingId}, apiEndpointId={ApiEndpointId}", map.Id, map.ApiEndpointId);
                        continue;
                    }

                    var existingApi = await _db.RoleApiPermissions
                        .FirstOrDefaultAsync(p => p.RoleId == roleEntity.Id && p.ApiEndpointId == apiEndpoint.Id);

                    if (existingApi == null)
                    {
                        existingApi = new Models.RoleApiPermission
                        {
                            Id = Guid.NewGuid(),
                            RoleId = roleEntity.Id,
                            ApiEndpointId = apiEndpoint.Id,
                            IsAllowed = isAllowed,
                            CreatedAt = now,
                            UpdatedAt = now
                        };
                        _db.RoleApiPermissions.Add(existingApi);
                        _logger.LogInformation("Inserted RoleApiPermission: roleId={RoleId}, apiEndpointId={ApiEndpointId}, allowed={Allowed}", roleEntity.Id, apiEndpoint.Id, isAllowed);
                    }
                    else
                    {
                        existingApi.IsAllowed = isAllowed;
                        existingApi.UpdatedAt = now;
                        _logger.LogInformation("Updated RoleApiPermission: roleId={RoleId}, apiEndpointId={ApiEndpointId}, allowed={Allowed}", roleEntity.Id, apiEndpoint.Id, isAllowed);
                    }

                    updatedApiCount++;
                }

                // 4) Transaction handling: commit only after both operations succeed
                await _db.SaveChangesAsync();
                await tx.CommitAsync();

                // 5) Verify by querying the current state post-commit
                var verifiedFrontend = await _db.RoleFrontendPermissions
                    .AsNoTracking()
                    .FirstOrDefaultAsync(p => p.RoleId == roleEntity.Id && p.FrontendMenuId == menuId);
                var verifiedApiCount = await _db.RoleApiPermissions
                    .AsNoTracking()
                    .CountAsync(p => p.RoleId == roleEntity.Id && mappings.Select(m => m.ApiEndpointId).Contains(p.ApiEndpointId) && p.IsAllowed == isAllowed);

                _logger.LogInformation("Permission update completed: role={Role}, menuId={MenuId}, allowed={Allowed}, endpointsUpdated={UpdatedCount}, endpointsVerified={VerifiedCount}", normalized, menuId, isAllowed, updatedApiCount, verifiedApiCount);

                return Result<object>.Ok(new { role = normalized, menuId, allowed = isAllowed, endpointsUpdated = updatedApiCount, endpointsVerified = verifiedApiCount }, 200);
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                _logger.LogError(ex, "Permission update rolled back: role={Role}, menuId={MenuId}", role, menuId);
                return Result<object>.Fail("An error occurred while updating permissions", 500);
            }
        }

        public async Task<Result<object>> GetRoleApiPermissionsAsync(string? role, string? search)
        {
            try
            {
                var query = from rp in _db.RoleApiPermissions
                            join r in _db.Roles on rp.RoleId equals r.Id
                            join a in _db.ApiEndpoints on rp.ApiEndpointId equals a.Id
                            where rp.IsAllowed
                            select new
                            {
                                Role = r.Name,
                                Controller = a.Controller,
                                Action = a.Action,
                                HttpMethod = a.HttpMethod,
                                RouteTemplate = a.RouteTemplate
                            };

                if (!string.IsNullOrWhiteSpace(role))
                {
                    var normalized = role.Trim().ToLower();
                    query = query.Where(x => x.Role.ToLower() == normalized);
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var s = search.Trim().ToLower();
                    query = query.Where(x =>
                        (x.Controller ?? string.Empty).ToLower().Contains(s) ||
                        (x.Action ?? string.Empty).ToLower().Contains(s) ||
                        (x.HttpMethod ?? string.Empty).ToLower().Contains(s) ||
                        (x.RouteTemplate ?? string.Empty).ToLower().Contains(s));
                }

                var list = await query
                    .OrderBy(x => x.Role)
                    .ThenBy(x => x.Controller)
                    .ThenBy(x => x.Action)
                    .ThenBy(x => x.HttpMethod)
                    .Select(x => new RoleApiPermissionDto
                    {
                        Role = x.Role,
                        Controller = x.Controller ?? string.Empty,
                        Action = x.Action ?? string.Empty,
                        HttpMethod = x.HttpMethod,
                        RouteTemplate = x.RouteTemplate
                    })
                    .ToListAsync();

                _logger.LogInformation("Listed {Count} role API permissions with role='{Role}' and search='{Search}'", list.Count, role, search);
                return Result<object>.Ok(list, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error listing role API permissions");
                return Result<object>.Fail("An error occurred while retrieving API permissions", 500);
            }
        }

        public async Task<Result<object>> GetFrontendMenuPathsByRoleAsync(string role)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(role))
                {
                    return Result<object>.Fail("Role is required", 400);
                }
                var normalized = role.Trim();

                // SuperAdmin: access to all active menus
                if (string.Equals(normalized, "SuperAdmin", StringComparison.OrdinalIgnoreCase))
                {
                    var allPaths = await _db.FrontendMenus
                        .Where(m => m.IsActive && m.Path != null)
                        .Select(m => m.Path!)
                        .Distinct()
                        .ToListAsync();
                    return Result<object>.Ok(allPaths, 200);
                }

                var roleEntity = await _db.Roles.FirstOrDefaultAsync(r => r.Name.ToLower() == normalized.ToLower());
                if (roleEntity == null)
                {
                    return Result<object>.Ok(new List<string>(), 200);
                }

                var allowedMenuIds = await _db.RoleFrontendPermissions
                    .Where(p => p.RoleId == roleEntity.Id && p.IsAllowed)
                    .Select(p => p.FrontendMenuId)
                    .Distinct()
                    .ToListAsync();

                var allowedPaths = await _db.FrontendMenus
                    .Where(m => allowedMenuIds.Contains(m.Id) && m.IsActive && m.Path != null)
                    .Select(m => m.Path!)
                    .Distinct()
                    .ToListAsync();

                return Result<object>.Ok(allowedPaths, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving frontend menu paths for role {Role}", role);
                return Result<object>.Fail("An error occurred while retrieving frontend menu paths", 500);
            }
        }

        public async Task<Result<object>> GetFrontendMenuIdsByRoleAsync(string role)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(role))
                {
                    return Result<object>.Fail("Role is required", 400);
                }
                var normalized = role.Trim();

                // SuperAdmin: access to all active menu IDs
                if (string.Equals(normalized, "SuperAdmin", StringComparison.OrdinalIgnoreCase))
                {
                    var allIds = await _db.FrontendMenus
                        .Where(m => m.IsActive)
                        .Select(m => m.Id)
                        .Distinct()
                        .ToListAsync();
                    return Result<object>.Ok(allIds, 200);
                }

                var roleEntity = await _db.Roles.FirstOrDefaultAsync(r => r.Name.ToLower() == normalized.ToLower());
                if (roleEntity == null)
                {
                    return Result<object>.Ok(new List<Guid>(), 200);
                }

                var allowedMenuIds = await _db.RoleFrontendPermissions
                    .Where(p => p.RoleId == roleEntity.Id && p.IsAllowed)
                    .Select(p => p.FrontendMenuId)
                    .Distinct()
                    .ToListAsync();

                return Result<object>.Ok(allowedMenuIds, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving frontend menu IDs for role {Role}", role);
                return Result<object>.Fail("An error occurred while retrieving frontend menu IDs", 500);
            }
        }
    }
}