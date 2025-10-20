using FluentValidation;
using GharKhoj.Api.DTOs;

namespace GharKhoj.Api.Validators
{
    /// <summary>
    /// Validator for creating properties
    /// </summary>
    public class CreatePropertyDtoValidator : AbstractValidator<CreatePropertyDto>
    {
        public CreatePropertyDtoValidator()
        {
            RuleFor(x => x.RentalScope)
                .NotEmpty().WithMessage("Rental scope is required")
                .Must(rs => rs == "full_house" || rs == "units").WithMessage("Rental scope must be 'full_house' or 'units'");
            RuleFor(x => x.Title)
                .NotEmpty().WithMessage("Title is required")
                .MaximumLength(200).WithMessage("Title must not exceed 200 characters");

            RuleFor(x => x.Description)
                .MaximumLength(2000).WithMessage("Description must not exceed 2000 characters")
                .When(x => !string.IsNullOrEmpty(x.Description));

            RuleFor(x => x.Price)
                .GreaterThan(0).WithMessage("Price must be greater than 0")
                .LessThanOrEqualTo(999999999).WithMessage("Price must not exceed 999,999,999")
                .When(x => x.RentalScope == "full_house");

            RuleFor(x => x.Address)
                .NotEmpty().WithMessage("Address is required")
                .MaximumLength(500).WithMessage("Address must not exceed 500 characters");

            RuleFor(x => x.City)
                .NotEmpty().WithMessage("City is required")
                .MaximumLength(100).WithMessage("City must not exceed 100 characters");

            RuleFor(x => x.State)
                .NotEmpty().WithMessage("State is required")
                .MaximumLength(100).WithMessage("State must not exceed 100 characters");

            RuleFor(x => x.ZipCode)
                .NotEmpty().WithMessage("Zip code is required")
                .MaximumLength(20).WithMessage("Zip code must not exceed 20 characters")
                .Matches(@"^[A-Za-z0-9\s\-]+$").WithMessage("Invalid zip code format");

            RuleFor(x => x.Country)
                .NotEmpty().WithMessage("Country is required")
                .MaximumLength(100).WithMessage("Country must not exceed 100 characters");

            RuleFor(x => x.Bedrooms)
                .GreaterThanOrEqualTo(0).WithMessage("Bedrooms must be 0 or greater")
                .LessThanOrEqualTo(50).WithMessage("Bedrooms must not exceed 50")
                .When(x => x.RentalScope == "full_house");

            RuleFor(x => x.Bathrooms)
                .GreaterThanOrEqualTo(0).WithMessage("Bathrooms must be 0 or greater")
                .LessThanOrEqualTo(50).WithMessage("Bathrooms must not exceed 50")
                .When(x => x.RentalScope == "full_house");

            RuleFor(x => x.SquareFeet)
                .GreaterThan(0).WithMessage("Square feet must be greater than 0")
                .LessThanOrEqualTo(1000000).WithMessage("Square feet must not exceed 1,000,000")
                .When(x => x.RentalScope == "full_house");

            RuleFor(x => x.PropertyType)
                .MaximumLength(50).WithMessage("Property type must not exceed 50 characters")
                .When(x => !string.IsNullOrEmpty(x.PropertyType));

            RuleFor(x => x.Images)
                .Must(images => images == null || images.Length <= 20)
                .WithMessage("Maximum 20 images allowed")
                .When(x => x.Images != null);

            RuleFor(x => x.Amenities)
                .Must(amenities => amenities == null || amenities.Length <= 50)
                .WithMessage("Maximum 50 amenities allowed")
                .When(x => x.Amenities != null);

            // Geo-location (optional)
            RuleFor(x => x.Latitude)
                .InclusiveBetween(-90, 90).WithMessage("Latitude must be between -90 and 90")
                .When(x => x.Latitude.HasValue);
            RuleFor(x => x.Longitude)
                .InclusiveBetween(-180, 180).WithMessage("Longitude must be between -180 and 180")
                .When(x => x.Longitude.HasValue);

            // Utilities (optional)
            RuleFor(x => x.WaterPricePerUnit)
                .GreaterThanOrEqualTo(0).WithMessage("Water price per unit must be 0 or greater")
                .LessThanOrEqualTo(999999999).WithMessage("Water price per unit must not exceed 999,999,999")
                .When(x => x.WaterPricePerUnit.HasValue);
            RuleFor(x => x.ElectricityPricePerUnit)
                .GreaterThanOrEqualTo(0).WithMessage("Electricity price per unit must be 0 or greater")
                .LessThanOrEqualTo(999999999).WithMessage("Electricity price per unit must not exceed 999,999,999")
                .When(x => x.ElectricityPricePerUnit.HasValue);

            // Services (optional)
            When(x => x.Services != null, () =>
            {
                RuleForEach(x => x.Services!).SetValidator(new ServiceItemDtoValidator());
                RuleFor(x => x.Services)
                    .Must(s => s != null && s.Count <= 100).WithMessage("Maximum 100 services allowed")
                    .When(x => x.Services != null);
            });

            // Floors & Units validation for rentalScope = 'units'
            When(x => x.RentalScope == "units", () =>
            {
                RuleFor(x => x.Floors)
                    .NotNull().WithMessage("Floors are required when rental scope is 'units'")
                    .Must(floors => floors != null && floors.Count > 0).WithMessage("At least one floor is required");

                RuleForEach(x => x.Floors!).SetValidator(new CreateFloorDtoValidator());
            });
        }
    }

