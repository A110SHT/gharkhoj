using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class TenantService : ITenantService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<TenantService> _logger;
        private readonly IAuditService _auditService;

        public TenantService(GharKhojDbContext context, IMapper mapper, ILogger<TenantService> logger, IAuditService auditService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _auditService = auditService;
        }

        public async Task<Result<TenantListDto>> GetTenantsAsync(int pageNumber = 1, int pageSize = 10, string? search = null, Guid? propertyId = null, string? status = null)
        {
            try
            {
                var query = _context.Tenants
                    .Include(t => t.Property)
                    .Include(t => t.User)
                    .AsQueryable();

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(t => t.Name.Contains(search) ||
                                           t.Email.Contains(search) ||
                                           (t.Phone != null && t.Phone.Contains(search)));
                }

                if (propertyId.HasValue)
                {
                    query = query.Where(t => t.PropertyId == propertyId.Value);
                }

                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(t => t.Status.ToLower() == status.ToLower());
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var tenants = await query
                    .OrderByDescending(t => t.CreatedAt)
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var tenantDtos = _mapper.Map<List<TenantDto>>(tenants);

                var result = new TenantListDto
                {
                    Tenants = tenantDtos,
                    TotalCount = totalCount,
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<TenantListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving tenants");
                return Result<TenantListDto>.Fail("An error occurred while retrieving tenants", 500);
            }
        }

        public async Task<Result<TenantDto>> GetTenantAsync(Guid id)
        {
            try
            {
                var tenant = await _context.Tenants
                    .Include(t => t.Property)
                    .Include(t => t.User)
                    .FirstOrDefaultAsync(t => t.Id == id);

                if (tenant == null)
                {
                    return Result<TenantDto>.Fail("Tenant not found", 404);
                }

                var tenantDto = _mapper.Map<TenantDto>(tenant);
                return Result<TenantDto>.Ok(tenantDto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving tenant with ID {TenantId}", id);
                return Result<TenantDto>.Fail("An error occurred while retrieving the tenant", 500);
            }
        }

        public async Task<Result<TenantDto>> GetTenantByUserAsync(Guid userId)
        {
            try
            {
                var tenant = await _context.Tenants
                    .Include(t => t.Property)
                    .Include(t => t.User)
                    .Where(t => t.UserId == userId)
                    .OrderByDescending(t => t.CreatedAt)
                    .FirstOrDefaultAsync();

                if (tenant == null)
                {
                    return Result<TenantDto>.Fail("Tenant not found for current user", 404);
                }

                var tenantDto = _mapper.Map<TenantDto>(tenant);
                return Result<TenantDto>.Ok(tenantDto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving tenant for user {UserId}", userId);
                return Result<TenantDto>.Fail("An error occurred while retrieving the tenant for the current user", 500);
            }
        }

        public async Task<Result<TenantDto>> CreateTenantAsync(CreateTenantDto createTenantDto)
        {
            try
            {
                var property = await _context.Properties.FindAsync(createTenantDto.PropertyId);
                if (property == null)
                {
                    return Result<TenantDto>.Fail("Property not found", 400);
                }

                // Enforce single active tenant for full-house rental scope
                if (string.Equals(property.RentalScope, "full_house", StringComparison.OrdinalIgnoreCase))
                {
                    var hasActiveTenant = await _context.Tenants.AnyAsync(t => t.PropertyId == property.Id && (t.Status ?? string.Empty).ToLower() == "active");
                    if (hasActiveTenant)
                    {
                        return Result<TenantDto>.Fail("This property is configured as 'full house' and already has an active tenant.", 400);
                    }
                }

                if (createTenantDto.UserId.HasValue)
                {
                    var user = await _context.Users.FindAsync(createTenantDto.UserId.Value);
                    if (user == null)
                    {
                        return Result<TenantDto>.Fail("User not found", 400);
                    }
                }

                var existingTenant = await _context.Tenants
                    .FirstOrDefaultAsync(t => t.Email == createTenantDto.Email && t.PropertyId == createTenantDto.PropertyId);

                if (existingTenant != null)
                {
                    return Result<TenantDto>.Fail("A tenant with this email already exists for this property", 400);
                }

                var tenant = _mapper.Map<Tenant>(createTenantDto);
                _context.Tenants.Add(tenant);
                await _context.SaveChangesAsync();

                await _context.Entry(tenant).Reference(t => t.Property).LoadAsync();
                await _context.Entry(tenant).Reference(t => t.User).LoadAsync();

                var tenantDto = _mapper.Map<TenantDto>(tenant);
                return Result<TenantDto>.Ok(tenantDto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating tenant for property {PropertyId}", createTenantDto.PropertyId);
                return Result<TenantDto>.Fail("An error occurred while creating the tenant", 500);
            }
        }

        public async Task<Result<TenantDto>> UpdateTenantAsync(Guid id, UpdateTenantDto updateTenantDto)
        {
            try
            {
                var tenant = await _context.Tenants
                    .Include(t => t.Property)
                    .Include(t => t.User)
                    .FirstOrDefaultAsync(t => t.Id == id);

                if (tenant == null)
                {
                    return Result<TenantDto>.Fail("Tenant not found", 404);
                }

                // Guard: prevent activating a second tenant for full-house
                if (!string.IsNullOrWhiteSpace(updateTenantDto.Status) && updateTenantDto.Status.Trim().ToLower() == "active")
                {
                    var property = tenant.Property; // already included
                    if (property != null && string.Equals(property.RentalScope, "full_house", StringComparison.OrdinalIgnoreCase))
                    {
                        var anotherActive = await _context.Tenants.AnyAsync(t => t.PropertyId == tenant.PropertyId && t.Id != id && (t.Status ?? string.Empty).ToLower() == "active");
                        if (anotherActive)
                        {
                            return Result<TenantDto>.Fail("Cannot set status to active: this full-house property already has an active tenant.", 400);
                        }
                    }
                }

                if (!string.IsNullOrEmpty(updateTenantDto.Email) && updateTenantDto.Email != tenant.Email)
                {
                    var existingTenant = await _context.Tenants
                        .FirstOrDefaultAsync(t => t.Email == updateTenantDto.Email && t.PropertyId == tenant.PropertyId && t.Id != id);

                    if (existingTenant != null)
                    {
                        return Result<TenantDto>.Fail("A tenant with this email already exists for this property", 400);
                    }
                }

                _mapper.Map(updateTenantDto, tenant);
                tenant.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                var tenantDto = _mapper.Map<TenantDto>(tenant);
                return Result<TenantDto>.Ok(tenantDto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating tenant with ID {TenantId}", id);
                return Result<TenantDto>.Fail("An error occurred while updating the tenant", 500);
            }
        }

        public async Task<Result<string>> DeleteTenantAsync(Guid id)
        {
            try
            {
                var tenant = await _context.Tenants
                    .Include(t => t.Invoices)
                    .Include(t => t.Payments)
                    .Include(t => t.UsageHistories)
                    .FirstOrDefaultAsync(t => t.Id == id);

                if (tenant == null)
                {
                    return Result<string>.Fail("Tenant not found", 404);
                }

                // Prevent deletion when dependent records exist to avoid FK violations
                if (tenant.Invoices.Any() || tenant.Payments.Any())
                {
                    return Result<string>.Fail("Cannot delete tenant with existing invoices or payments. Please archive the tenant instead.", 400);
                }

                if (tenant.UsageHistories.Any())
                {
                    return Result<string>.Fail("Cannot delete tenant with existing usage histories. Remove those records first or archive the tenant.", 400);
                }

                tenant.IsDeleted = true;
                tenant.IsActive = false;
                tenant.DeletedOn = DateTime.UtcNow;
                // DeletedBy not available in this context
                await _context.SaveChangesAsync();

                return Result<string>.Ok("Tenant deleted successfully");
            }
            catch (DbUpdateException dbEx)
            {
                // Likely a foreign key constraint violation from related records
                _logger.LogError(dbEx, "FK constraint prevented deletion for tenant {TenantId}", id);
                return Result<string>.Fail("Cannot delete tenant due to existing linked records.", 400);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting tenant with ID {TenantId}", id);
                return Result<string>.Fail("An error occurred while deleting the tenant", 500);
            }
        }

        public async Task<Result<TenantListDto>> GetTenantsByPropertyAsync(Guid propertyId, int pageNumber = 1, int pageSize = 10)
        {
            try
            {
                var property = await _context.Properties.FindAsync(propertyId);
                if (property == null)
                {
                    return Result<TenantListDto>.Fail("Property not found", 404);
                }

                var query = _context.Tenants
                    .Include(t => t.Property)
                    .Include(t => t.User)
                    .Where(t => t.PropertyId == propertyId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

                var tenants = await query
                    .OrderByDescending(t => t.CreatedAt)
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var tenantDtos = _mapper.Map<List<TenantDto>>(tenants);

                var result = new TenantListDto
                {
                    Tenants = tenantDtos,
                    TotalCount = totalCount,
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<TenantListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving tenants for property {PropertyId}", propertyId);
                return Result<TenantListDto>.Fail("An error occurred while retrieving tenants for the property", 500);
            }
        }
    }
}