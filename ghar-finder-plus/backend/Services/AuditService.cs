using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// Service for managing audit trails and comprehensive logging
    /// </summary>
    public class AuditService : IAuditService
    {
        private readonly GharKhojDbContext _context;
        private readonly ILogger<AuditService> _logger;

        public AuditService(GharKhojDbContext context, ILogger<AuditService> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Log user authentication events
        /// </summary>
        public async Task LogAuthenticationAsync(Guid userId, string action, string ipAddress, string userAgent, bool success, string? errorMessage = null)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = userId,
                    EventType = "Authentication",
                    Action = action,
                    EntityId = userId,
                    EntityType = "User",
                    Details = $"User {action.ToLower()} attempt",
                    IpAddress = ipAddress,
                    UserAgent = userAgent,
                    Success = success,
                    ErrorMessage = errorMessage,
                    CreatedAt = DateTime.UtcNow
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Authentication audit logged: {Action} for user {UserId}, Success: {Success}", 
                    action, userId, success);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log authentication audit for user {UserId}", userId);
            }
        }

        /// <summary>
        /// Log property-related actions
        /// </summary>
        public async Task LogPropertyActionAsync(Guid userId, Guid propertyId, string action, string details, string ipAddress)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = userId,
                    EventType = "Property",
                    Action = action,
                    EntityId = propertyId,
                    EntityType = "Property",
                    Details = details,
                    IpAddress = ipAddress,
                    Success = true,
                    CreatedAt = DateTime.UtcNow
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Property audit logged: {Action} on property {PropertyId} by user {UserId}", 
                    action, propertyId, userId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log property audit for property {PropertyId}", propertyId);
            }
        }

        /// <summary>
        /// Log user management actions
        /// </summary>
        public async Task LogUserActionAsync(Guid performedByUserId, Guid? targetUserId, string action, string details, string ipAddress)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = performedByUserId,
                    EventType = "UserManagement",
                    Action = action,
                    EntityId = targetUserId,
                    EntityType = "User",
                    Details = details,
                    IpAddress = ipAddress,
                    Success = true,
                    CreatedAt = DateTime.UtcNow
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();

                _logger.LogInformation("User management audit logged: {Action} on user {TargetUserId} by user {PerformedByUserId}", 
                    action, targetUserId, performedByUserId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log user management audit for action {Action}", action);
            }
        }

        /// <summary>
        /// Log system events
        /// </summary>
        public async Task LogSystemEventAsync(string eventType, string description, string? additionalData = null)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = null, // System events don't have a user
                    EventType = "System",
                    Action = eventType,
                    EntityId = null,
                    EntityType = "System",
                    Details = description,
                    AdditionalData = additionalData,
                    Success = true,
                    CreatedAt = DateTime.UtcNow
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();

                _logger.LogInformation("System audit logged: {EventType} - {Description}", eventType, description);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log system audit for event {EventType}", eventType);
            }
        }

        /// <summary>
        /// Get audit logs with filtering and pagination
        /// </summary>
        public async Task<AuditLogResult> GetAuditLogsAsync(AuditLogFilter filter)
        {
            try
            {
                var query = _context.AuditLogs
                    .Include(al => al.User)
                    .AsQueryable();

                // Apply filters
                if (filter.UserId.HasValue)
                {
                    query = query.Where(al => al.UserId == filter.UserId.Value);
                }

                if (!string.IsNullOrEmpty(filter.Action))
                {
                    query = query.Where(al => al.Action.Contains(filter.Action));
                }

                if (!string.IsNullOrEmpty(filter.EventType))
                {
                    query = query.Where(al => al.EventType == filter.EventType);
                }

                if (filter.StartDate.HasValue)
                {
                    query = query.Where(al => al.CreatedAt >= filter.StartDate.Value);
                }

                if (filter.EndDate.HasValue)
                {
                    query = query.Where(al => al.CreatedAt <= filter.EndDate.Value);
                }

                if (filter.Success.HasValue)
                {
                    query = query.Where(al => al.Success == filter.Success.Value);
                }

                // Get total count
                var totalCount = await query.CountAsync();

                // Apply pagination and ordering
                var logs = await query
                    .OrderByDescending(al => al.CreatedAt)
                    .Skip((filter.PageNumber - 1) * filter.PageSize)
                    .Take(filter.PageSize)
                    .ToListAsync();

                return new AuditLogResult
                {
                    Logs = logs,
                    TotalCount = totalCount,
                    PageNumber = filter.PageNumber,
                    PageSize = filter.PageSize
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to retrieve audit logs");
                return new AuditLogResult();
            }
        }

        /// <summary>
        /// Log failed actions with error details
        /// </summary>
        public async Task LogFailedActionAsync(Guid? userId, string eventType, string action, string errorMessage, string ipAddress, object? additionalData = null)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = userId,
                    EventType = eventType,
                    Action = action,
                    Details = $"Failed {action.ToLower()} attempt",
                    IpAddress = ipAddress,
                    Success = false,
                    ErrorMessage = errorMessage,
                    AdditionalData = additionalData != null ? JsonSerializer.Serialize(additionalData) : null,
                    CreatedAt = DateTime.UtcNow
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();

                _logger.LogWarning("Failed action audit logged: {Action} for user {UserId}, Error: {ErrorMessage}", 
                    action, userId, errorMessage);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log failed action audit");
            }
        }

        /// <summary>
        /// Log data access events for sensitive operations
        /// </summary>
        public async Task LogDataAccessAsync(Guid userId, string dataType, string operation, string details, string ipAddress)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = userId,
                    EventType = "DataAccess",
                    Action = operation,
                    EntityType = dataType,
                    Details = details,
                    IpAddress = ipAddress,
                    Success = true,
                    CreatedAt = DateTime.UtcNow
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Data access audit logged: {Operation} on {DataType} by user {UserId}", 
                    operation, dataType, userId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log data access audit");
            }
        }
    }
}