    /// <summary>
    /// Validator for updating properties
    /// </summary>
    public class UpdatePropertyDtoValidator : AbstractValidator<UpdatePropertyDto>
    {
        public UpdatePropertyDtoValidator()
        {
            RuleFor(x => x.RentalScope)
                .Must(rs => rs == null || rs == "full_house" || rs == "units")
                .WithMessage("Rental scope must be 'full_house' or 'units'");
            RuleFor(x => x.Title)
                .MaximumLength(200).WithMessage("Title must not exceed 200 characters")
                .When(x => !string.IsNullOrEmpty(x.Title));

            RuleFor(x => x.Description)
                .MaximumLength(2000).WithMessage("Description must not exceed 2000 characters")
                .When(x => !string.IsNullOrEmpty(x.Description));

            RuleFor(x => x.Price)
                .GreaterThan(0).WithMessage("Price must be greater than 0")
                .LessThanOrEqualTo(999999999).WithMessage("Price must not exceed 999,999,999")
                .When(x => x.Price.HasValue && x.RentalScope == "full_house");

            RuleFor(x => x.Address)
                .MaximumLength(500).WithMessage("Address must not exceed 500 characters")
                .When(x => !string.IsNullOrEmpty(x.Address));

            RuleFor(x => x.City)
                .MaximumLength(100).WithMessage("City must not exceed 100 characters")
                .When(x => !string.IsNullOrEmpty(x.City));

            RuleFor(x => x.State)
                .MaximumLength(100).WithMessage("State must not exceed 100 characters")
                .When(x => !string.IsNullOrEmpty(x.State));

            RuleFor(x => x.ZipCode)
                .MaximumLength(20).WithMessage("Zip code must not exceed 20 characters")
                .Matches(@"^[A-Za-z0-9\s\-]+$").WithMessage("Invalid zip code format")
                .When(x => !string.IsNullOrEmpty(x.ZipCode));

            RuleFor(x => x.Country)
                .MaximumLength(100).WithMessage("Country must not exceed 100 characters")
                .When(x => !string.IsNullOrEmpty(x.Country));

            RuleFor(x => x.Bedrooms)
                .GreaterThanOrEqualTo(0).WithMessage("Bedrooms must be 0 or greater")
                .LessThanOrEqualTo(50).WithMessage("Bedrooms must not exceed 50")
                .When(x => x.Bedrooms.HasValue && x.RentalScope == "full_house");

            RuleFor(x => x.Bathrooms)
                .GreaterThanOrEqualTo(0).WithMessage("Bathrooms must be 0 or greater")
                .LessThanOrEqualTo(50).WithMessage("Bathrooms must not exceed 50")
                .When(x => x.Bathrooms.HasValue && x.RentalScope == "full_house");

            RuleFor(x => x.SquareFeet)
                .GreaterThan(0).WithMessage("Square feet must be greater than 0")
                .LessThanOrEqualTo(1000000).WithMessage("Square feet must not exceed 1,000,000")
                .When(x => x.SquareFeet.HasValue && x.RentalScope == "full_house");

            RuleFor(x => x.PropertyType)
                .MaximumLength(50).WithMessage("Property type must not exceed 50 characters")
                .When(x => !string.IsNullOrEmpty(x.PropertyType));

            RuleFor(x => x.Status)
                .MaximumLength(50).WithMessage("Status must not exceed 50 characters")
                .When(x => !string.IsNullOrEmpty(x.Status));

            RuleFor(x => x.Images)
                .Must(images => images == null || images.Length <= 20)
                .WithMessage("Maximum 20 images allowed")
                .When(x => x.Images != null);

            RuleFor(x => x.Amenities)
                .Must(amenities => amenities == null || amenities.Length <= 50)
                .WithMessage("Maximum 50 amenities allowed")
                .When(x => x.Amenities != null);

            // Geo-location (optional)
            RuleFor(x => x.Latitude)
                .InclusiveBetween(-90, 90).WithMessage("Latitude must be between -90 and 90")
                .When(x => x.Latitude.HasValue);
            RuleFor(x => x.Longitude)
                .InclusiveBetween(-180, 180).WithMessage("Longitude must be between -180 and 180")
                .When(x => x.Longitude.HasValue);

            // Utilities (optional)
            RuleFor(x => x.WaterPricePerUnit)
                .GreaterThanOrEqualTo(0).WithMessage("Water price per unit must be 0 or greater")
                .LessThanOrEqualTo(999999999).WithMessage("Water price per unit must not exceed 999,999,999")
                .When(x => x.WaterPricePerUnit.HasValue);
            RuleFor(x => x.ElectricityPricePerUnit)
                .GreaterThanOrEqualTo(0).WithMessage("Electricity price per unit must be 0 or greater")
                .LessThanOrEqualTo(999999999).WithMessage("Electricity price per unit must not exceed 999,999,999")
                .When(x => x.ElectricityPricePerUnit.HasValue);

            // Services (optional)
            When(x => x.Services != null, () =>
            {
                RuleForEach(x => x.Services!).SetValidator(new ServiceItemDtoValidator());
                RuleFor(x => x.Services)
                    .Must(s => s != null && s.Count <= 100).WithMessage("Maximum 100 services allowed")
                    .When(x => x.Services != null);
            });

            // Optional floors validation on update
            When(x => x.Floors != null, () =>
            {
                RuleFor(x => x.Floors)
                    .Must(floors => floors != null && floors.Count > 0).WithMessage("At least one floor is required when provided");
                RuleForEach(x => x.Floors!).SetValidator(new CreateFloorDtoValidator());
            });
        }
    }

