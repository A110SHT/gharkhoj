using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Net;
using System.Diagnostics;

namespace GharKhoj.Api.Filters
{
    /// <summary>
    /// Global exception filter to handle unhandled exceptions consistently
    /// </summary>
    public class GlobalExceptionFilter : IExceptionFilter
    {
        private readonly ILogger<GlobalExceptionFilter> _logger;
        private readonly IWebHostEnvironment _environment;

        public GlobalExceptionFilter(ILogger<GlobalExceptionFilter> logger, IWebHostEnvironment environment)
        {
            _logger = logger;
            _environment = environment;
        }

        public void OnException(ExceptionContext context)
        {
            var exception = context.Exception;
            var request = context.HttpContext.Request;

            // Log the exception
            _logger.LogError(exception, 
                "Unhandled exception occurred. Request: {Method} {Path} {QueryString}",
                request.Method, 
                request.Path, 
                request.QueryString);

            // Determine the response based on exception type
            var response = CreateErrorResponse(exception);

            context.Result = new ObjectResult(response)
            {
                StatusCode = response.StatusCode
            };

            context.ExceptionHandled = true;
        }

        private ErrorResponse CreateErrorResponse(Exception exception)
        {
            return exception switch
            {
                ArgumentException or ArgumentNullException => new ErrorResponse
                {
                    StatusCode = (int)HttpStatusCode.BadRequest,
                    Message = "Invalid request parameters",
                    Details = _environment.IsDevelopment() ? exception.Message : null
                },
                UnauthorizedAccessException => new ErrorResponse
                {
                    StatusCode = (int)HttpStatusCode.Unauthorized,
                    Message = "Unauthorized access",
                    Details = _environment.IsDevelopment() ? exception.Message : null
                },
                KeyNotFoundException => new ErrorResponse
                {
                    StatusCode = (int)HttpStatusCode.NotFound,
                    Message = "Resource not found",
                    Details = _environment.IsDevelopment() ? exception.Message : null
                },
                InvalidOperationException => new ErrorResponse
                {
                    StatusCode = (int)HttpStatusCode.Conflict,
                    Message = "Operation cannot be completed",
                    Details = _environment.IsDevelopment() ? exception.Message : null
                },
                TimeoutException => new ErrorResponse
                {
                    StatusCode = (int)HttpStatusCode.RequestTimeout,
                    Message = "Request timeout",
                    Details = _environment.IsDevelopment() ? exception.Message : null
                },
                _ => new ErrorResponse
                {
                    StatusCode = (int)HttpStatusCode.InternalServerError,
                    Message = "An internal server error occurred",
                    Details = _environment.IsDevelopment() ? exception.Message : null,
                    StackTrace = _environment.IsDevelopment() ? exception.StackTrace : null
                }
            };
        }
    }

    /// <summary>
    /// Standard error response model
    /// </summary>
    public class ErrorResponse
    {
        public int StatusCode { get; set; }
        public string Message { get; set; } = string.Empty;
        public string? Details { get; set; }
        public string? StackTrace { get; set; }
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
        public string TraceId { get; set; } = Activity.Current?.Id ?? Guid.NewGuid().ToString();
    }
}