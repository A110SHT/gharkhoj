namespace GharKhoj.Api.DTOs
{
    public class PropertyDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public string Address { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string State { get; set; } = string.Empty;
        public string ZipCode { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public int Bedrooms { get; set; }
        public int Bathrooms { get; set; }
        public int SquareFeet { get; set; }
        public string? PropertyType { get; set; }
        public string? Status { get; set; }
        public string RentalScope { get; set; } = "full_house";
        public string? DisplayImage { get; set; }
        public string[]? Images { get; set; }
        public string[]? Amenities { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public decimal? WaterPricePerUnit { get; set; }
        public decimal? ElectricityPricePerUnit { get; set; }
        public List<ServiceItemDto>? Services { get; set; }
        public Guid OwnerId { get; set; }
        public string? OwnerName { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public List<FloorDto>? Floors { get; set; }
    }

    public class CreatePropertyDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public string Address { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string State { get; set; } = string.Empty;
        public string ZipCode { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public int Bedrooms { get; set; }
        public int Bathrooms { get; set; }
        public int SquareFeet { get; set; }
        public string? PropertyType { get; set; }
        public string? DisplayImage { get; set; }
        public string[]? Images { get; set; }
        public string[]? Amenities { get; set; }
        public string RentalScope { get; set; } = "full_house";
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public decimal? WaterPricePerUnit { get; set; }
        public decimal? ElectricityPricePerUnit { get; set; }
        public List<ServiceItemDto>? Services { get; set; }
        public List<CreateFloorDto>? Floors { get; set; }
        public Guid? OwnerId { get; set; } // For admin use
    }

    public class UpdatePropertyDto
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public decimal? Price { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
        public string? State { get; set; }
        public string? ZipCode { get; set; }
        public string? Country { get; set; }
        public int? Bedrooms { get; set; }
        public int? Bathrooms { get; set; }
        public int? SquareFeet { get; set; }
        public string? PropertyType { get; set; }
        public string? Status { get; set; }
        public string? DisplayImage { get; set; }
        public string[]? Images { get; set; }
        public string[]? Amenities { get; set; }
        public string? RentalScope { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public decimal? WaterPricePerUnit { get; set; }
        public decimal? ElectricityPricePerUnit { get; set; }
        public List<ServiceItemDto>? Services { get; set; }
        public List<CreateFloorDto>? Floors { get; set; }
    }

    public class PropertyListDto
    {
        public List<PropertyDto> Properties { get; set; } = new List<PropertyDto>();
        // Alias for frontend expectations (PaginatedResponse<T>.data)
        public List<PropertyDto> Data { get; set; } = new List<PropertyDto>();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class FloorDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public int FloorNumber { get; set; }
        public List<UnitDto> Units { get; set; } = new();
    }

    public class CreateFloorDto
    {
        public int FloorNumber { get; set; }
        public List<CreateUnitDto> Units { get; set; } = new();
    }

    public class UnitDto
    {
        public Guid Id { get; set; }
        public Guid FloorId { get; set; }
        public string? UnitLabel { get; set; }
        public int Bedrooms { get; set; }
        public int Bathrooms { get; set; }
        public int AreaSqft { get; set; }
        public decimal? Rent { get; set; }
        public decimal? SecurityDeposit { get; set; }
        public string[]? Images { get; set; }
    }

    public class CreateUnitDto
    {
        public string? UnitLabel { get; set; }
        public int Bedrooms { get; set; }
        public int Bathrooms { get; set; }
        public int AreaSqft { get; set; }
        public decimal? Rent { get; set; }
        public decimal? SecurityDeposit { get; set; }
        public string[]? Images { get; set; }
    }

    public class ServiceItemDto
    {
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Type { get; set; } = "fixed"; // 'fixed' or 'per_unit'
    }
}