    /// <summary>
    /// Validator for creating floor DTOs with nested units
    /// </summary>
    public class CreateFloorDtoValidator : AbstractValidator<CreateFloorDto>
    {
        public CreateFloorDtoValidator()
        {
            RuleFor(x => x.FloorNumber)
                .GreaterThanOrEqualTo(0).WithMessage("Floor number must be 0 or greater");

            RuleFor(x => x.Units)
                .NotNull().WithMessage("Units are required")
                .Must(units => units != null && units.Count > 0).WithMessage("At least one unit is required");

            RuleForEach(x => x.Units!).SetValidator(new CreateUnitDtoValidator());
        }
    }

    /// <summary>
    /// Validator for creating unit DTOs
    /// </summary>
    public class CreateUnitDtoValidator : AbstractValidator<CreateUnitDto>
    {
        public CreateUnitDtoValidator()
        {
            RuleFor(x => x.UnitLabel)
                .MaximumLength(50).WithMessage("Unit label must not exceed 50 characters")
                .When(x => !string.IsNullOrEmpty(x.UnitLabel));

            RuleFor(x => x.Bedrooms)
                .GreaterThanOrEqualTo(0).WithMessage("Bedrooms must be 0 or greater")
                .LessThanOrEqualTo(50).WithMessage("Bedrooms must not exceed 50");

            RuleFor(x => x.Bathrooms)
                .GreaterThanOrEqualTo(0).WithMessage("Bathrooms must be 0 or greater")
                .LessThanOrEqualTo(50).WithMessage("Bathrooms must not exceed 50");

            RuleFor(x => x.AreaSqft)
                .GreaterThan(0).WithMessage("AreaSqft must be greater than 0")
                .LessThanOrEqualTo(1000000).WithMessage("AreaSqft must not exceed 1,000,000");

            RuleFor(x => x.Rent)
                .GreaterThanOrEqualTo(0).WithMessage("Rent must be 0 or greater")
                .When(x => x.Rent.HasValue);

            RuleFor(x => x.SecurityDeposit)
                .GreaterThanOrEqualTo(0).WithMessage("Security deposit must be 0 or greater")
                .When(x => x.SecurityDeposit.HasValue);

            RuleFor(x => x.Images)
                .Must(images => images == null || images.Length <= 20)
                .WithMessage("Maximum 20 images allowed")
                .When(x => x.Images != null);
        }
    }

    public class ServiceItemDtoValidator : AbstractValidator<ServiceItemDto>
    {
        public ServiceItemDtoValidator()
        {
            RuleFor(x => x.Name)
                .NotEmpty().WithMessage("Service name is required")
                .MaximumLength(100).WithMessage("Service name must not exceed 100 characters");

            RuleFor(x => x.Price)
                .GreaterThanOrEqualTo(0).WithMessage("Service price must be 0 or greater")
                .LessThanOrEqualTo(999999999).WithMessage("Service price must not exceed 999,999,999");

            RuleFor(x => x.Type)
                .Must(t => t == "fixed" || t == "per_unit").WithMessage("Service type must be 'fixed' or 'per_unit'");
        }
    }
}