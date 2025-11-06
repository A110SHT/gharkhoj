using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http;
using System.Text.Json;

namespace GharKhoj.Api.Services
{
    public class PropertyService : IPropertyService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<PropertyService> _logger;
        private readonly IFileUploadService _fileUploadService;

        public PropertyService(
            GharKhojDbContext context,
            IMapper mapper,
            ILogger<PropertyService> logger,
            IFileUploadService fileUploadService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _fileUploadService = fileUploadService;
        }

        public async Task<Result<PropertyListDto>> GetPropertiesAsync(
            int pageNumber = 1,
            int pageSize = 10,
            string? search = null,
            string? city = null,
            string? propertyType = null,
            string? status = null,
            decimal? minPrice = null,
            decimal? maxPrice = null,
            int? bedrooms = null,
            int? bathrooms = null)
        {
            try
            {
                var query = _context.Properties
                    .Include(p => p.Owner)
                    .Include(p => p.Floors)
                        .ThenInclude(f => f.Units)
                    .AsQueryable();

                if (!string.IsNullOrEmpty(search))
                {
                    var term = search.ToLower();
                    query = query.Where(p =>
                        (p.Title != null && p.Title.ToLower().Contains(term)) ||
                        (p.Description != null && p.Description.ToLower().Contains(term)) ||
                        (p.Address != null && p.Address.ToLower().Contains(term)) ||
                        (p.City != null && p.City.ToLower().Contains(term)) ||
                        (p.State != null && p.State.ToLower().Contains(term)) ||
                        (p.Country != null && p.Country.ToLower().Contains(term)) ||
                        (p.ZipCode != null && p.ZipCode.ToLower().Contains(term))
                    );
                }

                if (!string.IsNullOrEmpty(city))
                {
                    query = query.Where(p => p.City.ToLower() == city.ToLower());
                }

                if (!string.IsNullOrEmpty(propertyType))
                {
                    query = query.Where(p => p.PropertyType != null && p.PropertyType.ToLower() == propertyType.ToLower());
                }

                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(p => p.Status != null && p.Status.ToLower() == status.ToLower());
                }

                if (minPrice.HasValue)
                {
                    query = query.Where(p => p.Price >= minPrice.Value);
                }
                if (maxPrice.HasValue)
                {
                    query = query.Where(p => p.Price <= maxPrice.Value);
                }

                if (bedrooms.HasValue)
                {
                    query = query.Where(p => p.Bedrooms == bedrooms.Value);
                }

                if (bathrooms.HasValue)
                {
                    query = query.Where(p => p.Bathrooms == bathrooms.Value);
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var properties = await query
                    .OrderByDescending(p => p.CreatedAt)
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var propertyDtos = properties.Select(MapPropertyToDto).ToList();

                var dto = new PropertyListDto
                {
                    Properties = propertyDtos,
                    Data = propertyDtos,
                    TotalCount = totalCount,
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<PropertyListDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving properties");
                return Result<PropertyListDto>.Fail("An error occurred while retrieving properties", 500);
            }
        }

        public async Task<Result<PropertyDto>> GetPropertyAsync(Guid id)
        {
            try
            {
                var property = await _context.Properties
                    .Include(p => p.Owner)
                    .Include(p => p.Tenants)
                    .Include(p => p.Floors)
                        .ThenInclude(f => f.Units)
                    .FirstOrDefaultAsync(p => p.Id == id);

                if (property == null)
                {
                    return Result<PropertyDto>.Fail("Property not found", 404);
                }

                var dto = MapPropertyToDto(property);
                return Result<PropertyDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving property with ID {PropertyId}", id);
                return Result<PropertyDto>.Fail("An error occurred while retrieving the property", 500);
            }
        }

        // Count-only query optimized to avoid heavy includes
        public async Task<Result<int>> GetPropertyCountAsync(
            string? search = null,
            string? city = null,
            string? propertyType = null,
            string? status = null,
            decimal? minPrice = null,
            decimal? maxPrice = null,
            int? bedrooms = null,
            int? bathrooms = null)
        {
            try
            {
                var query = _context.Properties.AsQueryable();

                if (!string.IsNullOrEmpty(search))
                {
                    var term = search.ToLower();
                    query = query.Where(p =>
                        (p.Title != null && p.Title.ToLower().Contains(term)) ||
                        (p.Description != null && p.Description.ToLower().Contains(term)) ||
                        (p.Address != null && p.Address.ToLower().Contains(term)) ||
                        (p.City != null && p.City.ToLower().Contains(term)) ||
                        (p.State != null && p.State.ToLower().Contains(term)) ||
                        (p.Country != null && p.Country.ToLower().Contains(term)) ||
                        (p.ZipCode != null && p.ZipCode.ToLower().Contains(term))
                    );
                }

                if (!string.IsNullOrEmpty(city))
                {
                    query = query.Where(p => p.City != null && p.City.ToLower() == city.ToLower());
                }

                if (!string.IsNullOrEmpty(propertyType))
                {
                    query = query.Where(p => p.PropertyType != null && p.PropertyType.ToLower() == propertyType.ToLower());
                }

                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(p => p.Status != null && p.Status.ToLower() == status.ToLower());
                }

                if (minPrice.HasValue)
                {
                    query = query.Where(p => p.Price >= minPrice.Value);
                }
                if (maxPrice.HasValue)
                {
                    query = query.Where(p => p.Price <= maxPrice.Value);
                }

                if (bedrooms.HasValue)
                {
                    query = query.Where(p => p.Bedrooms == bedrooms.Value);
                }

                if (bathrooms.HasValue)
                {
                    query = query.Where(p => p.Bathrooms == bathrooms.Value);
                }

                var total = await query.CountAsync();
                return Result<int>.Ok(total);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error counting properties");
                return Result<int>.Fail("An error occurred while counting properties", 500);
            }
        }

