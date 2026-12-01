using System;
using System.Threading.Tasks;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;

namespace Backend.Tests.Infrastructure
{
    // Simple controllable stub for IRoleManagementService used by controller tests
    public class TestRoleManagementService : IRoleManagementService
    {
        // Captured parameters for assertions
        public bool LastPublicOnly { get; private set; }
        public string? LastRole { get; private set; }
        public Guid LastMenuId { get; private set; }
        public bool LastIsAllowed { get; private set; }
        public RoleCreateDto? LastCreateDto { get; private set; }
        public RoleRenameDto? LastRenameDto { get; private set; }
        public (string? role, string? search) LastApiPermissionQuery { get; private set; }

        // Configurable responses
        public Func<bool, Task<Result<object>>>? GetAllowedRolesHandler { get; set; }
        public Func<Task<Result<object>>>? GetPublicRolesHandler { get; set; }
        public Func<RoleCreateDto, Task<Result<object>>>? AddAllowedRoleHandler { get; set; }
        public Func<string, Task<Result<object>>>? RemoveRoleHandler { get; set; }
        public Func<string, bool, Task<Result<object>>>? SetPublicFlagHandler { get; set; }
        public Func<RoleRenameDto, Task<Result<object>>>? RenameRoleHandler { get; set; }
        public Func<string, Task<Result<object>>>? GetFrontendMenuPathsHandler { get; set; }
        public Func<string, Task<Result<object>>>? GetFrontendMenuIdsHandler { get; set; }
        public Func<string, Guid, bool, Task<Result<object>>>? SetFrontendPermissionHandler { get; set; }
        public Func<string?, string?, Task<Result<object>>>? GetRoleApiPermissionsHandler { get; set; }

        public Task<Result<object>> GetAllowedRolesAsync(bool publicOnly)
        {
            LastPublicOnly = publicOnly;
            if (GetAllowedRolesHandler != null) return GetAllowedRolesHandler(publicOnly);
            return Task.FromResult(Result<object>.Ok(Array.Empty<string>()));
        }

        public Task<Result<object>> AddAllowedRoleAsync(RoleCreateDto dto)
        {
            LastCreateDto = dto;
            if (AddAllowedRoleHandler != null) return AddAllowedRoleHandler(dto);
            return Task.FromResult(Result<object>.Ok(new { added = dto.Role, isPublic = dto.IsPubliclyRegisterable }));
        }

        public Task<Result<object>> RemoveRoleAsync(string role)
        {
            LastRole = role;
            if (RemoveRoleHandler != null) return RemoveRoleHandler(role);
            return Task.FromResult(Result<object>.Ok(new { removed = role }));
        }

        public Task<Result<object>> GetPublicRolesAsync()
        {
            if (GetPublicRolesHandler != null) return GetPublicRolesHandler();
            return Task.FromResult(Result<object>.Ok(Array.Empty<string>()));
        }

        public Task<Result<object>> SetPublicFlagAsync(string role, bool isPublic)
        {
            LastRole = role; LastIsAllowed = isPublic;
            if (SetPublicFlagHandler != null) return SetPublicFlagHandler(role, isPublic);
            return Task.FromResult(Result<object>.Ok(new { role, isPublic }));
        }

        public Task<Result<object>> RenameRoleAsync(RoleRenameDto dto)
        {
            LastRenameDto = dto;
            if (RenameRoleHandler != null) return RenameRoleHandler(dto);
            return Task.FromResult(Result<object>.Ok(new { dto.OldName, dto.NewName }));
        }

        public Task<Result<object>> GetFrontendMenuPathsByRoleAsync(string role)
        {
            LastRole = role;
            if (GetFrontendMenuPathsHandler != null) return GetFrontendMenuPathsHandler(role);
            return Task.FromResult(Result<object>.Ok(new[] { "/dashboard", "/settings" }));
        }

        public Task<Result<object>> GetFrontendMenuIdsByRoleAsync(string role)
        {
            LastRole = role;
            if (GetFrontendMenuIdsHandler != null) return GetFrontendMenuIdsHandler(role);
            return Task.FromResult(Result<object>.Ok(new[] { Guid.NewGuid(), Guid.NewGuid() }));
        }

        public Task<Result<object>> SetFrontendPermissionForRoleAsync(string role, Guid menuId, bool isAllowed)
        {
            LastRole = role; LastMenuId = menuId; LastIsAllowed = isAllowed;
            if (SetFrontendPermissionHandler != null) return SetFrontendPermissionHandler(role, menuId, isAllowed);
            return Task.FromResult(Result<object>.Ok(new { role, menuId, isAllowed }));
        }

        public Task<Result<object>> GetRoleApiPermissionsAsync(string? role, string? search)
        {
            LastApiPermissionQuery = (role, search);
            if (GetRoleApiPermissionsHandler != null) return GetRoleApiPermissionsHandler(role, search);
            return Task.FromResult(Result<object>.Ok(new { role, search, items = Array.Empty<object>() }));
        }
    }
}