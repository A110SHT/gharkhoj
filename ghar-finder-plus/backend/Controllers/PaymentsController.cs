using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Payments management controller for listing and creating payments
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("Payment management endpoints for listing and creating payments")]
    public class PaymentsController : ControllerBase
    {
        private readonly IPaymentService _paymentService;
        private readonly ILogger<PaymentsController> _logger;

        public PaymentsController(IPaymentService paymentService, ILogger<PaymentsController> logger)
        {
            _paymentService = paymentService;
            _logger = logger;
        }

        /// <summary>
        /// Get all payments with pagination, search, and filtering
        /// </summary>
        [HttpGet]
        [SwaggerOperation(Summary = "Get all payments", Description = "Retrieve payments with pagination, search, and filtering options")]
        [SwaggerResponse(200, "Payments retrieved successfully", typeof(PaymentListDto))]
        public async Task<IActionResult> GetPayments(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] string? status = null,
            [FromQuery] Guid? propertyId = null,
            [FromQuery] Guid? tenantId = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var currentUserId = User.GetCurrentUserId();
            var result = await _paymentService.GetPaymentsAsync(propertyId, tenantId, status, search, fromDate, toDate, page, pageSize, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Create a new payment for an invoice
        /// </summary>
        [HttpPost]
        [SwaggerOperation(Summary = "Create payment", Description = "Create a new payment for an invoice")]
        [SwaggerResponse(201, "Payment created successfully", typeof(PaymentDto))]
        [SwaggerResponse(400, "Invalid payment data or business rules violated")]
        public async Task<IActionResult> CreatePayment([FromBody] CreatePaymentDto createPaymentDto)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized(new { error = "User not authenticated" });
            }

            var result = await _paymentService.CreatePaymentAsync(createPaymentDto, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Helper method to get client IP address
        /// </summary>
        private string GetClientIpAddress()
        {
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',')[0].Trim();
            }

            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }
    }
}