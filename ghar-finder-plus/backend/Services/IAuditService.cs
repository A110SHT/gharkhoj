using GharKhoj.Api.Models;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// Interface for audit service to track user actions and system events
    /// </summary>
    public interface IAuditService
    {
        /// <summary>
        /// Log user authentication events (login, logout, registration)
        /// </summary>
        Task LogAuthenticationAsync(Guid userId, string action, string ipAddress, string userAgent, bool success, string? errorMessage = null);

        /// <summary>
        /// Log property-related actions (create, update, delete, view)
        /// </summary>
        Task LogPropertyActionAsync(Guid userId, Guid propertyId, string action, string details, string ipAddress);

        /// <summary>
        /// Log user management actions (create, update, delete, role changes)
        /// </summary>
        Task LogUserActionAsync(Guid performedByUserId, Guid? targetUserId, string action, string details, string ipAddress);

        /// <summary>
        /// Log system events (startup, shutdown, configuration changes)
        /// </summary>
        Task LogSystemEventAsync(string eventType, string description, string? additionalData = null);

        /// <summary>
        /// Log failed actions with error details
        /// </summary>
        Task LogFailedActionAsync(Guid? userId, string eventType, string action, string errorMessage, string ipAddress, object? additionalData = null);

        /// <summary>
        /// Log data access events for sensitive operations
        /// </summary>
        Task LogDataAccessAsync(Guid userId, string dataType, string operation, string details, string ipAddress);

        /// <summary>
        /// Get audit logs with filtering and pagination
        /// </summary>
        Task<AuditLogResult> GetAuditLogsAsync(AuditLogFilter filter);
    }

    /// <summary>
    /// Filter for querying audit logs
    /// </summary>
    public class AuditLogFilter
    {
        public Guid? UserId { get; set; }
        public string? Action { get; set; }
        public string? EventType { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool? Success { get; set; }
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 50;
    }

    /// <summary>
    /// Result for audit log queries
    /// </summary>
    public class AuditLogResult
    {
        public List<AuditLog> Logs { get; set; } = new();
        public int TotalCount { get; set; }
        public int PageNumber { get; set; }
        public int PageSize { get; set; }
        public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    }
}