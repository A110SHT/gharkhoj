using GharKhoj.Api.Models;
using GharKhoj.Api.Utilities;
using System.Collections.Generic;

namespace GharKhoj.Api.Services
{
    // Service orchestration results to keep controllers thin
    public class TenantLinkInitiateResult
    {
        public bool Success { get; set; }
        public int StatusCode { get; set; }
        public string? Error { get; set; }
        public string? Token { get; set; }
        public Guid? RequestId { get; set; }
    }

    public class TenantLinkVerifyResult
    {
        public bool Success { get; set; }
        public int StatusCode { get; set; }
        public string? Error { get; set; }
        public List<string>? Warnings { get; set; }
    }

    public class TenantLinkListResult
    {
        public bool Success { get; set; }
        public int StatusCode { get; set; }
        public string? Error { get; set; }
        public IEnumerable<TenantLinkRequest>? Items { get; set; }
    }

    // Summary DTO and result for controller-friendly payloads
    public class TenantLinkSummaryDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public Guid InviterUserId { get; set; }
        public string? InviteeEmail { get; set; }
        public string? InviteePhone { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? TokenExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? AcceptedAt { get; set; }
        public DateTime? RejectedAt { get; set; }
    }

    public class TenantLinkSummaryResult
    {
        public bool Success { get; set; }
        public int StatusCode { get; set; }
        public string? Error { get; set; }
        public IEnumerable<TenantLinkSummaryDto>? Items { get; set; }
    }

    public interface ITenantLinkService
    {
        Task<TenantLinkRequest> CreateLinkRequestAsync(Guid inviterUserId, Guid propertyId, string? email, string? phone, string? message, string? unitNumber);
        Task<bool> SendInvitationAsync(TenantLinkRequest request);
        Task<TenantLinkRequest?> GetByTokenAsync(string token);
        Task<bool> AcceptAsync(string token, Guid inviteeUserId);
        Task<bool> RejectAsync(string token, Guid? inviteeUserId);
        Task<IEnumerable<TenantLinkRequest>> GetForPropertyAsync(Guid propertyId);

        // Orchestration methods with validation & status codes
        Task<TenantLinkInitiateResult> InitiateLinkAsync(Guid inviterUserId, Guid propertyId, string? email, string? phone, string? message, string? unitNumber);
        Task<TenantLinkVerifyResult> VerifyAsync(string token, bool accept, Guid inviteeUserId);
        Task<TenantLinkListResult> GetForPropertyAuthorizedAsync(Guid propertyId, Guid requesterUserId);
        Task<TenantLinkSummaryResult> GetForPropertySummaryAuthorizedAsync(Guid propertyId, Guid requesterUserId);
        Task<Result<IEnumerable<TenantLinkSummaryDto>>> GetForPropertySummaryAsync(Guid propertyId, Guid requesterUserId);
        Task<Result<object>> VerifyActionAsync(string token, bool accept, Guid inviteeUserId);
        Task<Result<object>> InitiateActionAsync(Guid inviterUserId, Guid propertyId, string? email, string? phone, string? message, string? unitNumber);
    }
}