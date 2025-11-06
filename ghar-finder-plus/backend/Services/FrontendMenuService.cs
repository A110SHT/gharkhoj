using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class FrontendMenuService : IFrontendMenuService
    {
        private readonly GharKhojDbContext _db;
        private readonly ILogger<FrontendMenuService> _logger;

        public FrontendMenuService(GharKhojDbContext db, ILogger<FrontendMenuService> logger)
        {
            _db = db;
            _logger = logger;
        }

        public async Task<Result<List<FrontendMenuListDto>>> GetMenusAsync()
        {
            var menus = await _db.FrontendMenus
                .AsNoTracking()
                .OrderBy(f => f.SortOrder)
                .Select(m => new FrontendMenuListDto
                {
                    Id = m.Id,
                    Key = m.Key,
                    DisplayName = m.DisplayName,
                    Path = m.Path,
                    IsActive = m.IsActive,
                    ParentId = m.ParentId,
                    Type = m.Type.ToString(),
                    SortOrder = m.SortOrder,
                    Icon = m.Icon
                })
                .ToListAsync();
            return Result<List<FrontendMenuListDto>>.Ok(menus);
        }

        public async Task<Result<FrontendMenuListDto>> CreateMenuAsync(CreateFrontendMenuDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Key))
                return Result<FrontendMenuListDto>.Fail("Key is required", 400);

            var exists = await _db.FrontendMenus.AnyAsync(f => f.Key == dto.Key);
            if (exists)
                return Result<FrontendMenuListDto>.Fail("Key already exists", 409);

            if (!Enum.TryParse<FrontendItemType>(dto.Type, true, out var type))
                type = FrontendItemType.Menu;

            var entity = new FrontendMenu
            {
                Id = Guid.NewGuid(),
                Key = dto.Key.Trim(),
                DisplayName = dto.DisplayName?.Trim(),
                Path = dto.Path?.Trim(),
                Type = type,
                ParentId = dto.ParentId,
                SortOrder = dto.SortOrder,
                IsActive = dto.IsActive,
                Icon = string.IsNullOrWhiteSpace(dto.Icon) ? null : dto.Icon.Trim(),
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _db.FrontendMenus.Add(entity);
            await _db.SaveChangesAsync();

            var dtoOut = new FrontendMenuListDto
            {
                Id = entity.Id,
                Key = entity.Key,
                DisplayName = entity.DisplayName,
                Path = entity.Path,
                IsActive = entity.IsActive,
                ParentId = entity.ParentId,
                Type = entity.Type.ToString(),
                SortOrder = entity.SortOrder,
                Icon = entity.Icon
            };
            return Result<FrontendMenuListDto>.Ok(dtoOut, 201);
        }

        public async Task<Result<FrontendMenuListDto>> UpdateMenuAsync(Guid id, UpdateFrontendMenuDto dto)
        {
            var entity = await _db.FrontendMenus.FirstOrDefaultAsync(f => f.Id == id);
            if (entity == null)
                return Result<FrontendMenuListDto>.Fail("Menu not found", 404);

            if (!string.IsNullOrWhiteSpace(dto.Key) && !string.Equals(entity.Key, dto.Key, StringComparison.OrdinalIgnoreCase))
            {
                var exists = await _db.FrontendMenus.AnyAsync(f => f.Key == dto.Key);
                if (exists)
                    return Result<FrontendMenuListDto>.Fail("Key already exists", 409);
                entity.Key = dto.Key.Trim();
            }

            if (dto.DisplayName != null) entity.DisplayName = string.IsNullOrWhiteSpace(dto.DisplayName) ? null : dto.DisplayName.Trim();
            if (dto.Path != null) entity.Path = string.IsNullOrWhiteSpace(dto.Path) ? null : dto.Path.Trim();
            if (dto.Type != null) entity.Type = Enum.TryParse<FrontendItemType>(dto.Type, true, out var type) ? type : entity.Type;
            if (dto.ParentId.HasValue) entity.ParentId = dto.ParentId;
            if (dto.SortOrder.HasValue) entity.SortOrder = dto.SortOrder.Value;
            if (dto.IsActive.HasValue) entity.IsActive = dto.IsActive.Value;
            if (dto.Icon != null) entity.Icon = string.IsNullOrWhiteSpace(dto.Icon) ? null : dto.Icon.Trim();
            entity.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();

            var dtoOut = new FrontendMenuListDto
            {
                Id = entity.Id,
                Key = entity.Key,
                DisplayName = entity.DisplayName,
                Path = entity.Path,
                IsActive = entity.IsActive,
                ParentId = entity.ParentId,
                Type = entity.Type.ToString(),
                SortOrder = entity.SortOrder,
                Icon = entity.Icon
            };
            return Result<FrontendMenuListDto>.Ok(dtoOut);
        }

        public async Task<Result<string>> DeleteMenuAsync(Guid id)
        {
            var entity = await _db.FrontendMenus.FirstOrDefaultAsync(f => f.Id == id);
            if (entity == null)
                return Result<string>.Fail("Menu not found", 404);

            entity.IsDeleted = true;
            entity.IsActive = false;
            entity.DeletedOn = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Result<string>.Ok("Deleted");
        }

        public async Task<Result<List<FrontendToEndpointMapping>>> GetMappingsAsync(Guid frontendMenuId)
        {
            var mappings = await _db.FrontendToEndpointMappings
                .Where(m => m.FrontendMenuId == frontendMenuId)
                .ToListAsync();
            return Result<List<FrontendToEndpointMapping>>.Ok(mappings);
        }

        public async Task<Result<FrontendToEndpointMapping>> AddMappingAsync(MappingUpsertDto dto)
        {
            var exists = await _db.FrontendToEndpointMappings.AnyAsync(m => m.FrontendMenuId == dto.FrontendMenuId && m.ApiEndpointId == dto.ApiEndpointId);
            if (exists)
                return Result<FrontendToEndpointMapping>.Fail("Mapping already exists", 409);

            var entity = new FrontendToEndpointMapping
            {
                Id = Guid.NewGuid(),
                FrontendMenuId = dto.FrontendMenuId,
                ApiEndpointId = dto.ApiEndpointId,
                Requirement = string.IsNullOrWhiteSpace(dto.Requirement) ? null : dto.Requirement.Trim(),
                CreatedAt = DateTime.UtcNow
            };
            _db.FrontendToEndpointMappings.Add(entity);
            await _db.SaveChangesAsync();
            return Result<FrontendToEndpointMapping>.Ok(entity, 201);
        }

        public async Task<Result<string>> RemoveMappingAsync(Guid id)
        {
            var entity = await _db.FrontendToEndpointMappings.FirstOrDefaultAsync(m => m.Id == id);
            if (entity == null)
                return Result<string>.Fail("Mapping not found", 404);
            entity.IsDeleted = true;
            entity.IsActive = false;
            entity.DeletedOn = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Result<string>.Ok("Deleted");
        }
    }
}