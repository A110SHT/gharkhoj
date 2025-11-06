using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class UsageHistoryService : IUsageHistoryService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<UsageHistoryService> _logger;
        private readonly IAuditService _auditService;

        public UsageHistoryService(
            GharKhojDbContext context,
            IMapper mapper,
            ILogger<UsageHistoryService> logger,
            IAuditService auditService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _auditService = auditService;
        }

        public async Task<Result<UsageHistoryListDto>> GetUsageHistoriesAsync(
            int page,
            int pageSize,
            Guid? propertyId,
            Guid? tenantId,
            string? chargeType,
            DateTime? fromDate,
            DateTime? toDate,
            Guid currentUserId,
            bool isAdmin)
        {
            try
            {
                var query = _context.UsageHistories
                    .Include(uh => uh.Property)
                    .Include(uh => uh.Tenant)
                    .AsQueryable();

                if (propertyId.HasValue)
                {
                    query = query.Where(uh => uh.PropertyId == propertyId.Value);
                }

                if (tenantId.HasValue)
                {
                    query = query.Where(uh => uh.TenantId == tenantId.Value);
                }

                if (!string.IsNullOrWhiteSpace(chargeType) && Enum.TryParse<ChargeType>(chargeType, ignoreCase: true, out var ct))
                {
                    query = query.Where(uh => uh.ChargeType == ct);
                }

                if (fromDate.HasValue)
                {
                    query = query.Where(uh => uh.UsageDate >= fromDate.Value);
                }

                if (toDate.HasValue)
                {
                    query = query.Where(uh => uh.UsageDate <= toDate.Value);
                }

                // Enforce landlord ownership if not admin
                if (!isAdmin)
                {
                    query = query.Where(uh => uh.Property.OwnerId == currentUserId);
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var usageHistories = await query
                    .OrderByDescending(uh => uh.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<UsageHistoryDto>>(usageHistories);

                var result = new UsageHistoryListDto
                {
                    UsageHistories = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<UsageHistoryListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving usage histories");
                return Result<UsageHistoryListDto>.Fail("An error occurred while retrieving usage histories", 500);
            }
        }

        public async Task<Result<UsageHistoryDto>> GetUsageHistoryAsync(Guid id)
        {
            try
            {
                var usage = await _context.UsageHistories
                    .Include(uh => uh.Property)
                    .Include(uh => uh.Tenant)
                    .FirstOrDefaultAsync(uh => uh.Id == id);

                if (usage == null)
                {
                    return Result<UsageHistoryDto>.Fail($"Usage history with ID {id} not found", 404);
                }

                var dto = _mapper.Map<UsageHistoryDto>(usage);
                return Result<UsageHistoryDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving usage history with ID {UsageHistoryId}", id);
                return Result<UsageHistoryDto>.Fail("An error occurred while retrieving the usage history", 500);
            }
        }

        public async Task<Result<UsageHistoryListDto>> GetUsageHistoriesByPropertyAsync(Guid propertyId, int page, int pageSize, Guid currentUserId, bool isAdmin)
        {
            try
            {
                // Validate property ownership for landlords
                if (!isAdmin)
                {
                    var property = await _context.Properties.FindAsync(propertyId);
                    if (property == null)
                    {
                        return Result<UsageHistoryListDto>.Fail("Property not found", 404);
                    }
                    if (property.OwnerId != currentUserId)
                    {
                        return Result<UsageHistoryListDto>.Fail("Forbidden - not property owner", 403);
                    }
                }

                var query = _context.UsageHistories
                    .Include(uh => uh.Property)
                    .Include(uh => uh.Tenant)
                    .Where(uh => uh.PropertyId == propertyId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var usageHistories = await query
                    .OrderByDescending(uh => uh.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<UsageHistoryDto>>(usageHistories);

                var result = new UsageHistoryListDto
                {
                    UsageHistories = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<UsageHistoryListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving usage histories for property {PropertyId}", propertyId);
                return Result<UsageHistoryListDto>.Fail("An error occurred while retrieving usage histories", 500);
            }
        }

        public async Task<Result<UsageHistoryListDto>> GetUsageHistoriesByTenantAsync(Guid tenantId, int page, int pageSize, Guid currentUserId, bool isAdmin)
        {
            try
            {
                // Validate tenant's property ownership for landlords
                if (!isAdmin)
                {
                    var tenant = await _context.Tenants.Include(t => t.Property).FirstOrDefaultAsync(t => t.Id == tenantId);
                    if (tenant == null)
                    {
                        return Result<UsageHistoryListDto>.Fail("Tenant not found", 404);
                    }
                    if (tenant.Property == null)
                    {
                        return Result<UsageHistoryListDto>.Fail("Tenant property not found", 404);
                    }
                    if (tenant.Property.OwnerId != currentUserId)
                    {
                        return Result<UsageHistoryListDto>.Fail("Forbidden - not property owner", 403);
                    }
                }

                var query = _context.UsageHistories
                    .Include(uh => uh.Property)
                    .Include(uh => uh.Tenant)
                    .Where(uh => uh.TenantId == tenantId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var usageHistories = await query
                    .OrderByDescending(uh => uh.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<UsageHistoryDto>>(usageHistories);

                var result = new UsageHistoryListDto
                {
                    UsageHistories = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<UsageHistoryListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving usage histories for tenant {TenantId}", tenantId);
                return Result<UsageHistoryListDto>.Fail("An error occurred while retrieving usage histories", 500);
            }
        }

        public async Task<Result<UsageHistoryListDto>> GetMyUsageHistoriesAsync(Guid currentUserId, int page, int pageSize)
        {
            try
            {
                var query = _context.UsageHistories
                    .Include(uh => uh.Property)
                    .Include(uh => uh.Tenant)
                    .Where(uh => uh.Tenant != null && uh.Tenant.UserId == currentUserId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var usageHistories = await query
                    .OrderByDescending(uh => uh.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<UsageHistoryDto>>(usageHistories);

                var result = new UsageHistoryListDto
                {
                    UsageHistories = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<UsageHistoryListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving current user's usage histories for user {UserId}", currentUserId);
                return Result<UsageHistoryListDto>.Fail("An error occurred while retrieving usage histories", 500);
            }
        }

        public async Task<Result<UsageHistoryDto>> CreateUsageHistoryAsync(CreateUsageHistoryDto dto, Guid currentUserId, string clientIp)
        {
            try
            {
                var property = await _context.Properties.FindAsync(dto.PropertyId);
                if (property == null)
                {
                    return Result<UsageHistoryDto>.Fail("Property not found", 400);
                }

                Tenant? tenant = null;
                if (dto.TenantId.HasValue)
                {
                    tenant = await _context.Tenants.FindAsync(dto.TenantId.Value);
                    if (tenant == null)
                    {
                        return Result<UsageHistoryDto>.Fail("Tenant not found", 400);
                    }
                }

                // Edit-as-new: deactivate existing active record for same combination
                Guid newUsageId;
                using (var tx = await _context.Database.BeginTransactionAsync())
                {
                    var existingActivesQuery = _context.UsageHistories
                        .Where(uh =>
                            uh.PropertyId == dto.PropertyId &&
                            uh.ChargeType == dto.ChargeType &&
                            uh.IsActive);

                    if (dto.TenantId.HasValue)
                    {
                        existingActivesQuery = existingActivesQuery.Where(uh => uh.TenantId == dto.TenantId.Value);
                    }
                    else if (dto.FloorUnitId.HasValue)
                    {
                        existingActivesQuery = existingActivesQuery.Where(uh => uh.FloorUnitId == dto.FloorUnitId.Value && uh.TenantId == null);
                    }
                    else
                    {
                        existingActivesQuery = existingActivesQuery.Where(uh => uh.TenantId == null && uh.FloorUnitId == null);
                    }

                    var existingActives = await existingActivesQuery.ToListAsync();

                    if (existingActives.Count > 0)
                    {
                        foreach (var ea in existingActives)
                        {
                            ea.IsActive = false;
                        }
                        _context.UsageHistories.UpdateRange(existingActives);
                        await _context.SaveChangesAsync();
                    }

                    var usage = _mapper.Map<UsageHistory>(dto);
                    usage.Id = Guid.NewGuid();
                    usage.CreatedAt = DateTime.UtcNow;

                    // Compute FloorUnitId from Tenant.UnitNumber and Property structure if not provided
                    if (!usage.FloorUnitId.HasValue && tenant != null && !string.IsNullOrEmpty(tenant.UnitNumber))
                    {
                        var floorUnitId = await (from u in _context.Units
                                                  join f in _context.Floors on u.FloorId equals f.Id
                                                  where f.PropertyId == dto.PropertyId && u.UnitLabel == tenant.UnitNumber
                                                  select (Guid?)u.Id).FirstOrDefaultAsync();
                        usage.FloorUnitId = floorUnitId;
                    }

                    _context.UsageHistories.Add(usage);
                    await _context.SaveChangesAsync();
                    newUsageId = usage.Id;
                    await tx.CommitAsync();
                }

                await _auditService.LogUserActionAsync(currentUserId, null, "CREATE", $"UsageHistory {newUsageId} created", clientIp);

                var created = await _context.UsageHistories
                    .Include(uh => uh.Property)
                    .Include(uh => uh.Tenant)
                    .FirstOrDefaultAsync(uh => uh.Id == newUsageId);

                var dtoOut = _mapper.Map<UsageHistoryDto>(created);
                return Result<UsageHistoryDto>.Ok(dtoOut, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating usage history");
                return Result<UsageHistoryDto>.Fail("An error occurred while creating the usage history", 500);
            }
        }

        public async Task<Result<bool>> DeleteUsageHistoryAsync(Guid id, Guid currentUserId, string clientIp)
        {
            try
            {
                var usage = await _context.UsageHistories.FindAsync(id);
                if (usage == null)
                {
                    return Result<bool>.Fail($"Usage history with ID {id} not found", 404);
                }

                usage.IsDeleted = true;
                usage.IsActive = false;
                usage.DeletedOn = DateTime.UtcNow;
                usage.DeletedBy = currentUserId;
                await _context.SaveChangesAsync();

                await _auditService.LogUserActionAsync(currentUserId, null, "DELETE", $"UsageHistory {id} soft-deleted", clientIp);

                return Result<bool>.Ok(true, 204);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting usage history with ID {UsageHistoryId}", id);
                return Result<bool>.Fail("An error occurred while deleting the usage history", 500);
            }
        }
    }
}