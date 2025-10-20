using Microsoft.AspNetCore.Mvc;

namespace GharKhoj.Api.Utilities
{
    /// <summary>
    /// Maps Result<T> to standardized IActionResult responses keeping controllers thin.
    /// </summary>
    public static class ApiResponse
    {
        public static IActionResult CreateResult<T>(ControllerBase controller, Result<T> result)
        {
            if (result.Success)
            {
                // For 201, use Created; otherwise Ok
                if (result.StatusCode == 201)
                {
                    return controller.Created(string.Empty, result.Value);
                }
                if (result.StatusCode == 204)
                {
                    return controller.NoContent();
                }
                return controller.StatusCode(result.StatusCode, result.Value);
            }

            // Failure paths
            return result.StatusCode switch
            {
                400 => controller.BadRequest(new { error = result.Error }),
                401 => controller.Unauthorized(new { error = result.Error }),
                403 => controller.Forbid(),
                404 => controller.NotFound(new { error = result.Error }),
                _ => controller.StatusCode(result.StatusCode, new { error = result.Error })
            };
        }
    }
}