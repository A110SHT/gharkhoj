using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;

namespace GharKhoj.Api.Services
{
    public partial class InvoiceService : IInvoiceService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<InvoiceService> _logger;
        private readonly IAuditService _auditService;

        public InvoiceService(GharKhojDbContext context, IMapper mapper, ILogger<InvoiceService> logger, IAuditService auditService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _auditService = auditService;
        }

        public async Task<Result<InvoiceListDto>> GetInvoicesAsync(int page, int pageSize, string? search, string? status, Guid? propertyId, Guid? tenantId, DateTime? fromDate, DateTime? toDate)
        {
            try
            {
                var query = _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .AsQueryable();

                if (!string.IsNullOrEmpty(search))
                {
                    query = query.Where(i =>
                        i.InvoiceNumber.Contains(search) ||
                        i.Property.Title.Contains(search) ||
                        i.Tenant.Name.Contains(search));
                }

                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(i => i.Status == status);
                }

                if (propertyId.HasValue)
                {
                    query = query.Where(i => i.PropertyId == propertyId.Value);
                }

                if (tenantId.HasValue)
                {
                    query = query.Where(i => i.TenantId == tenantId.Value);
                }

                if (fromDate.HasValue)
                {
                    query = query.Where(i => i.IssueDate >= fromDate.Value);
                }

                if (toDate.HasValue)
                {
                    query = query.Where(i => i.IssueDate <= toDate.Value);
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var invoices = await query
                    .OrderByDescending(i => i.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var invoiceDtos = _mapper.Map<List<InvoiceDto>>(invoices);

                var result = new InvoiceListDto
                {
                    Invoices = invoiceDtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<InvoiceListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving invoices");
                return Result<InvoiceListDto>.Fail("An error occurred while retrieving invoices", 500);
            }
        }

        public async Task<Result<InvoiceDto>> GetInvoiceAsync(Guid id)
        {
            try
            {
                var invoice = await _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .FirstOrDefaultAsync(i => i.Id == id);

                if (invoice == null)
                {
                    return Result<InvoiceDto>.Fail($"Invoice with ID {id} not found", 404);
                }

                var invoiceDto = _mapper.Map<InvoiceDto>(invoice);
                return Result<InvoiceDto>.Ok(invoiceDto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving invoice with ID {InvoiceId}", id);
                return Result<InvoiceDto>.Fail("An error occurred while retrieving the invoice", 500);
            }
        }

        public async Task<Result<InvoiceDto>> CreateInvoiceAsync(CreateInvoiceDto createInvoiceDto, Guid currentUserId, string clientIp)
        {
            try
            {
                var property = await _context.Properties.FindAsync(createInvoiceDto.PropertyId);
                if (property == null)
                {
                    return Result<InvoiceDto>.Fail("Property not found", 404);
                }

                var tenant = await _context.Tenants.FindAsync(createInvoiceDto.TenantId);
                if (tenant == null)
                {
                    return Result<InvoiceDto>.Fail("Tenant not found", 404);
                }

                var invoice = _mapper.Map<Invoice>(createInvoiceDto);

                // Default and normalize dates
                var issueDate = createInvoiceDto.IssueDate == default ? DateTime.UtcNow : createInvoiceDto.IssueDate;
                var dueDate = createInvoiceDto.DueDate == default ? DateTime.UtcNow.AddDays(30) : createInvoiceDto.DueDate;
                invoice.IssueDate = DateTime.SpecifyKind(issueDate, DateTimeKind.Utc);
                invoice.DueDate = DateTime.SpecifyKind(dueDate, DateTimeKind.Utc);

                invoice.BillingMonth = invoice.IssueDate.Month;
                invoice.BillingYear = invoice.IssueDate.Year;

                // Keep invoices pending by default
                invoice.Status = "pending";
                invoice.CreatedAt = DateTime.UtcNow;
                invoice.UpdatedAt = DateTime.UtcNow;
                invoice.PaidAmount = 0;


                // Rent sync for full_house scope if tenant rent is missing
                var isFullHouseScope = string.Equals(property.RentalScope, "full_house", StringComparison.OrdinalIgnoreCase);
                var isUnitsScope = string.Equals(property.RentalScope, "units", StringComparison.OrdinalIgnoreCase);
                if (isFullHouseScope && (!tenant.MonthlyRent.HasValue || tenant.MonthlyRent.GetValueOrDefault() <= 0) && property.Price > 0)
                {
                    tenant.MonthlyRent = property.Price;
                    tenant.UpdatedAt = DateTime.UtcNow;
                }

                // Map items with usage history fallbacks and auto-include missing monthly charges
                invoice.InvoiceItems = new List<InvoiceItem>();

                // Prepare usage-based rates effective for invoice month/day
                var issueMonthStartUtc = new DateTime(invoice.IssueDate.Year, invoice.IssueDate.Month, 1, 0, 0, 0, DateTimeKind.Utc);

                Guid? floorUnitId = null;
                if (isUnitsScope && !string.IsNullOrEmpty(tenant.UnitNumber))
                {
                    floorUnitId = await (from u in _context.Units
                                         join f in _context.Floors on u.FloorId equals f.Id
                                         where f.PropertyId == property.Id && u.UnitLabel == tenant.UnitNumber
                                         select (Guid?)u.Id).FirstOrDefaultAsync();
                }

                string Normalize(string? s) => (s ?? string.Empty).Trim().ToLowerInvariant();

                var usageCandidates = await _context.UsageHistories
                    .Where(uh => uh.PropertyId == property.Id
                                 && uh.IsActive
                                 && uh.EffectiveFrom <= issueMonthStartUtc
                                 && uh.ChargeType != ChargeType.Electricity
                                 && uh.ChargeType != ChargeType.Water)
                    .ToListAsync();

                // Partition by scope
                var tenantScoped = usageCandidates.Where(uh => uh.TenantId == tenant.Id).ToList();
                var floorScoped = usageCandidates.Where(uh => uh.TenantId == null && uh.FloorUnitId.HasValue && floorUnitId.HasValue && uh.FloorUnitId == floorUnitId.Value).ToList();
                var propertyScoped = usageCandidates.Where(uh => uh.TenantId == null && uh.FloorUnitId == null).ToList();

                // Helper to get a normalized key and display description
                (string key, string desc) KeyFor(UsageHistory uh)
                {
                    var ct = uh.ChargeType.ToString();
                    var descText = string.IsNullOrWhiteSpace(uh.Description) ? ct : uh.Description!;
                    var key = Normalize(descText);

                    // Consolidate rent under "Monthly Rent"
                    var isRent = Normalize(uh.Description).Contains("rent") || string.Equals(Normalize(uh.Unit), "month", StringComparison.OrdinalIgnoreCase);
                    if (uh.ChargeType == ChargeType.Other && isRent)
                    {
                        key = Normalize("Monthly Rent");
                        descText = "Monthly Rent";
                    }
                    return (key, descText);
                }

                // Choose best record per key with scope precedence: tenant > floor > property, then by EffectiveFrom
                var usageMap = new Dictionary<string, (string desc, decimal amount, int quantity)>();
                void UpsertFrom(IEnumerable<UsageHistory> records)
                {
                    foreach (var uh in records)
                    {
                        var (key, desc) = KeyFor(uh);
                        if (usageMap.TryGetValue(key, out var existing))
                        {
                            // prefer latest EffectiveFrom
                            var existingRecord = (tenantScoped.Concat(floorScoped).Concat(propertyScoped)).FirstOrDefault(x =>
                                string.Equals(KeyFor(x).key, key, StringComparison.Ordinal) && x.EffectiveFrom <= issueMonthStartUtc);
                            if (existingRecord != null && existingRecord.EffectiveFrom > uh.EffectiveFrom)
                            {
                                continue;
                            }
                        }
                        var qty = (int)Math.Max(1, uh.Quantity.GetValueOrDefault(1));
                        usageMap[key] = (desc, uh.Amount, qty);
                    }
                }

                UpsertFrom(propertyScoped);
                UpsertFrom(floorScoped);
                UpsertFrom(tenantScoped);

                // First, process DTO-provided items and apply usage fallbacks
                foreach (var itemDto in createInvoiceDto.Items)
                {
                    var desc = (itemDto.Description ?? string.Empty).Trim();
                    var key = Normalize(desc);
                    var quantity = itemDto.Quantity > 0 ? itemDto.Quantity : (usageMap.TryGetValue(key, out var entryQ) ? entryQ.quantity : 1);
                    var unitPrice = itemDto.UnitPrice;

                    // Apply usage-derived price where DTO left price zero/empty
                    if (unitPrice <= 0)
                    {
                        if (usageMap.TryGetValue(key, out var entry))
                        {
                            unitPrice = entry.amount;
                        }
                        else if (string.Equals(desc, "Monthly Rent", StringComparison.OrdinalIgnoreCase))
                        {
                            // Fallback to tenant/property rent
                            if (isUnitsScope && tenant.MonthlyRent.HasValue && tenant.MonthlyRent.Value > 0)
                            {
                                unitPrice = tenant.MonthlyRent.Value;
                            }
                            else if (isFullHouseScope && property.Price > 0)
                            {
                                unitPrice = property.Price;
                            }
                        }
                    }

                    var invoiceItem = _mapper.Map<InvoiceItem>(itemDto);
                    invoiceItem.Id = Guid.NewGuid();
                    invoiceItem.InvoiceId = invoice.Id;
                    invoiceItem.Description = desc;
                    invoiceItem.Quantity = quantity;
                    invoiceItem.UnitPrice = unitPrice;
                    invoiceItem.TotalPrice = quantity * invoiceItem.UnitPrice;
                    invoiceItem.CreatedAt = DateTime.UtcNow;

                    invoice.InvoiceItems.Add(invoiceItem);
                }

                // Add any usage-based items not already present
                var existingKeys = new HashSet<string>(invoice.InvoiceItems.Select(ii => Normalize(ii.Description)));
                foreach (var kv in usageMap)
                {
                    if (existingKeys.Contains(kv.Key))
                        continue;

                    var (desc, amount, qty) = kv.Value;
                    var invoiceItem = new InvoiceItem
                    {
                        Id = Guid.NewGuid(),
                        InvoiceId = invoice.Id,
                        Description = desc,
                        Quantity = qty,
                        UnitPrice = amount,
                        TotalPrice = qty * amount,
                        CreatedAt = DateTime.UtcNow
                    };
                    invoice.InvoiceItems.Add(invoiceItem);
                }

                // Compute invoice total if missing/zero
                if (invoice.TotalAmount <= 0)
                {
                    invoice.TotalAmount = invoice.InvoiceItems.Sum(ii => ii.TotalPrice);
                }

                await _context.Invoices.AddAsync(invoice);
                await _context.SaveChangesAsync();

                await _auditService.LogUserActionAsync(currentUserId, null, "CREATE", $"Invoice {invoice.InvoiceNumber} created", clientIp);

                var createdInvoice = await _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .FirstOrDefaultAsync(i => i.Id == invoice.Id);

                var invoiceDto = _mapper.Map<InvoiceDto>(createdInvoice);
                return Result<InvoiceDto>.Ok(invoiceDto, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating invoice");
                return Result<InvoiceDto>.Fail("An error occurred while creating the invoice", 500);
            }
        }

        public async Task<Result<InvoiceDto>> UpdateInvoiceAsync(Guid id, UpdateInvoiceDto updateInvoiceDto, Guid currentUserId, string clientIp)
        {
            try
            {
                var invoice = await _context.Invoices.FindAsync(id);
                if (invoice == null)
                {
                    return Result<InvoiceDto>.Fail($"Invoice with ID {id} not found", 404);
                }

                if (updateInvoiceDto.IssueDate.HasValue)
                    invoice.IssueDate = updateInvoiceDto.IssueDate.Value;

                if (updateInvoiceDto.DueDate.HasValue)
                    invoice.DueDate = updateInvoiceDto.DueDate.Value;

                if (updateInvoiceDto.TotalAmount.HasValue)
                    invoice.TotalAmount = updateInvoiceDto.TotalAmount.Value;

                if (!string.IsNullOrEmpty(updateInvoiceDto.Status))
                    invoice.Status = updateInvoiceDto.Status;

                if (updateInvoiceDto.Notes != null)
                    invoice.Notes = updateInvoiceDto.Notes;

                invoice.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                await _auditService.LogUserActionAsync(currentUserId, null, "UPDATE", $"Invoice {invoice.InvoiceNumber} updated", clientIp);

                var updatedInvoice = await _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .FirstOrDefaultAsync(i => i.Id == id);

                var invoiceDto = _mapper.Map<InvoiceDto>(updatedInvoice);
                return Result<InvoiceDto>.Ok(invoiceDto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating invoice with ID {InvoiceId}", id);
                return Result<InvoiceDto>.Fail("An error occurred while updating the invoice", 500);
            }
        }

        public async Task<Result<bool>> DeleteInvoiceAsync(Guid id, Guid currentUserId, string clientIp)
        {
            try
            {
                var invoice = await _context.Invoices
                    .Include(i => i.Payments)
                    .FirstOrDefaultAsync(i => i.Id == id);

                if (invoice == null)
                {
                    return Result<bool>.Fail($"Invoice with ID {id} not found", 404);
                }

                if (invoice.Payments.Any())
                {
                    return Result<bool>.Fail("Cannot delete invoice that has payments associated with it", 400);
                }

                invoice.IsDeleted = true;
                invoice.IsActive = false;
                invoice.DeletedOn = DateTime.UtcNow;
                invoice.DeletedBy = currentUserId;
                await _context.SaveChangesAsync();

                await _auditService.LogUserActionAsync(currentUserId, null, "DELETE", $"Invoice {invoice.InvoiceNumber} soft-deleted", clientIp);

                return Result<bool>.Ok(true, 204);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting invoice with ID {InvoiceId}", id);
                return Result<bool>.Fail("An error occurred while deleting the invoice", 500);
            }
        }

        public async Task<Result<InvoiceListDto>> GetInvoicesByPropertyAsync(Guid propertyId, int page, int pageSize)
        {
            try
            {
                var query = _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .Where(i => i.PropertyId == propertyId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var invoices = await query
                    .OrderByDescending(i => i.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var invoiceDtos = _mapper.Map<List<InvoiceDto>>(invoices);

                var result = new InvoiceListDto
                {
                    Invoices = invoiceDtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<InvoiceListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving invoices for property {PropertyId}", propertyId);
                return Result<InvoiceListDto>.Fail("An error occurred while retrieving invoices", 500);
            }
        }

        public async Task<Result<InvoiceListDto>> GetInvoicesByTenantAsync(Guid tenantId, int page, int pageSize)
        {
            try
            {
                var query = _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .Where(i => i.TenantId == tenantId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var invoices = await query
                    .OrderByDescending(i => i.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var invoiceDtos = _mapper.Map<List<InvoiceDto>>(invoices);

                var result = new InvoiceListDto
                {
                    Invoices = invoiceDtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<InvoiceListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving invoices for tenant {TenantId}", tenantId);
                return Result<InvoiceListDto>.Fail("An error occurred while retrieving invoices", 500);
            }
        }

        public async Task<Result<InvoiceListDto>> GetInvoicesByIssuerAsync(Guid issuerUserId, int page, int pageSize)
        {
            try
            {
                var query = _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .Where(i => i.IssuedBy == issuerUserId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var invoices = await query
                    .OrderByDescending(i => i.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var invoiceDtos = _mapper.Map<List<InvoiceDto>>(invoices);

                var result = new InvoiceListDto
                {
                    Invoices = invoiceDtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<InvoiceListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving invoices issued by user {IssuerUserId}", issuerUserId);
                return Result<InvoiceListDto>.Fail("An error occurred while retrieving invoices", 500);
            }
        }

        public async Task<Result<InvoiceListDto>> GetInvoicesForUserAsync(Guid userId, int page, int pageSize)
        {
            try
            {
                var query = _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .Include(i => i.IssuedByUser)
                    .Include(i => i.InvoiceItems)
                    .Where(i => i.Tenant.UserId == userId);

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

                var invoices = await query
                    .OrderByDescending(i => i.CreatedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var invoiceDtos = _mapper.Map<List<InvoiceDto>>(invoices);

                var result = new InvoiceListDto
                {
                    Invoices = invoiceDtos,
                    TotalCount = totalCount,
                    PageNumber = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<InvoiceListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving invoices for user {UserId}", userId);
                return Result<InvoiceListDto>.Fail("An error occurred while retrieving invoices", 500);
            }
        }
    }
}