        public async Task<Result<Dictionary<string, int>>> GetBulkPropertyCountsAsync(List<BulkPropertyCountItemDto> items)
        {
            try
            {
                if (items == null || items.Count == 0)
                {
                    return Result<Dictionary<string, int>>.Ok(new Dictionary<string, int>());
                }

                var tasks = items.Select(async item =>
                {
                    var countRes = await GetPropertyCountAsync(
                        item.Search,
                        item.City,
                        item.PropertyType,
                        item.Status,
                        item.MinPrice,
                        item.MaxPrice,
                        item.Bedrooms,
                        item.Bathrooms
                    );
                    return new { item.Key, Count = countRes.Success ? countRes.Value : 0 };
                }).ToArray();

                var results = await Task.WhenAll(tasks);
                var dict = results
                    .Where(r => !string.IsNullOrWhiteSpace(r.Key))
                    .GroupBy(r => r.Key)
                    .ToDictionary(g => g.Key, g => g.Sum(x => x.Count));

                return Result<Dictionary<string, int>>.Ok(dict);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error bulk counting properties");
                return Result<Dictionary<string, int>>.Fail("An error occurred while bulk counting properties", 500);
            }
        }
        public async Task<Result<PropertyDto>> CreatePropertyAsync(CreatePropertyDto createPropertyDto, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var ownerId = (isAdmin && createPropertyDto.OwnerId.HasValue)
                    ? createPropertyDto.OwnerId.Value
                    : currentUserId;

                var owner = await _context.Users.FindAsync(ownerId);
                if (owner == null)
                {
                    return Result<PropertyDto>.Fail("Invalid owner specified", 400);
                }

                var property = new Property
                {
                    Id = Guid.NewGuid(),
                    Title = createPropertyDto.Title,
                    Description = createPropertyDto.Description,
                    Price = createPropertyDto.Price,
                    Address = createPropertyDto.Address,
                    City = createPropertyDto.City,
                    State = createPropertyDto.State,
                    ZipCode = createPropertyDto.ZipCode,
                    Country = createPropertyDto.Country,
                    Bedrooms = createPropertyDto.Bedrooms,
                    Bathrooms = createPropertyDto.Bathrooms,
                    SquareFeet = createPropertyDto.SquareFeet,
                    PropertyType = createPropertyDto.PropertyType,
                    Status = "available",
                    DisplayImage = createPropertyDto.DisplayImage,
                    Images = createPropertyDto.Images ?? Array.Empty<string>(),
                    Amenities = createPropertyDto.Amenities,
                    Latitude = createPropertyDto.Latitude,
                    Longitude = createPropertyDto.Longitude,
                    WaterPricePerUnit = createPropertyDto.WaterPricePerUnit,
                    ElectricityPricePerUnit = createPropertyDto.ElectricityPricePerUnit,
                    ServicesJson = createPropertyDto.Services != null ? JsonSerializer.Serialize(createPropertyDto.Services) : null,
                    OwnerId = ownerId,
                    RentalScope = createPropertyDto.RentalScope,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                _context.Properties.Add(property);

                if (createPropertyDto.RentalScope == "units" && createPropertyDto.Floors != null && createPropertyDto.Floors.Count > 0)
                {
                    foreach (var floorDto in createPropertyDto.Floors)
                    {
                        var floor = new Floor
                        {
                            Id = Guid.NewGuid(),
                            PropertyId = property.Id,
                            FloorNumber = floorDto.FloorNumber
                        };
                        _context.Floors.Add(floor);

                        if (floorDto.Units != null && floorDto.Units.Count > 0)
                        {
                            foreach (var unitDto in floorDto.Units)
                            {
                                var unit = new Unit
                                {
                                    Id = Guid.NewGuid(),
                                    FloorId = floor.Id,
                                    UnitLabel = unitDto.UnitLabel,
                                    Bedrooms = unitDto.Bedrooms,
                                    Bathrooms = unitDto.Bathrooms,
                                    AreaSqft = unitDto.AreaSqft,
                                    Rent = unitDto.Rent,
                                    SecurityDeposit = unitDto.SecurityDeposit,
                                    Images = unitDto.Images
                                };
                                _context.Units.Add(unit);
                            }
                        }
                    }
                }

                await _context.SaveChangesAsync();

                await _context.Entry(property).Reference(p => p.Owner).LoadAsync();
                await _context.Entry(property).Collection(p => p.Floors).LoadAsync();
                foreach (var floor in property.Floors)
                {
                    await _context.Entry(floor).Collection(f => f.Units).LoadAsync();
                }

                var dto = MapPropertyToDto(property);
                return Result<PropertyDto>.Ok(dto, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating property");
                return Result<PropertyDto>.Fail("An error occurred while creating the property", 500);
            }
        }

        public async Task<Result<PropertyDto>> UpdatePropertyAsync(Guid id, UpdatePropertyDto updatePropertyDto, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var property = await _context.Properties
                    .Include(p => p.Owner)
                    .Include(p => p.Floors)
                        .ThenInclude(f => f.Units)
                    .FirstOrDefaultAsync(p => p.Id == id);

                if (property == null)
                {
                    return Result<PropertyDto>.Fail("Property not found", 404);
                }

                if (!isAdmin && property.OwnerId != currentUserId)
                {
                    return Result<PropertyDto>.Fail("You can only update your own properties", 403);
                }

                if (updatePropertyDto.Title != null) property.Title = updatePropertyDto.Title;
                if (updatePropertyDto.Description != null) property.Description = updatePropertyDto.Description;
                if (updatePropertyDto.Price.HasValue) property.Price = updatePropertyDto.Price.Value;
                if (updatePropertyDto.Address != null) property.Address = updatePropertyDto.Address;
                if (updatePropertyDto.City != null) property.City = updatePropertyDto.City;
                if (updatePropertyDto.State != null) property.State = updatePropertyDto.State;
                if (updatePropertyDto.ZipCode != null) property.ZipCode = updatePropertyDto.ZipCode;
                if (updatePropertyDto.Country != null) property.Country = updatePropertyDto.Country;
                if (updatePropertyDto.Bedrooms.HasValue) property.Bedrooms = updatePropertyDto.Bedrooms.Value;
                if (updatePropertyDto.Bathrooms.HasValue) property.Bathrooms = updatePropertyDto.Bathrooms.Value;
                if (updatePropertyDto.SquareFeet.HasValue) property.SquareFeet = updatePropertyDto.SquareFeet.Value;
                if (updatePropertyDto.PropertyType != null) property.PropertyType = updatePropertyDto.PropertyType;
                if (updatePropertyDto.Status != null) property.Status = updatePropertyDto.Status;
                if (updatePropertyDto.DisplayImage != null) property.DisplayImage = updatePropertyDto.DisplayImage;
                if (updatePropertyDto.Images != null) property.Images = updatePropertyDto.Images;
                if (updatePropertyDto.Amenities != null) property.Amenities = updatePropertyDto.Amenities;
                if (!string.IsNullOrEmpty(updatePropertyDto.RentalScope)) property.RentalScope = updatePropertyDto.RentalScope;
                if (updatePropertyDto.Latitude.HasValue) property.Latitude = updatePropertyDto.Latitude.Value;
                if (updatePropertyDto.Longitude.HasValue) property.Longitude = updatePropertyDto.Longitude.Value;
                if (updatePropertyDto.WaterPricePerUnit.HasValue) property.WaterPricePerUnit = updatePropertyDto.WaterPricePerUnit.Value;
                if (updatePropertyDto.ElectricityPricePerUnit.HasValue) property.ElectricityPricePerUnit = updatePropertyDto.ElectricityPricePerUnit.Value;
                if (updatePropertyDto.Services != null) property.ServicesJson = JsonSerializer.Serialize(updatePropertyDto.Services);

                if (updatePropertyDto.RentalScope == "full_house")
                {
                    var existingFloors = await _context.Floors
                        .Where(f => f.PropertyId == property.Id)
                        .Include(f => f.Units)
                        .ToListAsync();

                    if (existingFloors.Count > 0)
                    {
                        var existingUnits = existingFloors.SelectMany(f => f.Units).ToList();
                        if (existingUnits.Count > 0)
                        {
                            _context.Units.RemoveRange(existingUnits);
                        }
                        _context.Floors.RemoveRange(existingFloors);
                    }
                }
                else if (updatePropertyDto.Floors != null)
                {
                    var existingFloors = await _context.Floors
                        .Where(f => f.PropertyId == property.Id)
                        .Include(f => f.Units)
                        .ToListAsync();

                    if (existingFloors.Count > 0)
                    {
                        var existingUnits = existingFloors.SelectMany(f => f.Units).ToList();
                        if (existingUnits.Count > 0)
                        {
                            _context.Units.RemoveRange(existingUnits);
                        }
                        _context.Floors.RemoveRange(existingFloors);
                    }

                    foreach (var floorDto in updatePropertyDto.Floors)
                    {
                        var newFloor = new Floor
                        {
                            Id = Guid.NewGuid(),
                            PropertyId = property.Id,
                            FloorNumber = floorDto.FloorNumber
                        };
                        _context.Floors.Add(newFloor);

                        if (floorDto.Units != null && floorDto.Units.Count > 0)
                        {
                            foreach (var unitDto in floorDto.Units)
                            {
                                var newUnit = new Unit
                                {
                                    Id = Guid.NewGuid(),
                                    FloorId = newFloor.Id,
                                    UnitLabel = unitDto.UnitLabel,
                                    Bedrooms = unitDto.Bedrooms,
                                    Bathrooms = unitDto.Bathrooms,
                                    AreaSqft = unitDto.AreaSqft,
                                    Rent = unitDto.Rent,
                                    SecurityDeposit = unitDto.SecurityDeposit,
                                    Images = unitDto.Images
                                };
                                _context.Units.Add(newUnit);
                            }
                        }
                    }
                }

                property.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                await _context.Entry(property).Reference(p => p.Owner).LoadAsync();
                await _context.Entry(property).Collection(p => p.Floors).LoadAsync();
                foreach (var floor in property.Floors)
                {
                    await _context.Entry(floor).Collection(f => f.Units).LoadAsync();
                }

                var dto = MapPropertyToDto(property);
                return Result<PropertyDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating property with ID {PropertyId}", id);
                return Result<PropertyDto>.Fail("An error occurred while updating the property", 500);
            }
        }

