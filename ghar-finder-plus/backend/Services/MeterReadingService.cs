using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public class MeterReadingService : IMeterReadingService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<MeterReadingService> _logger;
        private readonly IAuditService _auditService;

        public MeterReadingService(
            GharKhojDbContext context,
            IMapper mapper,
            ILogger<MeterReadingService> logger,
            IAuditService auditService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _auditService = auditService;
        }

        public async Task<Result<MeterReadingListDto>> GetMeterReadingsAsync(
            int page,
            int pageSize,
            Guid? propertyId,
            Guid? floorUnitId,
            string? readingType,
            DateTime? fromDate,
            DateTime? toDate,
            Guid currentUserId,
            bool isAdmin)
        {
            try
            {
                var query = _context.MeterReadings
                    .Include(mr => mr.Property)
                    .Include(mr => mr.RecordedByUser)
                    .Include(mr => mr.FloorUnit)
                    .AsQueryable();

                if (propertyId.HasValue)
                {
                    query = query.Where(mr => mr.PropertyId == propertyId.Value);
                }

                if (floorUnitId.HasValue)
                {
                    query = query.Where(mr => mr.FloorUnitId == floorUnitId.Value);
                }

                if (!string.IsNullOrWhiteSpace(readingType) && Enum.TryParse<ReadingType>(readingType, ignoreCase: true, out var rt))
                {
                    query = query.Where(mr => mr.ReadingType == rt);
                }

                if (fromDate.HasValue)
                {
                    query = query.Where(mr => mr.ReadingDate >= fromDate.Value);
                }

                if (toDate.HasValue)
                {
                    query = query.Where(mr => mr.ReadingDate <= toDate.Value);
                }

                if (!isAdmin)
                {
                    query = query.Where(mr => mr.Property.OwnerId == currentUserId);
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var readings = await query
                    .OrderByDescending(mr => mr.ReadingDate)
                    .ThenByDescending(mr => mr.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<MeterReadingDto>>(readings);

                var result = new MeterReadingListDto
                {
                    MeterReadings = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<MeterReadingListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving meter readings");
                return Result<MeterReadingListDto>.Fail("An error occurred while retrieving meter readings", 500);
            }
        }

        public async Task<Result<MeterReadingListDto>> GetMeterReadingsByPropertyAsync(Guid propertyId, int page, int pageSize, Guid currentUserId, bool isAdmin)
        {
            try
            {
                if (!isAdmin)
                {
                    var property = await _context.Properties.FindAsync(propertyId);
                    if (property == null)
                    {
                        return Result<MeterReadingListDto>.Fail("Property not found", 404);
                    }
                    if (property.OwnerId != currentUserId)
                    {
                        return Result<MeterReadingListDto>.Fail("Forbidden - not property owner", 403);
                    }
                }

                var query = _context.MeterReadings
                    .Include(mr => mr.Property)
                    .Include(mr => mr.RecordedByUser)
                    .Include(mr => mr.FloorUnit)
                    .Where(mr => mr.PropertyId == propertyId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var readings = await query
                    .OrderByDescending(mr => mr.ReadingDate)
                    .ThenByDescending(mr => mr.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<MeterReadingDto>>(readings);

                var result = new MeterReadingListDto
                {
                    MeterReadings = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<MeterReadingListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving meter readings for property {PropertyId}", propertyId);
                return Result<MeterReadingListDto>.Fail("An error occurred while retrieving meter readings", 500);
            }
        }

        public async Task<Result<MeterReadingListDto>> GetMyMeterReadingsAsync(int page, int pageSize, Guid currentUserId)
        {
            try
            {
                var tenant = await _context.Tenants
                    .Include(t => t.Property)
                    .FirstOrDefaultAsync(t => t.UserId == currentUserId);

                if (tenant == null)
                {
                    return Result<MeterReadingListDto>.Fail("Tenant record not found", 404);
                }

                var propertyId = tenant.PropertyId;
                Guid? floorUnitId = null;

                if (!string.IsNullOrWhiteSpace(tenant.UnitNumber))
                {
                    floorUnitId = await (from u in _context.Units
                                         join f in _context.Floors on u.FloorId equals f.Id
                                         where f.PropertyId == propertyId && u.UnitLabel == tenant.UnitNumber
                                         select (Guid?)u.Id).FirstOrDefaultAsync();
                }

                var query = _context.MeterReadings
                    .Include(mr => mr.Property)
                    .Include(mr => mr.RecordedByUser)
                    .Include(mr => mr.FloorUnit)
                    .Where(mr => mr.PropertyId == propertyId);

                if (floorUnitId.HasValue)
                {
                    // Include both unit-specific readings and property-wide readings
                    query = query.Where(mr => mr.FloorUnitId == floorUnitId.Value || mr.FloorUnitId == null);
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var readings = await query
                    .OrderByDescending(mr => mr.ReadingDate)
                    .ThenByDescending(mr => mr.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtos = _mapper.Map<List<MeterReadingDto>>(readings);

                var result = new MeterReadingListDto
                {
                    MeterReadings = dtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<MeterReadingListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving tenant meter readings for user {UserId}", currentUserId);
                return Result<MeterReadingListDto>.Fail("An error occurred while retrieving meter readings", 500);
            }
        }

        public async Task<Result<MeterReadingDto>> GetMeterReadingAsync(Guid id)
        {
            try
            {
                var mr = await _context.MeterReadings
                    .Include(m => m.Property)
                    .Include(m => m.RecordedByUser)
                    .Include(m => m.FloorUnit)
                    .FirstOrDefaultAsync(m => m.Id == id);

                if (mr == null)
                {
                    return Result<MeterReadingDto>.Fail($"Meter reading with ID {id} not found", 404);
                }

                var dto = _mapper.Map<MeterReadingDto>(mr);
                return Result<MeterReadingDto>.Ok(dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving meter reading with ID {MeterReadingId}", id);
                return Result<MeterReadingDto>.Fail("An error occurred while retrieving the meter reading", 500);
            }
        }

        public async Task<Result<MeterReadingDto>> CreateMeterReadingAsync(CreateMeterReadingDto dto, Guid currentUserId, string clientIp)
        {
            try
            {
                var property = await _context.Properties.FindAsync(dto.PropertyId);
                if (property == null)
                {
                    return Result<MeterReadingDto>.Fail("Property not found", 400);
                }

                // compute FloorUnitId from UnitNumber when not provided
                Guid? resolvedFloorUnitId = dto.FloorUnitId;
                if (!resolvedFloorUnitId.HasValue && !string.IsNullOrEmpty(dto.UnitNumber))
                {
                    resolvedFloorUnitId = await (from u in _context.Units
                                                  join f in _context.Floors on u.FloorId equals f.Id
                                                  where f.PropertyId == dto.PropertyId && u.UnitLabel == dto.UnitNumber
                                                  select (Guid?)u.Id).FirstOrDefaultAsync();
                }

                // Determine previous reading for same scope
                decimal? previous = dto.PreviousReading;
                if (!previous.HasValue)
                {
                    var prevQuery = _context.MeterReadings
                        .Where(mr => mr.PropertyId == dto.PropertyId && mr.ReadingType == dto.ReadingType);

                    if (resolvedFloorUnitId.HasValue)
                    {
                        prevQuery = prevQuery.Where(mr => mr.FloorUnitId == resolvedFloorUnitId.Value);
                    }
                    else
                    {
                        prevQuery = prevQuery.Where(mr => mr.FloorUnitId == null);
                    }

                    var last = await prevQuery
                        .OrderByDescending(mr => mr.ReadingDate)
                        .ThenByDescending(mr => mr.CreatedAt)
                        .FirstOrDefaultAsync();

                    previous = last?.Reading;
                }

                var usage = dto.Usage;
                if (!usage.HasValue && previous.HasValue)
                {
                    usage = dto.Reading - previous.Value;
                    if (usage < 0) usage = 0;
                }

                var entity = _mapper.Map<MeterReading>(dto);
                entity.Id = Guid.NewGuid();
                entity.RecordedBy = currentUserId; // enforce
                entity.FloorUnitId = resolvedFloorUnitId;
                entity.PreviousReading = previous;
                entity.Usage = usage;
                entity.CreatedAt = DateTime.UtcNow;

                _context.MeterReadings.Add(entity);
                await _context.SaveChangesAsync();

                await _auditService.LogUserActionAsync(currentUserId, null, "CREATE", $"MeterReading {entity.Id} created", clientIp);

                var created = await _context.MeterReadings
                    .Include(m => m.Property)
                    .Include(m => m.RecordedByUser)
                    .Include(m => m.FloorUnit)
                    .FirstOrDefaultAsync(m => m.Id == entity.Id);

                var dtoOut = _mapper.Map<MeterReadingDto>(created);
                return Result<MeterReadingDto>.Ok(dtoOut, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating meter reading");
                return Result<MeterReadingDto>.Fail("An error occurred while creating the meter reading", 500);
            }
        }

        public async Task<Result<bool>> DeleteMeterReadingAsync(Guid id, Guid currentUserId, string clientIp)
        {
            try
            {
                var mr = await _context.MeterReadings.FindAsync(id);
                if (mr == null)
                {
                    return Result<bool>.Fail($"Meter reading with ID {id} not found", 404);
                }

                mr.IsDeleted = true;
                mr.IsActive = false;
                mr.DeletedOn = DateTime.UtcNow;
                mr.DeletedBy = currentUserId;
                await _context.SaveChangesAsync();

                await _auditService.LogUserActionAsync(currentUserId, null, "DELETE", $"MeterReading {id} soft-deleted", clientIp);

                return Result<bool>.Ok(true, 204);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting meter reading with ID {MeterReadingId}", id);
                return Result<bool>.Fail("An error occurred while deleting the meter reading", 500);
            }
        }
    }
}