using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class SavedPropertyService : ISavedPropertyService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<SavedPropertyService> _logger;
        private readonly IFileUploadService _fileUploadService;

        public SavedPropertyService(
            GharKhojDbContext context,
            IMapper mapper,
            ILogger<SavedPropertyService> logger,
            IFileUploadService fileUploadService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _fileUploadService = fileUploadService;
        }

        public async Task<Result<SavedPropertyListDto>> GetSavedAsync(Guid userId, int pageNumber = 1, int pageSize = 10)
        {
            try
            {
                if (pageNumber < 1) pageNumber = 1;
                if (pageSize < 1) pageSize = 10;

                var query = _context.SavedProperties
                    .Include(sp => sp.Property)
                        .ThenInclude(p => p.Owner)
                    .Include(sp => sp.Property)
                        .ThenInclude(p => p.Floors)
                            .ThenInclude(f => f.Units)
                    .Where(sp => sp.UserId == userId)
                    .OrderByDescending(sp => sp.CreatedAt);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var items = await query
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = new List<SavedPropertyDto>();
                foreach (var sp in items)
                {
                    var dto = _mapper.Map<SavedPropertyDto>(sp);
                    // Normalize images and deserialize services for nested property DTO
                    if (dto.Property != null)
                    {
                        dto.Property.DisplayImage = !string.IsNullOrWhiteSpace(sp.Property.DisplayImage)
                            ? _fileUploadService.GetImageUrl(sp.Property.DisplayImage, "properties")
                            : null;
                        dto.Property.Images = sp.Property.Images != null
                            ? sp.Property.Images.Select(f => _fileUploadService.GetImageUrl(f, "properties")).ToArray()
                            : Array.Empty<string>();

                        if (dto.Property.Floors != null)
                        {
                            foreach (var floor in dto.Property.Floors)
                            {
                                if (floor.Units != null)
                                {
                                    foreach (var unit in floor.Units)
                                    {
                                        unit.Images = unit.Images != null
                                            ? unit.Images.Select(img => _fileUploadService.GetImageUrl(img, "properties")).ToArray()
                                            : Array.Empty<string>();
                                    }
                                }
                            }
                        }

                        // Deserialize services JSON
                        if (!string.IsNullOrWhiteSpace(sp.Property.ServicesJson))
                        {
                            try
                            {
                                var services = System.Text.Json.JsonSerializer.Deserialize<List<ServiceItemDto>>(sp.Property.ServicesJson);
                                dto.Property.Services = services ?? new List<ServiceItemDto>();
                            }
                            catch
                            {
                                dto.Property.Services = new List<ServiceItemDto>();
                            }
                        }
                        else
                        {
                            dto.Property.Services = new List<ServiceItemDto>();
                        }
                    }
                    dtos.Add(dto);
                }

                var result = new SavedPropertyListDto
                {
                    Data = dtos,
                    TotalCount = totalCount,
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<SavedPropertyListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving saved properties for user {UserId}", userId);
                return Result<SavedPropertyListDto>.Fail("An error occurred while retrieving saved properties", 500);
            }
        }

        public async Task<Result<SavedPropertyDto>> SaveAsync(Guid userId, Guid propertyId)
        {
            try
            {
                var property = await _context.Properties
                    .Include(p => p.Owner)
                    .Include(p => p.Floors)
                        .ThenInclude(f => f.Units)
                    .FirstOrDefaultAsync(p => p.Id == propertyId);

                if (property == null)
                {
                    return Result<SavedPropertyDto>.Fail("Property not found", 404);
                }

                var exists = await _context.SavedProperties
                    .AnyAsync(sp => sp.UserId == userId && sp.PropertyId == propertyId);
                if (exists)
                {
                    return Result<SavedPropertyDto>.Fail("Property already saved", 400);
                }

                var saved = new SavedProperty
                {
                    Id = Guid.NewGuid(),
                    UserId = userId,
                    PropertyId = propertyId,
                    CreatedAt = DateTime.UtcNow,
                    Property = property
                };

                _context.SavedProperties.Add(saved);
                await _context.SaveChangesAsync();

                var dto = _mapper.Map<SavedPropertyDto>(saved);
                if (dto.Property != null)
                {
                    dto.Property.DisplayImage = !string.IsNullOrWhiteSpace(property.DisplayImage)
                        ? _fileUploadService.GetImageUrl(property.DisplayImage, "properties")
                        : null;
                    dto.Property.Images = property.Images != null
                        ? property.Images.Select(f => _fileUploadService.GetImageUrl(f, "properties")).ToArray()
                        : Array.Empty<string>();

                    if (dto.Property.Floors != null)
                    {
                        foreach (var floor in dto.Property.Floors)
                        {
                            if (floor.Units != null)
                            {
                                foreach (var unit in floor.Units)
                                {
                                    unit.Images = unit.Images != null
                                        ? unit.Images.Select(img => _fileUploadService.GetImageUrl(img, "properties")).ToArray()
                                        : Array.Empty<string>();
                                }
                            }
                        }
                    }

                    if (!string.IsNullOrWhiteSpace(property.ServicesJson))
                    {
                        try
                        {
                            var services = System.Text.Json.JsonSerializer.Deserialize<List<ServiceItemDto>>(property.ServicesJson);
                            dto.Property.Services = services ?? new List<ServiceItemDto>();
                        }
                        catch
                        {
                            dto.Property.Services = new List<ServiceItemDto>();
                        }
                    }
                    else
                    {
                        dto.Property.Services = new List<ServiceItemDto>();
                    }
                }

                return Result<SavedPropertyDto>.Ok(dto, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error saving property {PropertyId} for user {UserId}", propertyId, userId);
                return Result<SavedPropertyDto>.Fail("An error occurred while saving the property", 500);
            }
        }

        public async Task<Result<string>> UnsaveAsync(Guid userId, Guid propertyId)
        {
            try
            {
                var saved = await _context.SavedProperties
                    .FirstOrDefaultAsync(sp => sp.UserId == userId && sp.PropertyId == propertyId);

                if (saved == null)
                {
                    return Result<string>.Fail("Saved property not found", 404);
                }

                saved.IsDeleted = true;
                saved.IsActive = false;
                saved.DeletedOn = DateTime.UtcNow;
                saved.DeletedBy = userId;
                await _context.SaveChangesAsync();

                return Result<string>.Ok("Property unsaved successfully", 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error unsaving property {PropertyId} for user {UserId}", propertyId, userId);
                return Result<string>.Fail("An error occurred while unsaving the property", 500);
            }
        }
    }
}