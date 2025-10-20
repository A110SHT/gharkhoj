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
        public async Task<Result<BulkCreateResultDto>> BulkCreateInvoicesAsync(BulkCreateInvoicesDto dto, Guid currentUserId, string clientIp)
        {
            try
            {
                if (dto.BillingMonth < 1 || dto.BillingMonth > 12)
                {
                    return Result<BulkCreateResultDto>.Fail("BillingMonth must be between 1 and 12", 400);
                }
                if (dto.BillingYear < 2000)
                {
                    return Result<BulkCreateResultDto>.Fail("BillingYear is invalid", 400);
                }

                var monthStart = new DateTime(dto.BillingYear, dto.BillingMonth, 1, 0, 0, 0, DateTimeKind.Utc);
                var monthEnd = monthStart.AddMonths(1);
                var dueDay = dto.DueDay.GetValueOrDefault(11);
                var dueDate = new DateTime(dto.BillingYear, dto.BillingMonth, Math.Max(1, Math.Min(28, dueDay)), 0, 0, 0, DateTimeKind.Utc);

                var tenantsQuery = _context.Tenants
                    .Include(t => t.Property)
                    .Where(t => (t.Status ?? string.Empty).ToLower() == "active");

                if (dto.PropertyId.HasValue)
                {
                    tenantsQuery = tenantsQuery.Where(t => t.PropertyId == dto.PropertyId.Value);
                }

                var tenants = await tenantsQuery.ToListAsync();
                var result = new BulkCreateResultDto();

                foreach (var tenant in tenants)
                {
                    try
                    {
                        var property = tenant.Property ?? await _context.Properties.FindAsync(tenant.PropertyId);
                        if (property == null)
                        {
                            result.Failures.Add(new BulkCreateFailureDto { TenantId = tenant.Id, PropertyId = tenant.PropertyId, Error = "Property not found" });
                            result.FailedCount++;
                            continue;
                        }

                        Guid? floorUnitId = null;
                        var isUnitsScope = string.Equals(property.RentalScope, "units", StringComparison.OrdinalIgnoreCase);
                        if (isUnitsScope && !string.IsNullOrWhiteSpace(tenant.UnitNumber))
                        {
                            floorUnitId = await (from u in _context.Units
                                                 join f in _context.Floors on u.FloorId equals f.Id
                                                 where f.PropertyId == property.Id && u.UnitLabel == tenant.UnitNumber
                                                 select (Guid?)u.Id).FirstOrDefaultAsync();
                        }

                        var items = new List<CreateInvoiceItemDto>();
                        var elecRate = property.ElectricityPricePerUnit ?? 0m;
                        var waterRate = property.WaterPricePerUnit ?? 0m;

                        if (elecRate > 0m || waterRate > 0m)
                        {
                            var readingsQuery = _context.MeterReadings
                                .Where(mr => mr.PropertyId == property.Id && mr.ReadingDate >= monthStart && mr.ReadingDate < monthEnd);

                            readingsQuery = floorUnitId.HasValue ? readingsQuery.Where(mr => mr.FloorUnitId == floorUnitId.Value)
                                                                 : readingsQuery.Where(mr => mr.FloorUnitId == null);

                            var readings = await readingsQuery.ToListAsync();

                            var electricityUsage = readings
                                .Where(r => r.ReadingType == ReadingType.Electricity)
                                .Select(r => r.Usage ?? 0m)
                                .DefaultIfEmpty(0m)
                                .Sum();

                            var waterUsage = readings
                                .Where(r => r.ReadingType == ReadingType.Water)
                                .Select(r => r.Usage ?? 0m)
                                .DefaultIfEmpty(0m)
                                .Sum();

                            if (electricityUsage > 0m && elecRate > 0m)
                            {
                                items.Add(new CreateInvoiceItemDto
                                {
                                    Description = "Electricity",
                                    Quantity = (int)Math.Round(electricityUsage),
                                    UnitPrice = elecRate,
                                    Category = "Electricity"
                                });
                            }
                            if (waterUsage > 0m && waterRate > 0m)
                            {
                                items.Add(new CreateInvoiceItemDto
                                {
                                    Description = "Water",
                                    Quantity = (int)Math.Round(waterUsage),
                                    UnitPrice = waterRate,
                                    Category = "Water"
                                });
                            }
                        }

                        var createDto = new CreateInvoiceDto
                        {
                            PropertyId = tenant.PropertyId,
                            TenantId = tenant.Id,
                            IssuedBy = currentUserId,
                            IssueDate = monthStart,
                            DueDate = dueDate,
                            TotalAmount = 0m,
                            Notes = dto.Notes ?? $"Auto-generated for {monthStart:MMMM} {monthStart:yyyy}" + (isUnitsScope && !string.IsNullOrWhiteSpace(tenant.UnitNumber) ? $" — Unit {tenant.UnitNumber}" : string.Empty),
                            Items = items
                        };

                        var created = await CreateInvoiceAsync(createDto, currentUserId, clientIp);
                        if (!created.Success)
                        {
                            result.Failures.Add(new BulkCreateFailureDto { TenantId = tenant.Id, PropertyId = tenant.PropertyId, Error = created.Error ?? "Failed to create" });
                            result.FailedCount++;
                            continue;
                        }

                        result.Invoices.Add(created.Value!);
                        result.CreatedCount++;
                    }
                    catch (Exception exTenant)
                    {
                        _logger.LogWarning(exTenant, "Bulk create failed for tenant {TenantId}", tenant.Id);
                        result.Failures.Add(new BulkCreateFailureDto { TenantId = tenant.Id, PropertyId = tenant.PropertyId, Error = exTenant.Message });
                        result.FailedCount++;
                    }
                }

                return Result<BulkCreateResultDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during bulk invoice creation");
                return Result<BulkCreateResultDto>.Fail("An error occurred during bulk invoice creation", 500);
            }
        }
    }
}