using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace GharKhoj.Api.Services
{
    public class TenantLinkService : ITenantLinkService
    {
        private readonly GharKhojDbContext _db;
        private readonly IEmailService _email;
        private readonly ISmsService _sms;
        private readonly IAuditService _audit;
        private readonly ILogger<TenantLinkService> _logger;
        private readonly IConfiguration _config;

        public TenantLinkService(GharKhojDbContext db, IEmailService email, ISmsService sms, IAuditService audit, ILogger<TenantLinkService> logger, IConfiguration config)
        {
            _db = db;
            _email = email;
            _sms = sms;
            _audit = audit;
            _logger = logger;
            _config = config;
        }

        public async Task<TenantLinkRequest> CreateLinkRequestAsync(Guid inviterUserId, Guid propertyId, string? email, string? phone, string? message, string? unitNumber)
        {
            var token = GenerateVerificationToken();
            var expiryMinutes = int.Parse(_config["TenantLink:TokenExpiryMinutes"] ?? "1440"); // default 24h
            var request = new TenantLinkRequest
            {
                Id = Guid.NewGuid(),
                PropertyId = propertyId,
                InviterUserId = inviterUserId,
                InviteeEmail = email,
                InviteePhone = phone,
                Token = token,
                TokenExpiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes),
                Status = "pending",
                Message = message,
                UnitNumber = unitNumber,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _db.TenantLinkRequests.Add(request);
            await _db.SaveChangesAsync();

            var additionalDataCreate = JsonSerializer.Serialize(new { requestId = request.Id, propertyId, inviterUserId, email, phone });
            await _audit.LogSystemEventAsync("TenantLink.CreateRequest", "Tenant link request created", additionalDataCreate);

            return request;
        }

        public async Task<bool> SendInvitationAsync(TenantLinkRequest request)
        {
            var baseUrl = _config["Client:BaseUrl"] ?? _config["Frontend:BaseUrl"] ?? "http://localhost:5173";
            var verifyUrl = $"{baseUrl}/tenant-link/verify?token={Uri.EscapeDataString(request.Token)}";
            var subject = "Property Link Invitation";
            // Load property details to enrich email content
            var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == request.PropertyId);
            var title = property?.Title ?? $"Property {request.PropertyId}";
            var addressParts = new[] { property?.Address, property?.City, property?.State, property?.ZipCode, property?.Country }
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .ToArray();
            var address = string.Join(", ", addressParts);

            var msgSection = string.IsNullOrWhiteSpace(request.Message) ? string.Empty : $"<p><strong>Message:</strong> {System.Net.WebUtility.HtmlEncode(request.Message)}</p>";

            var body = $@"<p>Owner or Agent wants to link you to the following property:</p>
                           <p><strong>{System.Net.WebUtility.HtmlEncode(title)}</strong></p>
                           {(string.IsNullOrWhiteSpace(address) ? string.Empty : $"<p>{System.Net.WebUtility.HtmlEncode(address)}</p>")}
                           {msgSection}
                           <p><a href=""{verifyUrl}"">Click here to confirm</a></p>";

            var emailSent = true;
            var smsSent = true;

            if (!string.IsNullOrWhiteSpace(request.InviteeEmail))
            {
                emailSent = await _email.SendGenericEmailAsync(request.InviteeEmail!, subject, body);
            }
            if (!string.IsNullOrWhiteSpace(request.InviteePhone))
            {
                var smsMessage = $"Owner/Agent requests to link you to a property. Verify: {verifyUrl}";
                smsSent = await _sms.SendGenericSmsAsync(request.InviteePhone!, smsMessage);
            }

            var additionalDataSend = JsonSerializer.Serialize(new { requestId = request.Id, inviterUserId = request.InviterUserId, emailSent, smsSent });
            await _audit.LogSystemEventAsync("TenantLink.SendInvitation", "Tenant link invitation sent", additionalDataSend);
            return emailSent && smsSent;
        }

        public Task<TenantLinkRequest?> GetByTokenAsync(string token)
        {
            return _db.TenantLinkRequests.FirstOrDefaultAsync(r => r.Token == token);
        }

        public async Task<bool> AcceptAsync(string token, Guid inviteeUserId)
        {
            var request = await _db.TenantLinkRequests
                .Include(r => r.Property)
                .FirstOrDefaultAsync(r => r.Token == token);
            if (request == null)
            {
                _logger.LogWarning("AcceptAsync failed: request not found for token {Token}", token);
                return false;
            }

            // Must be pending
            if (!string.Equals(request.Status, "pending", StringComparison.OrdinalIgnoreCase))
            {
                _logger.LogWarning("AcceptAsync blocked: request {RequestId} status is {Status}", request.Id, request.Status);
                return false;
            }

            // Expiry check
            if (request.TokenExpiresAt < DateTime.UtcNow)
            {
                request.Status = "expired";
                request.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
                _logger.LogInformation("AcceptAsync: request {RequestId} expired at {ExpiresAt}", request.Id, request.TokenExpiresAt);
                return false;
            }

            // Validate invitee user exists
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == inviteeUserId);
            if (user == null)
            {
                _logger.LogWarning("AcceptAsync failed: invitee user {InviteeUserId} not found", inviteeUserId);
                return false;
            }

            // Enforce that the accepting user matches the invitee contact if provided
            if (!string.IsNullOrWhiteSpace(request.InviteeEmail))
            {
                if (!string.Equals(request.InviteeEmail, user.Email, StringComparison.OrdinalIgnoreCase))
                {
                    _logger.LogWarning(
                        "AcceptAsync mismatch: token {Token} expected email {ExpectedEmail} but user {UserId} has {ActualEmail}",
                        token, request.InviteeEmail, user.Id, user.Email);
                    return false;
                }
            }

            if (!string.IsNullOrWhiteSpace(request.InviteePhone))
            {
                var reqPhone = NormalizePhone(request.InviteePhone);
                var userPhone = NormalizePhone(user.Phone);
                if (!string.IsNullOrEmpty(reqPhone) && !string.IsNullOrEmpty(userPhone) && !string.Equals(reqPhone, userPhone, StringComparison.OrdinalIgnoreCase))
                {
                    _logger.LogWarning(
                        "AcceptAsync mismatch: token {Token} expected phone {ExpectedPhone} but user {UserId} has {ActualPhone}",
                        token, reqPhone, user.Id, userPhone);
                    return false;
                }
            }

            // Prevent inviter/owner self-accepting
            if (request.InviterUserId == inviteeUserId || request.Property.OwnerId == inviteeUserId)
            {
                _logger.LogWarning("AcceptAsync blocked: inviter/owner {InviteeUserId} cannot accept their own invite for {RequestId}", inviteeUserId, request.Id);
                return false;
            }

            // Prevent cross-accept if already associated to another user
            if (request.InviteeUserId.HasValue && request.InviteeUserId.Value != inviteeUserId)
            {
                _logger.LogWarning("AcceptAsync blocked: request {RequestId} already associated with user {ExistingInvitee}", request.Id, request.InviteeUserId.Value);
                return false;
            }

            // Mark verified and link invitee
            request.Status = "verified";
            request.InviteeUserId = inviteeUserId;
            request.AcceptedAt = DateTime.UtcNow;
            request.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            // Create Tenant relationship if not already existing
            var existingTenant = await _db.Tenants.FirstOrDefaultAsync(t => t.PropertyId == request.PropertyId && t.UserId == inviteeUserId);

            // Enforce full-house single active tenant rule on accept
            if (string.Equals(request.Property.RentalScope, "full_house", StringComparison.OrdinalIgnoreCase))
            {
                var hasActiveTenant = await _db.Tenants.AnyAsync(t => t.PropertyId == request.PropertyId && (t.Status ?? string.Empty).ToLower() == "active");
                if (hasActiveTenant && existingTenant == null)
                {
                    _logger.LogWarning("AcceptAsync blocked: full-house property {PropertyId} already has an active tenant", request.PropertyId);
                    return false;
                }
            }

            if (existingTenant == null)
            {
                var tenant = new Tenant
                {
                    Id = Guid.NewGuid(),
                    PropertyId = request.PropertyId,
                    UserId = inviteeUserId,
                    Name = user.FullName ?? string.Empty,
                    Email = user.Email ?? string.Empty,
                    Phone = user.Phone,
                    Status = "active",
                    UnitNumber = request.UnitNumber,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                // If property scope is units and a unit number is provided, set rent/deposit from unit
                if (string.Equals(request.Property.RentalScope, "units", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(request.UnitNumber))
                {
                    var unit = await _db.Units
                        .Include(u => u.Floor)
                        .FirstOrDefaultAsync(u => u.UnitLabel == request.UnitNumber && u.Floor.PropertyId == request.PropertyId);
                    if (unit != null)
                    {
                        tenant.MonthlyRent = unit.Rent;
                        tenant.SecurityDeposit = unit.SecurityDeposit;
                    }
                }
                else if (string.Equals(request.Property.RentalScope, "full_house", StringComparison.OrdinalIgnoreCase))
                {
                    // Fallback for full-house scope: use property price as monthly rent
                    tenant.MonthlyRent = request.Property.Price;
                }
                _db.Tenants.Add(tenant);
                await _db.SaveChangesAsync();

                var additionalDataAccept = JsonSerializer.Serialize(new { requestId = request.Id, inviteeUserId, tenantId = tenant.Id });
                await _audit.LogSystemEventAsync("TenantLink.Accept", "Tenant link request accepted", additionalDataAccept);

                // Auto-create initial rent usage if MonthlyRent is available and no active record exists
                if (tenant.MonthlyRent.HasValue && tenant.MonthlyRent.Value > 0)
                {
                    var hasActiveRent = await _db.UsageHistories.AnyAsync(uh =>
                        uh.PropertyId == tenant.PropertyId &&
                        uh.TenantId == tenant.Id &&
                        uh.ChargeType == ChargeType.Other &&
                        uh.IsActive);

                    if (!hasActiveRent)
                    {
                        var effectiveFrom = tenant.LeaseStartDate ?? DateTime.UtcNow;
                        var rentUsage = new UsageHistory
                        {
                            Id = Guid.NewGuid(),
                            PropertyId = tenant.PropertyId,
                            TenantId = tenant.Id,
                            ChargeType = ChargeType.Other, // Represent monthly rent under 'Other'
                            Amount = tenant.MonthlyRent.Value,
                            UsageDate = DateTime.UtcNow,
                            EffectiveFrom = effectiveFrom,
                            Unit = "month",
                            Quantity = 1,
                            Description = "Monthly Rent",
                            IsActive = true,
                            CreatedAt = DateTime.UtcNow
                        };
                        _db.UsageHistories.Add(rentUsage);
                        await _db.SaveChangesAsync();
                        await _audit.LogSystemEventAsync("UsageHistory.Create", "Auto-created initial rent usage on link accept", JsonSerializer.Serialize(new { tenantId = tenant.Id, propertyId = tenant.PropertyId, chargeType = "Other", amount = tenant.MonthlyRent.Value, effectiveFrom }));
                    }
                }
            }
            else
            {
                var additionalDataAccept = JsonSerializer.Serialize(new { requestId = request.Id, inviteeUserId, tenantId = existingTenant.Id, alreadyLinked = true });
                await _audit.LogSystemEventAsync("TenantLink.Accept", "Tenant link request accepted (already linked)", additionalDataAccept);

                // Auto-create initial rent usage for existing tenant if not present
                if (existingTenant.MonthlyRent.HasValue && existingTenant.MonthlyRent.Value > 0)
                {
                    var hasActiveRent = await _db.UsageHistories.AnyAsync(uh =>
                        uh.PropertyId == existingTenant.PropertyId &&
                        uh.TenantId == existingTenant.Id &&
                        uh.ChargeType == ChargeType.Other &&
                        uh.IsActive);

                    if (!hasActiveRent)
                    {
                        var effectiveFrom = existingTenant.LeaseStartDate ?? DateTime.UtcNow;
                        var rentUsage = new UsageHistory
                        {
                            Id = Guid.NewGuid(),
                            PropertyId = existingTenant.PropertyId,
                            TenantId = existingTenant.Id,
                            ChargeType = ChargeType.Other,
                            Amount = existingTenant.MonthlyRent.Value,
                            UsageDate = DateTime.UtcNow,
                            EffectiveFrom = effectiveFrom,
                            Unit = "month",
                            Quantity = 1,
                            Description = "Monthly Rent",
                            IsActive = true,
                            CreatedAt = DateTime.UtcNow
                        };
                        _db.UsageHistories.Add(rentUsage);
                        await _db.SaveChangesAsync();
                        await _audit.LogSystemEventAsync("UsageHistory.Create", "Auto-created initial rent usage on link accept (existing tenant)", JsonSerializer.Serialize(new { tenantId = existingTenant.Id, propertyId = existingTenant.PropertyId, chargeType = "Other", amount = existingTenant.MonthlyRent.Value, effectiveFrom }));
                    }
                }
            }

            return true;
        }

        public async Task<bool> RejectAsync(string token, Guid? inviteeUserId)
        {
            var request = await _db.TenantLinkRequests.FirstOrDefaultAsync(r => r.Token == token);
            if (request == null) return false;

            request.Status = "rejected";
            request.InviteeUserId = inviteeUserId;
            request.RejectedAt = DateTime.UtcNow;
            request.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            var additionalDataReject = JsonSerializer.Serialize(new { requestId = request.Id, inviteeUserId });
            await _audit.LogSystemEventAsync("TenantLink.Reject", "Tenant link request rejected", additionalDataReject);
            return true;
        }

        public async Task<IEnumerable<TenantLinkRequest>> GetForPropertyAsync(Guid propertyId)
        {
            return await _db.TenantLinkRequests.Where(r => r.PropertyId == propertyId).OrderByDescending(r => r.CreatedAt).ToListAsync();
        }

        // Orchestration methods to keep controllers thin
        public async Task<TenantLinkInitiateResult> InitiateLinkAsync(Guid inviterUserId, Guid propertyId, string? email, string? phone, string? message, string? unitNumber)
        {
            var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == propertyId);
            if (property == null)
            {
                return new TenantLinkInitiateResult { Success = false, StatusCode = 404, Error = "Property not found" };
            }
            if (property.OwnerId != inviterUserId)
            {
                return new TenantLinkInitiateResult { Success = false, StatusCode = 403, Error = "Forbidden" };
            }

            // If property is unit-scoped, require a unit number
            if (string.Equals(property.RentalScope, "units", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(unitNumber))
            {
                return new TenantLinkInitiateResult { Success = false, StatusCode = 400, Error = "Unit number is required for unit-scoped properties" };
            }

            var request = await CreateLinkRequestAsync(inviterUserId, propertyId, email, phone, message, unitNumber);
            var sent = await SendInvitationAsync(request);
            return new TenantLinkInitiateResult
            {
                Success = true,
                StatusCode = sent ? 201 : 200,
                Token = request.Token,
                RequestId = request.Id
            };
        }

        public async Task<TenantLinkVerifyResult> VerifyAsync(string token, bool accept, Guid inviteeUserId)
        {
            var existing = await GetByTokenAsync(token);
            if (existing == null)
            {
                return new TenantLinkVerifyResult { Success = false, StatusCode = 404, Error = "Invalid token" };
            }

            if (accept)
            {
                if (inviteeUserId == Guid.Empty)
                {
                    return new TenantLinkVerifyResult { Success = false, StatusCode = 401, Error = "Unauthorized" };
                }
                var acceptResult = await AcceptAndProvisionAsync(token, inviteeUserId);
                return acceptResult.ok
                    ? new TenantLinkVerifyResult { Success = true, StatusCode = 200, Warnings = acceptResult.warnings }
                    : new TenantLinkVerifyResult { Success = false, StatusCode = 400, Error = "Unable to accept invitation" };
            }
            else
            {
                var ok = await RejectAsync(token, inviteeUserId == Guid.Empty ? null : inviteeUserId);
                return ok
                    ? new TenantLinkVerifyResult { Success = true, StatusCode = 200 }
                    : new TenantLinkVerifyResult { Success = false, StatusCode = 400, Error = "Unable to reject invitation" };
            }
        }

        public async Task<TenantLinkListResult> GetForPropertyAuthorizedAsync(Guid propertyId, Guid requesterUserId)
        {
            var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == propertyId);
            if (property == null)
            {
                return new TenantLinkListResult { Success = false, StatusCode = 404, Error = "Property not found" };
            }
            if (property.OwnerId != requesterUserId)
            {
                return new TenantLinkListResult { Success = false, StatusCode = 403, Error = "Forbidden" };
            }

            var items = await GetForPropertyAsync(propertyId);
            return new TenantLinkListResult { Success = true, StatusCode = 200, Items = items };
        }

        public async Task<TenantLinkSummaryResult> GetForPropertySummaryAuthorizedAsync(Guid propertyId, Guid requesterUserId)
        {
            var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == propertyId);
            if (property == null)
            {
                return new TenantLinkSummaryResult { Success = false, StatusCode = 404, Error = "Property not found" };
            }
            if (property.OwnerId != requesterUserId)
            {
                return new TenantLinkSummaryResult { Success = false, StatusCode = 403, Error = "Forbidden" };
            }

            var items = await _db.TenantLinkRequests
                .Where(r => r.PropertyId == propertyId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new TenantLinkSummaryDto
                {
                    Id = r.Id,
                    PropertyId = r.PropertyId,
                    InviterUserId = r.InviterUserId,
                    InviteeEmail = r.InviteeEmail,
                    InviteePhone = r.InviteePhone,
                    Status = r.Status,
                    TokenExpiresAt = r.TokenExpiresAt,
                    CreatedAt = r.CreatedAt,
                    AcceptedAt = r.AcceptedAt,
                    RejectedAt = r.RejectedAt
                })
                .ToListAsync();

            return new TenantLinkSummaryResult { Success = true, StatusCode = 200, Items = items };
        }

        public async Task<Result<IEnumerable<TenantLinkSummaryDto>>> GetForPropertySummaryAsync(Guid propertyId, Guid requesterUserId)
        {
            var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == propertyId);
            if (property == null)
            {
                return Result<IEnumerable<TenantLinkSummaryDto>>.Fail("Property not found", 404);
            }
            if (property.OwnerId != requesterUserId)
            {
                return Result<IEnumerable<TenantLinkSummaryDto>>.Fail("Forbidden", 403);
            }

            var items = await _db.TenantLinkRequests
                .Where(r => r.PropertyId == propertyId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new TenantLinkSummaryDto
                {
                    Id = r.Id,
                    PropertyId = r.PropertyId,
                    InviterUserId = r.InviterUserId,
                    InviteeEmail = r.InviteeEmail,
                    InviteePhone = r.InviteePhone,
                    Status = r.Status,
                    TokenExpiresAt = r.TokenExpiresAt,
                    CreatedAt = r.CreatedAt,
                    AcceptedAt = r.AcceptedAt,
                    RejectedAt = r.RejectedAt
                })
                .ToListAsync();

            return Result<IEnumerable<TenantLinkSummaryDto>>.Ok(items, 200);
        }

        public async Task<Result<object>> VerifyActionAsync(string token, bool accept, Guid inviteeUserId)
        {
            var svc = await VerifyAsync(token, accept, inviteeUserId);
            if (!svc.Success)
            {
                return Result<object>.Fail(svc.Error ?? "Verification failed", svc.StatusCode);
            }
            return Result<object>.Ok(new { success = true, warnings = svc.Warnings }, svc.StatusCode);
        }

        public async Task<Result<object>> InitiateActionAsync(Guid inviterUserId, Guid propertyId, string? email, string? phone, string? message, string? unitNumber)
        {
            var svc = await InitiateLinkAsync(inviterUserId, propertyId, email, phone, message, unitNumber);
            if (!svc.Success)
            {
                return Result<object>.Fail(svc.Error ?? "Unable to initiate", svc.StatusCode);
            }
            var payload = new { success = true, token = svc.Token, requestId = svc.RequestId };
            return Result<object>.Ok(payload, svc.StatusCode);
        }

        private async Task<(bool ok, List<string> warnings)> AcceptAndProvisionAsync(string token, Guid inviteeUserId)
        {
            var warnings = new List<string>();

            var request = await _db.TenantLinkRequests
                .Include(r => r.Property)
                .FirstOrDefaultAsync(r => r.Token == token);
            if (request == null)
            {
                _logger.LogWarning("AcceptAsync failed: request not found for token {Token}", token);
                return (false, warnings);
            }

            if (!string.Equals(request.Status, "pending", StringComparison.OrdinalIgnoreCase))
            {
                _logger.LogWarning("AcceptAsync blocked: request {RequestId} status is {Status}", request.Id, request.Status);
                return (false, warnings);
            }

            if (request.TokenExpiresAt < DateTime.UtcNow)
            {
                request.Status = "expired";
                request.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
                _logger.LogInformation("AcceptAsync: request {RequestId} expired at {ExpiresAt}", request.Id, request.TokenExpiresAt);
                return (false, warnings);
            }

            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == inviteeUserId);
            if (user == null)
            {
                _logger.LogWarning("AcceptAsync failed: invitee user {InviteeUserId} not found", inviteeUserId);
                return (false, warnings);
            }

            if (!string.IsNullOrWhiteSpace(request.InviteeEmail))
            {
                if (!string.Equals(request.InviteeEmail, user.Email, StringComparison.OrdinalIgnoreCase))
                {
                    _logger.LogWarning(
                        "AcceptAsync mismatch: token {Token} expected email {ExpectedEmail} but user {UserId} has {ActualEmail}",
                        token, request.InviteeEmail, user.Id, user.Email);
                    return (false, warnings);
                }
            }

            if (!string.IsNullOrWhiteSpace(request.InviteePhone))
            {
                var reqPhone = NormalizePhone(request.InviteePhone);
                var userPhone = NormalizePhone(user.Phone);
                if (!string.IsNullOrEmpty(reqPhone) && !string.IsNullOrEmpty(userPhone) && !string.Equals(reqPhone, userPhone, StringComparison.OrdinalIgnoreCase))
                {
                    _logger.LogWarning(
                        "AcceptAsync mismatch: token {Token} expected phone {ExpectedPhone} but user {UserId} has {ActualPhone}",
                        token, reqPhone, user.Id, userPhone);
                    return (false, warnings);
                }
            }

            if (request.InviterUserId == inviteeUserId || request.Property.OwnerId == inviteeUserId)
            {
                _logger.LogWarning("AcceptAsync blocked: inviter/owner {InviteeUserId} cannot accept their own invite for {RequestId}", inviteeUserId, request.Id);
                return (false, warnings);
            }

            if (request.InviteeUserId.HasValue && request.InviteeUserId.Value != inviteeUserId)
            {
                _logger.LogWarning("AcceptAsync blocked: request {RequestId} already associated with user {ExistingInvitee}", request.Id, request.InviteeUserId.Value);
                return (false, warnings);
            }

            request.Status = "verified";
            request.InviteeUserId = inviteeUserId;
            request.AcceptedAt = DateTime.UtcNow;
            request.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            var existingTenant = await _db.Tenants.FirstOrDefaultAsync(t => t.PropertyId == request.PropertyId && t.UserId == inviteeUserId);
            if (existingTenant == null)
            {
                var property = await _db.Properties.Include(f => f.Floors).FirstOrDefaultAsync(p => p.Id == request.PropertyId);

                var tenant = new Tenant
                {
                    Id = Guid.NewGuid(),
                    PropertyId = request.PropertyId,
                    UserId = inviteeUserId,
                    Name = user.FullName ?? string.Empty,
                    Email = user.Email ?? string.Empty,
                    Phone = user.Phone,
                    Status = "active",
                    UnitNumber = request.UnitNumber,
                    MonthlyRent= property.Price,
                   // SecurityDeposit = property.,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                if (string.Equals(request.Property.RentalScope, "units", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(request.UnitNumber))
                {
                    var unit = await _db.Units
                        .Include(u => u.Floor)
                        .FirstOrDefaultAsync(u => u.UnitLabel == request.UnitNumber && u.Floor.PropertyId == request.PropertyId);
                    if (unit != null)
                    {
                        tenant.MonthlyRent = unit.Rent;
                        tenant.SecurityDeposit = unit.SecurityDeposit;
                    }
                }
                _db.Tenants.Add(tenant);
                await _db.SaveChangesAsync();

                var additionalDataAccept = JsonSerializer.Serialize(new { requestId = request.Id, inviteeUserId, tenantId = tenant.Id });
                await _audit.LogSystemEventAsync("TenantLink.Accept", "Tenant link request accepted", additionalDataAccept);

                await ProvisionBaseUsageEntriesAsync(tenant, request.Property, warnings);
            }
            else
            {
                var additionalDataAccept = JsonSerializer.Serialize(new { requestId = request.Id, inviteeUserId, tenantId = existingTenant.Id, alreadyLinked = true });
                await _audit.LogSystemEventAsync("TenantLink.Accept", "Tenant link request accepted (already linked)", additionalDataAccept);

                var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == existingTenant.PropertyId);
                if (property != null)
                {
                    await ProvisionBaseUsageEntriesAsync(existingTenant, property, warnings);
                }
            }

            return (true, warnings);
        }

        private async Task ProvisionBaseUsageEntriesAsync(Tenant tenant, Property property, List<string> warnings)
        {
            var effectiveFrom = tenant.LeaseStartDate ?? DateTime.UtcNow;

            async Task UpsertAsync(ChargeType type, decimal amount, string? unit, string? description)
            {
                var existingActive = await _db.UsageHistories.FirstOrDefaultAsync(uh =>
                    uh.PropertyId == tenant.PropertyId &&
                    uh.TenantId == tenant.Id &&
                    uh.ChargeType == type &&
                    uh.IsActive);

                if (existingActive != null)
                {
                    existingActive.IsActive = false;
                    await _db.SaveChangesAsync();
                    var what = type == ChargeType.Other ? (existingActive.Description ?? "Other") : type.ToString();
                    warnings.Add($"Replaced existing {what} pricing effective {existingActive.EffectiveFrom:d}.");
                }

                var record = new UsageHistory
                {
                    Id = Guid.NewGuid(),
                    PropertyId = tenant.PropertyId,
                    TenantId = tenant.Id,
                    ChargeType = type,
                    Amount = amount,
                    UsageDate = DateTime.UtcNow,
                    EffectiveFrom = effectiveFrom,
                    Unit = unit,
                    Quantity = 1,
                    Description = description,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                _db.UsageHistories.Add(record);
                await _db.SaveChangesAsync();
                await _audit.LogSystemEventAsync("UsageHistory.Create", "Base usage provisioned on link accept", JsonSerializer.Serialize(new { tenantId = tenant.Id, propertyId = tenant.PropertyId, chargeType = type.ToString(), amount, effectiveFrom, unit, description }));
            }

            var rentAmount = tenant.MonthlyRent ?? 0m;
            await UpsertAsync(ChargeType.Other, rentAmount, "month", "Monthly Rent");

            var elecAmount = property.ElectricityPricePerUnit ?? 0m;
            await UpsertAsync(ChargeType.Electricity, elecAmount, "kWh", "Electricity Unit Price");

            var waterAmount = property.WaterPricePerUnit ?? 0m;
            await UpsertAsync(ChargeType.Water, waterAmount, "m3", "Water Unit Price");
        }

        private static string GenerateVerificationToken(int byteLength = 32)
        {
            var bytes = new byte[byteLength];
            RandomNumberGenerator.Fill(bytes);
            return Convert.ToBase64String(bytes)
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');
        }

        private static string NormalizePhone(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone)) return string.Empty;
            var sb = new StringBuilder(phone.Length);
            foreach (var ch in phone)
            {
                if (char.IsDigit(ch)) sb.Append(ch);
            }
            return sb.ToString();
        }
    }
}