        public async Task<Result<string>> DeletePropertyAsync(Guid id, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var property = await _context.Properties
                    .Include(p => p.Tenants)
                    .FirstOrDefaultAsync(p => p.Id == id);

                if (property == null)
                {
                    return Result<string>.Fail("Property not found", 404);
                }

                if (!isAdmin && property.OwnerId != currentUserId)
                {
                    return Result<string>.Fail("You can only delete your own properties", 403);
                }

                var hasActiveTenants = property.Tenants.Any(t => t.Status == "active");
                if (hasActiveTenants)
                {
                    return Result<string>.Fail("Cannot delete property with active tenants", 400);
                }

                property.IsDeleted = true;
                property.IsActive = false;
                property.DeletedOn = DateTime.UtcNow;
                property.DeletedBy = currentUserId;
                await _context.SaveChangesAsync();

                return Result<string>.Ok("Property deleted successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting property with ID {PropertyId}", id);
                return Result<string>.Fail("An error occurred while deleting the property", 500);
            }
        }

        public async Task<Result<List<PropertyDto>>> GetPropertiesByOwnerAsync(Guid ownerId, Guid currentUserId, bool isAdmin)
        {
            try
            {
                if (!isAdmin && currentUserId != ownerId)
                {
                    return Result<List<PropertyDto>>.Fail("You can only access your own properties", 403);
                }

                var properties = await _context.Properties
                    .Include(p => p.Owner)
                    .Include(p => p.Floors)
                        .ThenInclude(f => f.Units)
                    .Where(p => p.OwnerId == ownerId)
                    .OrderByDescending(p => p.CreatedAt)
                    .ToListAsync();

                var dtos = properties.Select(MapPropertyToDto).ToList();
                return Result<List<PropertyDto>>.Ok(dtos);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving properties for owner {OwnerId}", ownerId);
                return Result<List<PropertyDto>>.Fail("An error occurred while retrieving properties by owner", 500);
            }
        }

        public async Task<Result<List<string>>> UploadPropertyImagesAsync(Guid propertyId, IFormFileCollection files, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var property = await _context.Properties.FirstOrDefaultAsync(p => p.Id == propertyId);
                if (property == null)
                {
                    return Result<List<string>>.Fail("Property not found", 404);
                }

                if (!isAdmin && property.OwnerId != currentUserId)
                {
                    return Result<List<string>>.Fail("You can only upload images for your own properties", 403);
                }

                if (files == null || files.Count == 0)
                {
                    return Result<List<string>>.Fail("No files provided", 400);
                }

                foreach (var file in files)
                {
                    if (!_fileUploadService.IsValidImageFile(file))
                    {
                        return Result<List<string>>.Fail("Invalid image file provided", 400);
                    }
                }

                List<string> uploadedFileNames;
                if (files.Count == 1)
                {
                    var single = files[0];
                    var fileName = await _fileUploadService.UploadImageAsync(single, "properties");
                    uploadedFileNames = new List<string> { fileName };
                }
                else
                {
                    uploadedFileNames = await _fileUploadService.UploadMultipleImagesAsync(files, "properties");
                }

                var currentImages = property.Images?.ToList() ?? new List<string>();
                foreach (var f in uploadedFileNames)
                {
                    if (!currentImages.Contains(f))
                    {
                        currentImages.Add(f);
                    }
                }
                property.Images = currentImages.ToArray();
                property.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                var imageUrls = uploadedFileNames.Select(f => _fileUploadService.GetImageUrl(f, "properties")).ToList();
                return Result<List<string>>.Ok(imageUrls, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error uploading images for property {PropertyId}", propertyId);
                return Result<List<string>>.Fail("An error occurred while uploading images", 500);
            }
        }

        public async Task<Result<object>> DeletePropertyImageAsync(Guid propertyId, string fileName, Guid currentUserId, bool isAdmin)
        {
            try
            {
                var property = await _context.Properties.FirstOrDefaultAsync(p => p.Id == propertyId);
                if (property == null)
                {
                    return Result<object>.Fail("Property not found", 404);
                }

                if (!isAdmin && property.OwnerId != currentUserId)
                {
                    return Result<object>.Fail("You can only delete images from your own properties", 403);
                }

                if (property.Images == null || !property.Images.Contains(fileName))
                {
                    return Result<object>.Fail("Image not found in property", 400);
                }

                var deleted = await _fileUploadService.DeleteImageAsync(fileName, "properties");
                if (!deleted)
                {
                    _logger.LogWarning("Failed to delete image file {FileName} from storage", fileName);
                }

                property.Images = property.Images.Where(img => img != fileName).ToArray();
                if (!string.IsNullOrWhiteSpace(property.DisplayImage) && property.DisplayImage == fileName)
                {
                    property.DisplayImage = null;
                }
                property.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return Result<object>.Ok(new { message = "Image deleted successfully" }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting image {FileName} from property {PropertyId}", fileName, propertyId);
                return Result<object>.Fail("An error occurred while deleting the image", 500);
            }
        }

        private PropertyDto MapPropertyToDto(Property property)
        {
            var dto = _mapper.Map<PropertyDto>(property);

            dto.DisplayImage = !string.IsNullOrWhiteSpace(property.DisplayImage)
                ? _fileUploadService.GetImageUrl(property.DisplayImage, "properties")
                : null;

            dto.Images = property.Images != null
                ? property.Images.Select(f => _fileUploadService.GetImageUrl(f, "properties")).ToArray()
                : Array.Empty<string>();

            if (dto.Floors != null)
            {
                foreach (var floorDto in dto.Floors)
                {
                    if (floorDto.Units != null)
                    {
                        foreach (var unitDto in floorDto.Units)
                        {
                            unitDto.Images = unitDto.Images != null
                                ? unitDto.Images.Select(img => _fileUploadService.GetImageUrl(img, "properties")).ToArray()
                                : Array.Empty<string>();
                        }
                    }
                }
            }

            // Deserialize services from JSON
            if (!string.IsNullOrWhiteSpace(property.ServicesJson))
            {
                try
                {
                    var services = JsonSerializer.Deserialize<List<ServiceItemDto>>(property.ServicesJson);
                    dto.Services = services ?? new List<ServiceItemDto>();
                }
                catch
                {
                    dto.Services = new List<ServiceItemDto>();
                }
            }
            else
            {
                dto.Services = new List<ServiceItemDto>();
            }

            return dto;
        }
    }
}