using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using Swashbuckle.AspNetCore.Annotations;
using System.ComponentModel.DataAnnotations;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Property management controller for CRUD operations and property search
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("Property management endpoints for listing, searching, and managing properties")]
    public class PropertiesController : ControllerBase
    {
        private readonly GharKhojDbContext _context;
        private readonly ILogger<PropertiesController> _logger;
        private readonly IPropertyService _propertyService;
        private readonly IAuditService _auditService;
        private readonly IFileUploadService _fileUploadService;

        public PropertiesController(GharKhojDbContext context, ILogger<PropertiesController> logger, IPropertyService propertyService, IAuditService auditService, IFileUploadService fileUploadService)
        {
            _context = context;
            _logger = logger;
            _propertyService = propertyService;
            _auditService = auditService;
            _fileUploadService = fileUploadService;
        }

        /// <summary>
        /// Get all properties with pagination, search, and filtering options
        /// </summary>
        /// <param name="pageNumber">Page number for pagination (default: 1)</param>
        /// <param name="pageSize">Number of items per page (default: 10)</param>
        /// <param name="search">Search term for property title or description</param>
        /// <param name="city">Filter by city name</param>
        /// <param name="propertyType">Filter by property type (apartment, house, etc.)</param>
        /// <param name="status">Filter by property status (available, rented, sold)</param>
        /// <param name="minPrice">Minimum price filter</param>
        /// <param name="maxPrice">Maximum price filter</param>
        /// <param name="bedrooms">Filter by number of bedrooms</param>
        /// <param name="bathrooms">Filter by number of bathrooms</param>
        /// <returns>Paginated list of properties matching the criteria</returns>
        /// <response code="200">Properties retrieved successfully</response>
        /// <response code="400">Invalid query parameters</response>
        /// <response code="500">Internal server error</response>
        [HttpGet]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Get Properties with Filters",
            Description = "Retrieves a paginated list of properties with optional search and filtering capabilities"
        )]
        [SwaggerResponse(200, "Properties retrieved successfully", typeof(PropertyListDto))]
        [SwaggerResponse(400, "Invalid query parameters")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetProperties(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] string? city = null,
            [FromQuery] string? propertyType = null,
            [FromQuery] string? status = null,
            [FromQuery] decimal? minPrice = null,
            [FromQuery] decimal? maxPrice = null,
            [FromQuery] int? bedrooms = null,
            [FromQuery] int? bathrooms = null)
        {
            try
            {
                var query = _context.Properties
                    .Include(p => p.Owner)
                    .Include(p => p.Floors)
                        .ThenInclude(f => f.Units)
                    .AsQueryable();

                // Apply search filter
                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(p => p.Title.Contains(search) || 
                                           p.Description.Contains(search) ||
                                           p.Address.Contains(search) ||
                                           p.City.Contains(search));
                }

                // Apply city filter
                if (!string.IsNullOrEmpty(city))
                {
                    query = query.Where(p => p.City.ToLower() == city.ToLower());
                }

                // Apply property type filter
                if (!string.IsNullOrEmpty(propertyType))
                {
                    query = query.Where(p => p.PropertyType != null && p.PropertyType.ToLower() == propertyType.ToLower());
                }

                // Apply status filter
                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(p => p.Status != null && p.Status.ToLower() == status.ToLower());
                }

                // Apply price range filter
                if (minPrice.HasValue)
                {
                    query = query.Where(p => p.Price >= minPrice.Value);
                }
                if (maxPrice.HasValue)
                {
                    query = query.Where(p => p.Price <= maxPrice.Value);
                }

                // Apply bedroom filter
                if (bedrooms.HasValue)
                {
                    query = query.Where(p => p.Bedrooms == bedrooms.Value);
                }

                // Apply bathroom filter
                if (bathrooms.HasValue)
                {
                    query = query.Where(p => p.Bathrooms == bathrooms.Value);
                }

                var result = await _propertyService.GetPropertiesAsync(pageNumber, pageSize, search, city, propertyType, status, minPrice, maxPrice, bedrooms, bathrooms);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving properties");
                var result = Result<PropertyListDto>.Fail("An error occurred while retrieving properties", 500);
                return ApiResponse.CreateResult(this, result);
            }
        }

        /// <summary>
        /// Get a specific property by its unique identifier
        /// </summary>
        /// <param name="id">The unique identifier of the property</param>
        /// <returns>Property details including owner information and tenant data</returns>
        /// <response code="200">Property retrieved successfully</response>
        /// <response code="404">Property not found</response>
        /// <response code="500">Internal server error</response>
        [HttpGet("{id}")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Get Property by ID",
            Description = "Retrieves detailed information about a specific property including owner and tenant data"
        )]
        [SwaggerResponse(200, "Property retrieved successfully", typeof(PropertyDto))]
        [SwaggerResponse(404, "Property not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetProperty(Guid id)
        {
            var result = await _propertyService.GetPropertyAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Create a new property listing
        /// </summary>
        /// <param name="createPropertyDto">Property creation data</param>
        /// <returns>The newly created property</returns>
        /// <response code="201">Property created successfully</response>
        /// <response code="400">Invalid property data or owner not found</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - insufficient permissions</response>
        /// <response code="500">Internal server error</response>
        [HttpPost]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(
            Summary = "Create New Property",
            Description = "Creates a new property listing. Landlords can only create properties for themselves, while admins can specify any owner."
        )]
        [SwaggerResponse(201, "Property created successfully", typeof(PropertyDto))]
        [SwaggerResponse(400, "Invalid property data or owner not found")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - insufficient permissions")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> CreateProperty(CreatePropertyDto createPropertyDto)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _propertyService.CreatePropertyAsync(createPropertyDto, currentUserId, isAdmin);

            if (result.Success && result.Value != null)
            {
                await _auditService.LogPropertyActionAsync(
                    currentUserId,
                    result.Value.Id,
                    "Create",
                    $"Created property: {result.Value.Title} - Type: {result.Value.PropertyType}, Price: {result.Value.Price}, City: {result.Value.City}, Address: {result.Value.Address}",
                    HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown"
                );
            }

            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Update an existing property
        /// </summary>
        /// <param name="id">The unique identifier of the property to update</param>
        /// <param name="updatePropertyDto">Property update data</param>
        /// <returns>The updated property</returns>
        /// <response code="200">Property updated successfully</response>
        /// <response code="400">Invalid property data</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - can only update own properties</response>
        /// <response code="404">Property not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPut("{id}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(
            Summary = "Update Property",
            Description = "Updates an existing property. Users can only update their own properties unless they are admins."
        )]
        [SwaggerResponse(200, "Property updated successfully", typeof(PropertyDto))]
        [SwaggerResponse(400, "Invalid property data")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - can only update own properties")]
        [SwaggerResponse(404, "Property not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> UpdateProperty(Guid id, UpdatePropertyDto updatePropertyDto)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _propertyService.UpdatePropertyAsync(id, updatePropertyDto, currentUserId, isAdmin);
            if (result.Success && result.Value != null)
            {
                await _auditService.LogPropertyActionAsync(
                    currentUserId,
                    id,
                    "Update",
                    $"Updated property: {result.Value.Title}",
                    HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown"
                );
            }
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Delete a property listing
        /// </summary>
        /// <param name="id">The unique identifier of the property to delete</param>
        /// <returns>No content on successful deletion</returns>
        /// <response code="204">Property deleted successfully</response>
        /// <response code="400">Cannot delete property with active tenants</response>
        /// <response code="401">Unauthorized - authentication required</response>
        /// <response code="403">Forbidden - can only delete own properties</response>
        /// <response code="404">Property not found</response>
        /// <response code="500">Internal server error</response>
        [HttpDelete("{id}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(
            Summary = "Delete Property",
            Description = "Deletes a property listing. Properties with active tenants cannot be deleted. Users can only delete their own properties unless they are admins."
        )]
        [SwaggerResponse(204, "Property deleted successfully")]
        [SwaggerResponse(400, "Cannot delete property with active tenants")]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - can only delete own properties")]
        [SwaggerResponse(404, "Property not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> DeleteProperty(Guid id)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _propertyService.DeletePropertyAsync(id, currentUserId, isAdmin);
            if (result.Success)
            {
                await _auditService.LogPropertyActionAsync(
                    currentUserId,
                    id,
                    "Delete",
                    $"Deleted property: {id}",
                    HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown"
                );
            }
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get properties by owner
        /// </summary>
        [HttpGet("owner/{ownerId}")]
        [Authorize(Policy = "LandlordOrAdmin")]
        [SwaggerOperation(
            Summary = "Get Properties by Owner",
            Description = "Retrieves all properties owned by a specific user. Users can only access their own properties unless they are admins."
        )]
        [SwaggerResponse(200, "Properties retrieved successfully", typeof(List<PropertyDto>))]
        [SwaggerResponse(401, "Unauthorized - authentication required")]
        [SwaggerResponse(403, "Forbidden - can only access own properties")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetPropertiesByOwner(Guid ownerId)
        {
            var currentUserId = User.GetCurrentUserId();
            var isAdmin = User.IsInRole("Admin");
            var result = await _propertyService.GetPropertiesByOwnerAsync(ownerId, currentUserId, isAdmin);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Upload images for a property
        /// </summary>
        /// <param name="propertyId">Property ID to upload images for</param>
        /// <param name="files">Image files to upload</param>
        /// <returns>List of uploaded image URLs</returns>
        /// <response code="200">Images uploaded successfully</response>
        /// <response code="400">Invalid files or property not found</response>
        /// <response code="403">Forbidden - not property owner</response>
        [HttpPost("{propertyId}/images")]
        [SwaggerOperation(
            Summary = "Upload Property Images",
            Description = "Uploads one or more images for a specific property. Only property owners can upload images."
        )]
        [SwaggerResponse(200, "Images uploaded successfully", typeof(List<string>))]
        [SwaggerResponse(400, "Invalid files or property not found")]
        [SwaggerResponse(403, "Forbidden - not property owner")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadPropertyImages(Guid propertyId, IFormFileCollection files)
        {
            try
            {
                var property = await _context.Properties.FindAsync(propertyId);
                if (property == null)
                {
                    var notFound = Result<List<string>>.Fail("Property not found", 404);
                    return ApiResponse.CreateResult(this, notFound);
                }

            var currentUserId = User.GetCurrentUserId();
                if (property.OwnerId != currentUserId && !User.IsInRole("Admin"))
                {
                    var forbid = Result<List<string>>.Fail("You can only upload images for your own properties", 403);
                    return ApiResponse.CreateResult(this, forbid);
                }

                if (files == null || files.Count == 0)
                {
                    var bad = Result<List<string>>.Fail("No files provided", 400);
                    return ApiResponse.CreateResult(this, bad);
                }

                // Validate all files before uploading
                foreach (var file in files)
                {
                    if (!_fileUploadService.IsValidImageFile(file))
                    {
                        var badFile = Result<List<string>>.Fail($"Invalid image file: {file.FileName}", 400);
                        return ApiResponse.CreateResult(this, badFile);
                    }
                }

                var uploadedFiles = await _fileUploadService.UploadMultipleImagesAsync(files, "properties");
                
                // Update property with new image URLs
                var existingImages = property.Images?.ToList() ?? new List<string>();
                existingImages.AddRange(uploadedFiles);
                property.Images = existingImages.ToArray();
                property.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Log the action
                await _auditService.LogPropertyActionAsync(currentUserId, propertyId, "UploadPropertyImages", 
                    $"Uploaded {uploadedFiles.Count} images for property {propertyId}", HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown");

                var imageUrls = uploadedFiles.Select(f => _fileUploadService.GetImageUrl(f, "properties")).ToList();
                var ok = Result<List<string>>.Ok(imageUrls, 200);
                return ApiResponse.CreateResult(this, ok);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error uploading images for property {PropertyId}", propertyId);
                var err = Result<List<string>>.Fail("An error occurred while uploading images", 500);
                return ApiResponse.CreateResult(this, err);
            }
        }

        /// <summary>
        /// Delete a property image
        /// </summary>
        /// <param name="propertyId">Property ID</param>
        /// <param name="fileName">Image file name to delete</param>
        /// <returns>Success status</returns>
        /// <response code="200">Image deleted successfully</response>
        /// <response code="400">Property or image not found</response>
        /// <response code="403">Forbidden - not property owner</response>
        [HttpDelete("{propertyId}/images/{fileName}")]
        [SwaggerOperation(
            Summary = "Delete Property Image",
            Description = "Deletes a specific image from a property. Only property owners can delete images."
        )]
        [SwaggerResponse(200, "Image deleted successfully")]
        [SwaggerResponse(400, "Property or image not found")]
        [SwaggerResponse(403, "Forbidden - not property owner")]
        public async Task<IActionResult> DeletePropertyImage(Guid propertyId, string fileName)
        {
            try
            {
                var property = await _context.Properties.FindAsync(propertyId);
                if (property == null)
                {
                    var notFound = Result<object>.Fail("Property not found", 404);
                    return ApiResponse.CreateResult(this, notFound);
                }

            var currentUserId = User.GetCurrentUserId();
                if (property.OwnerId != currentUserId && !User.IsInRole("Admin"))
                {
                    var forbid = Result<object>.Fail("You can only delete images from your own properties", 403);
                    return ApiResponse.CreateResult(this, forbid);
                }

                if (property.Images == null || !property.Images.Contains(fileName))
                {
                    var bad = Result<object>.Fail("Image not found in property", 400);
                    return ApiResponse.CreateResult(this, bad);
                }

                // Delete file from storage
                var deleted = await _fileUploadService.DeleteImageAsync(fileName, "properties");
                if (!deleted)
                {
                    _logger.LogWarning("Failed to delete image file {FileName} from storage", fileName);
                }

                // Remove from property images array
                property.Images = property.Images.Where(img => img != fileName).ToArray();
                property.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Log the action
                await _auditService.LogPropertyActionAsync(currentUserId, propertyId, "DeletePropertyImage", 
                    $"Deleted image {fileName} from property {propertyId}", HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown");

                var ok = Result<object>.Ok(new { message = "Image deleted successfully" }, 200);
                return ApiResponse.CreateResult(this, ok);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting image {FileName} from property {PropertyId}", fileName, propertyId);
                var err = Result<object>.Fail("An error occurred while deleting the image", 500);
                return ApiResponse.CreateResult(this, err);
            }
        }

        
    }
}