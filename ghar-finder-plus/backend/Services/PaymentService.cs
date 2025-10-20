using AutoMapper;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace GharKhoj.Api.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<PaymentService> _logger;
        private readonly IAuditService _auditService;
        private readonly IEmailService _emailService;

        public PaymentService(
            GharKhojDbContext context,
            IMapper mapper,
            ILogger<PaymentService> logger,
            IAuditService auditService,
            IEmailService emailService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _auditService = auditService;
            _emailService = emailService;
        }

        public async Task<Result<PaymentListDto>> GetPaymentsAsync(
            Guid? propertyId = null,
            Guid? tenantId = null,
            string? status = null,
            string? search = null,
            DateTime? fromDate = null,
            DateTime? toDate = null,
            int pageNumber = 1,
            int pageSize = 10,
            Guid? requesterUserId = null,
            string? ipAddress = null)
        {
            try
            {
                var query = _context.Payments
                    .Include(p => p.Invoice)!
                        .ThenInclude(i => i.Property)
                    .Include(p => p.Tenant)
                    .AsQueryable();

                if (propertyId.HasValue)
                {
                    query = query.Where(p => p.Invoice != null && p.Invoice.PropertyId == propertyId.Value);
                }

                if (tenantId.HasValue)
                {
                    query = query.Where(p => p.TenantId == tenantId.Value);
                }

                if (!string.IsNullOrWhiteSpace(status))
                {
                    query = query.Where(p => p.Status == status);
                }

                if (fromDate.HasValue)
                {
                    query = query.Where(p => p.PaymentDate >= fromDate.Value);
                }

                if (toDate.HasValue)
                {
                    query = query.Where(p => p.PaymentDate <= toDate.Value);
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var s = search.Trim().ToLower();
                    query = query.Where(p =>
                        (p.Invoice != null && p.Invoice.InvoiceNumber.ToLower().Contains(s)) ||
                        (p.Tenant != null && p.Tenant.Name != null && p.Tenant.Name.ToLower().Contains(s)) ||
                        (p.Invoice != null && p.Invoice.Property != null && p.Invoice.Property.Title.ToLower().Contains(s))
                    );
                }

                // Enforce role-based scoping
                if (requesterUserId.HasValue)
                {
                    var roles = await _context.UserRoles
                        .Where(ur => ur.UserId == requesterUserId.Value)
                        .Select(ur => ur.Role)
                        .ToListAsync();

                    var isTenant = roles.Any(r => string.Equals(r, "Tenant", StringComparison.OrdinalIgnoreCase));
                    var isLandlord = roles.Any(r => string.Equals(r, "Landlord", StringComparison.OrdinalIgnoreCase));
                    var isAdmin = roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase));

                    if (isTenant)
                    {
                        var myTenant = await _context.Tenants.FirstOrDefaultAsync(t => t.UserId == requesterUserId.Value);
                        if (myTenant != null)
                        {
                            query = query.Where(p => p.TenantId == myTenant.Id);
                        }
                        else
                        {
                            // No tenant record for this user; block results
                            query = query.Where(p => false);
                        }
                    }
                    else if (isLandlord && !isAdmin)
                    {
                        // Landlords can only see payments for properties they own
                        query = query.Where(p => p.Invoice != null && p.Invoice.Property != null && p.Invoice.Property.OwnerId == requesterUserId.Value);
                    }
                    // Admin sees all
                }

                var totalCount = await query.CountAsync();
                var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
                var items = await query
                    .OrderByDescending(p => p.PaymentDate)
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var dtoItems = _mapper.Map<List<PaymentDto>>(items);

                if (requesterUserId.HasValue)
                {
                    var details = $"page={pageNumber}, pageSize={pageSize}, search='{search}', status='{status}', propertyId={propertyId}, tenantId={tenantId}, fromDate={fromDate}, toDate={toDate}";
                    await _auditService.LogDataAccessAsync(requesterUserId.Value, "Payment", "List", details, ipAddress!);
                }

                var result = new PaymentListDto
                {
                    Payments = dtoItems,
                    TotalCount = totalCount,
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Result<PaymentListDto>.Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving payments");
                if (requesterUserId.HasValue)
                {
                    await _auditService.LogFailedActionAsync(requesterUserId.Value, "Payment", "List", ex.Message, ipAddress);
                }
                return Result<PaymentListDto>.Fail("An error occurred while retrieving payments", 500);
            }
        }

        public async Task<Result<PaymentDto>> CreatePaymentAsync(CreatePaymentDto dto, Guid requesterUserId, string? ipAddress = null)
        {
            try
            {
                if (dto.Amount <= 0)
                {
                    return Result<PaymentDto>.Fail("Amount must be greater than zero", 400);
                }

                var invoice = await _context.Invoices
                    .Include(i => i.Property)
                    .Include(i => i.Tenant)
                    .FirstOrDefaultAsync(i => i.Id == dto.InvoiceId);

                if (invoice == null)
                {
                    return Result<PaymentDto>.Fail("Invoice not found", 404);
                }

                if (invoice.TenantId != dto.TenantId)
                {
                    return Result<PaymentDto>.Fail("Tenant mismatch for invoice", 400);
                }

                // Enforce that tenants can only create payments for their own tenant record
                var roles = await _context.UserRoles
                    .Where(ur => ur.UserId == requesterUserId)
                    .Select(ur => ur.Role)
                    .ToListAsync();
                var isTenant = roles.Any(r => string.Equals(r, "Tenant", StringComparison.OrdinalIgnoreCase));
                var isAdmin = roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase));
                var isLandlord = roles.Any(r => string.Equals(r, "Landlord", StringComparison.OrdinalIgnoreCase));

                if (isTenant && !(isAdmin || isLandlord))
                {
                    var myTenant = await _context.Tenants.FirstOrDefaultAsync(t => t.UserId == requesterUserId);
                    if (myTenant == null || myTenant.Id != dto.TenantId)
                    {
                        await _auditService.LogFailedActionAsync(requesterUserId, "Payment", "Create", "Forbidden: Tenant cannot create payment for another tenant", ipAddress);
                        return Result<PaymentDto>.Fail("Forbidden: cannot create payments for other tenants", 403);
                    }
                }

                var tenant = await _context.Tenants.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == dto.TenantId);
                if (tenant == null)
                {
                    return Result<PaymentDto>.Fail("Tenant not found", 404);
                }

                var outstanding = invoice.TotalAmount - invoice.PaidAmount;
                if (outstanding <= 0)
                {
                    return Result<PaymentDto>.Fail("Invoice already fully paid", 400);
                }

                if (dto.Amount > outstanding)
                {
                    return Result<PaymentDto>.Fail("Payment amount exceeds outstanding balance", 400);
                }

                var payment = _mapper.Map<Payment>(dto);
                payment.Id = Guid.NewGuid();
                payment.Status = "completed";
                payment.CreatedAt = DateTime.UtcNow;

                // Persist payment
                _context.Payments.Add(payment);

                // Update invoice
                invoice.PaidAmount += dto.Amount;
                invoice.Status = invoice.PaidAmount >= invoice.TotalAmount ? "paid" : "partially_paid";
                invoice.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                var paymentDto = _mapper.Map<PaymentDto>(payment);

                await _auditService.LogUserActionAsync(requesterUserId, tenant.UserId, "CreatePayment", $"Payment {payment.Id} for invoice {invoice.InvoiceNumber}, Amount: {payment.Amount}", ipAddress!);

                // Send email notification if possible
                var recipientEmail = tenant.User?.Email ?? string.Empty;
                var recipientName = tenant.Name ?? (tenant.User?.FullName ?? "Tenant");
                if (!string.IsNullOrWhiteSpace(recipientEmail))
                {
                    try
                    {
                        await _emailService.SendPaymentConfirmationEmailAsync(recipientEmail, recipientName, paymentDto);
                    }
                    catch (Exception emailEx)
                    {
                        _logger.LogError(emailEx, "Failed sending payment confirmation email to {Email}", recipientEmail);
                    }
                }

                return Result<PaymentDto>.Ok(paymentDto, 201);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating payment for invoice {InvoiceId}", dto.InvoiceId);
                await _auditService.LogFailedActionAsync(requesterUserId, "Payment", "Create", ex.Message, ipAddress);
                return Result<PaymentDto>.Fail("An error occurred while creating the payment", 500);
            }
        }
    }
}