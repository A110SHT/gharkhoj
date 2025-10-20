using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using GharKhoj.Api.Services;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Controller for managing audit logs and system monitoring
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AuditController : ControllerBase
    {
        private readonly IAuditService _auditService;
        private readonly ILogger<AuditController> _logger;

        public AuditController(IAuditService auditService, ILogger<AuditController> logger)
        {
            _auditService = auditService;
            _logger = logger;
        }

        /// <summary>
        /// Get audit logs with filtering and pagination
        /// </summary>
        /// <param name="filter">Filter parameters for audit logs</param>
        /// <returns>Paginated audit logs</returns>
        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<AuditLogResult>> GetAuditLogs([FromQuery] AuditLogFilter filter)
        {
            try
            {
                var result = await _auditService.GetAuditLogsAsync(filter);
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving audit logs");
                return StatusCode(500, new { message = "An error occurred while retrieving audit logs" });
            }
        }

        /// <summary>
        /// Get audit logs for the current user
        /// </summary>
        /// <param name="pageNumber">Page number (default: 1)</param>
        /// <param name="pageSize">Page size (default: 20)</param>
        /// <returns>User's audit logs</returns>
        [HttpGet("my-activity")]
        public async Task<ActionResult<AuditLogResult>> GetMyAuditLogs(
            [FromQuery] int pageNumber = 1, 
            [FromQuery] int pageSize = 20)
        {
            try
            {
                var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (!Guid.TryParse(userIdClaim, out var userId))
                {
                    return Unauthorized(new { message = "Invalid user token" });
                }

                var filter = new AuditLogFilter
                {
                    UserId = userId,
                    PageNumber = pageNumber,
                    PageSize = Math.Min(pageSize, 100) // Limit page size to 100
                };

                var result = await _auditService.GetAuditLogsAsync(filter);
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user audit logs");
                return StatusCode(500, new { message = "An error occurred while retrieving your activity logs" });
            }
        }

        /// <summary>
        /// Get audit logs for a specific property (Admin or Property Owner only)
        /// </summary>
        /// <param name="propertyId">Property ID</param>
        /// <param name="pageNumber">Page number (default: 1)</param>
        /// <param name="pageSize">Page size (default: 20)</param>
        /// <returns>Property audit logs</returns>
        [HttpGet("property/{propertyId:guid}")]
        [Authorize(Roles = "Admin,Landlord")]
        public async Task<ActionResult<AuditLogResult>> GetPropertyAuditLogs(
            Guid propertyId,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 20)
        {
            try
            {
                // TODO: Add authorization check to ensure user owns the property or is admin
                
                var filter = new AuditLogFilter
                {
                    EventType = "Property",
                    PageNumber = pageNumber,
                    PageSize = Math.Min(pageSize, 100)
                };

                var result = await _auditService.GetAuditLogsAsync(filter);
                
                // Filter results to only include logs related to the specific property
                result.Logs = result.Logs.Where(log => log.EntityId == propertyId).ToList();
                result.TotalCount = result.Logs.Count;

                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving property audit logs for property {PropertyId}", propertyId);
                return StatusCode(500, new { message = "An error occurred while retrieving property audit logs" });
            }
        }

        /// <summary>
        /// Get system audit logs (Admin only)
        /// </summary>
        /// <param name="eventType">Event type filter</param>
        /// <param name="startDate">Start date filter</param>
        /// <param name="endDate">End date filter</param>
        /// <param name="pageNumber">Page number (default: 1)</param>
        /// <param name="pageSize">Page size (default: 50)</param>
        /// <returns>System audit logs</returns>
        [HttpGet("system")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<AuditLogResult>> GetSystemAuditLogs(
            [FromQuery] string? eventType = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 50)
        {
            try
            {
                var filter = new AuditLogFilter
                {
                    EventType = eventType ?? "System",
                    StartDate = startDate,
                    EndDate = endDate,
                    PageNumber = pageNumber,
                    PageSize = Math.Min(pageSize, 100)
                };

                var result = await _auditService.GetAuditLogsAsync(filter);
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving system audit logs");
                return StatusCode(500, new { message = "An error occurred while retrieving system audit logs" });
            }
        }

        /// <summary>
        /// Get authentication audit logs (Admin only)
        /// </summary>
        /// <param name="success">Filter by success status</param>
        /// <param name="startDate">Start date filter</param>
        /// <param name="endDate">End date filter</param>
        /// <param name="pageNumber">Page number (default: 1)</param>
        /// <param name="pageSize">Page size (default: 50)</param>
        /// <returns>Authentication audit logs</returns>
        [HttpGet("authentication")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<AuditLogResult>> GetAuthenticationAuditLogs(
            [FromQuery] bool? success = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 50)
        {
            try
            {
                var filter = new AuditLogFilter
                {
                    EventType = "Authentication",
                    Success = success,
                    StartDate = startDate,
                    EndDate = endDate,
                    PageNumber = pageNumber,
                    PageSize = Math.Min(pageSize, 100)
                };

                var result = await _auditService.GetAuditLogsAsync(filter);
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving authentication audit logs");
                return StatusCode(500, new { message = "An error occurred while retrieving authentication audit logs" });
            }
        }

        /// <summary>
        /// Get audit statistics (Admin only)
        /// </summary>
        /// <param name="days">Number of days to look back (default: 30)</param>
        /// <returns>Audit statistics</returns>
        [HttpGet("statistics")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetAuditStatistics([FromQuery] int days = 30)
        {
            try
            {
                var startDate = DateTime.UtcNow.AddDays(-days);
                
                var filter = new AuditLogFilter
                {
                    StartDate = startDate,
                    PageSize = int.MaxValue // Get all records for statistics
                };

                var result = await _auditService.GetAuditLogsAsync(filter);
                
                var statistics = new
                {
                    TotalEvents = result.TotalCount,
                    SuccessfulEvents = result.Logs.Count(l => l.Success),
                    FailedEvents = result.Logs.Count(l => !l.Success),
                    EventsByType = result.Logs
                        .GroupBy(l => l.EventType)
                        .Select(g => new { EventType = g.Key, Count = g.Count() })
                        .OrderByDescending(x => x.Count),
                    EventsByDay = result.Logs
                        .GroupBy(l => l.CreatedAt.Date)
                        .Select(g => new { Date = g.Key, Count = g.Count() })
                        .OrderBy(x => x.Date),
                    TopUsers = result.Logs
                        .Where(l => l.UserId.HasValue)
                        .GroupBy(l => l.UserId)
                        .Select(g => new { 
                            UserId = g.Key, 
                            UserEmail = g.First().User?.Email ?? "Unknown",
                            Count = g.Count() 
                        })
                        .OrderByDescending(x => x.Count)
                        .Take(10),
                    Period = new { StartDate = startDate, EndDate = DateTime.UtcNow, Days = days }
                };

                return Ok(statistics);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving audit statistics");
                return StatusCode(500, new { message = "An error occurred while retrieving audit statistics" });
            }
        }
    }
}