using GharKhoj.Api.Middleware;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// Background service for performing periodic cleanup and maintenance tasks
    /// </summary>
    public class BackgroundCleanupService : BackgroundService
    {
        private readonly ILogger<BackgroundCleanupService> _logger;
        private readonly IServiceProvider _serviceProvider;
        private readonly TimeSpan _cleanupInterval;

        public BackgroundCleanupService(ILogger<BackgroundCleanupService> logger, IServiceProvider serviceProvider, IConfiguration configuration)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
            _cleanupInterval = TimeSpan.FromMinutes(configuration.GetValue<int>("BackgroundService:CleanupIntervalMinutes", 30));
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Background cleanup service started");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await PerformCleanupTasks();
                    await Task.Delay(_cleanupInterval, stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    // Expected when cancellation is requested
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred during background cleanup");
                    // Continue running even if cleanup fails
                    await Task.Delay(TimeSpan.FromMinutes(5), stoppingToken);
                }
            }

            _logger.LogInformation("Background cleanup service stopped");
        }

        private async Task PerformCleanupTasks()
        {
            _logger.LogDebug("Starting background cleanup tasks");

            // Clean up rate limiting data
            RateLimitingMiddleware.CleanupOldClients();
            _logger.LogDebug("Rate limiting cleanup completed");

            // Clean up old audit logs (optional - keep last 90 days)
            using var scope = _serviceProvider.CreateScope();
            var auditService = scope.ServiceProvider.GetRequiredService<IAuditService>();
            
            try
            {
                await CleanupOldAuditLogs(auditService);
                _logger.LogDebug("Audit logs cleanup completed");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during audit logs cleanup");
            }

            _logger.LogDebug("Background cleanup tasks completed");
        }

        private async Task CleanupOldAuditLogs(IAuditService auditService)
        {
            // This would require adding a cleanup method to IAuditService
            // For now, we'll just log that this feature could be implemented
            _logger.LogDebug("Audit logs cleanup would be performed here (feature not yet implemented)");
            
            // Future implementation could include:
            // - Delete audit logs older than X days
            // - Archive old logs to external storage
            // - Compress old log data
            
            await Task.CompletedTask;
        }

        public override async Task StopAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Background cleanup service is stopping");
            await base.StopAsync(stoppingToken);
        }
    }
}