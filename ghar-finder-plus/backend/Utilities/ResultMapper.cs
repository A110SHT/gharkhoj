using Microsoft.AspNetCore.Mvc;

namespace GharKhoj.Api.Utilities
{
    /// <summary>
    /// Helper utilities to map service results to standardized ActionResult responses.
    /// Keeps controllers thin and devoid of business logic.
    /// </summary>
    public static class ResultMapper
    {
        /// <summary>
        /// Map a result object to an ActionResult using its StatusCode.
        /// </summary>
        public static ActionResult<T> ToActionResult<T>(ControllerBase controller, T result, int? overrideStatusCode = null)
        {
            if (result == null)
            {
                return controller.StatusCode(500, ProblemDetailsFactory(controller, 500, "Unexpected null result"));
            }

            // Try to read StatusCode from the result if available
            var statusCode = overrideStatusCode ?? GetStatusCode(result) ?? 200;

            return statusCode switch
            {
                200 => controller.Ok(result),
                201 => controller.Created(string.Empty, result),
                400 => controller.BadRequest(result),
                401 => controller.Unauthorized(result),
                403 => controller.Forbid(),
                404 => controller.NotFound(result),
                _ => controller.StatusCode(statusCode, result)
            };
        }

        private static int? GetStatusCode<T>(T result)
        {
            var prop = typeof(T).GetProperty("StatusCode");
            if (prop != null && prop.PropertyType == typeof(int))
            {
                return (int?)prop.GetValue(result);
            }
            return null;
        }

        /// <summary>
        /// Create ProblemDetails payload consistently for non-success paths.
        /// </summary>
        public static ProblemDetails ProblemDetailsFactory(ControllerBase controller, int statusCode, string message, string? detail = null)
        {
            return new ProblemDetails
            {
                Status = statusCode,
                Title = message,
                Detail = detail,
                Instance = controller.HttpContext?.Request?.Path.Value
            };
        }
    }
}