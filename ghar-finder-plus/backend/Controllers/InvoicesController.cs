using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Swashbuckle.AspNetCore.Annotations;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using System.Security.Claims;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Invoice management controller for CRUD operations and invoice search
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("Invoice management endpoints for listing, searching, and managing invoices")]
    public class InvoicesController : ControllerBase
    {
        private readonly GharKhojDbContext _context;
        private readonly ILogger<InvoicesController> _logger;
        private readonly IInvoiceService _invoiceService;

        public InvoicesController(GharKhojDbContext context, ILogger<InvoicesController> logger, IInvoiceService invoiceService)
        {
            _context = context;
            _logger = logger;
            _invoiceService = invoiceService;
        }

        /// <summary>
        /// Get all invoices with pagination, search, and filtering
        /// </summary>
        [HttpGet]
        [SwaggerOperation(Summary = "Get all invoices", Description = "Retrieve all invoices with pagination, search, and filtering options")]
        [SwaggerResponse(200, "Invoices retrieved successfully", typeof(InvoiceListDto))]
        public async Task<IActionResult> GetInvoices(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] string? status = null,
            [FromQuery] Guid? propertyId = null,
            [FromQuery] Guid? tenantId = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var result = await _invoiceService.GetInvoicesAsync(page, pageSize, search, status, propertyId, tenantId, fromDate, toDate);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get invoice by ID
        /// </summary>
        [HttpGet("{id}")]
        [SwaggerOperation(Summary = "Get invoice by ID", Description = "Retrieve a specific invoice by its ID")]
        [SwaggerResponse(200, "Invoice retrieved successfully", typeof(InvoiceDto))]
        [SwaggerResponse(404, "Invoice not found")]
        public async Task<IActionResult> GetInvoice(Guid id)
        {
            var result = await _invoiceService.GetInvoiceAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Create a new invoice
        /// </summary>
        [HttpPost]
        [SwaggerOperation(Summary = "Create new invoice", Description = "Create a new invoice with items")]
        [SwaggerResponse(201, "Invoice created successfully", typeof(InvoiceDto))]
        [SwaggerResponse(400, "Invalid invoice data")]
        public async Task<IActionResult> CreateInvoice(CreateInvoiceDto createInvoiceDto)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized("User not authenticated");
            }
            var result = await _invoiceService.CreateInvoiceAsync(createInvoiceDto, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Update an existing invoice
        /// </summary>
        [HttpPut("{id}")]
        [SwaggerOperation(Summary = "Update invoice", Description = "Update an existing invoice")]
        [SwaggerResponse(200, "Invoice updated successfully", typeof(InvoiceDto))]
        [SwaggerResponse(404, "Invoice not found")]
        public async Task<IActionResult> UpdateInvoice(Guid id, UpdateInvoiceDto updateInvoiceDto)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized("User not authenticated");
            }
            var result = await _invoiceService.UpdateInvoiceAsync(id, updateInvoiceDto, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Delete an invoice
        /// </summary>
        [HttpDelete("{id}")]
        [SwaggerOperation(Summary = "Delete invoice", Description = "Delete an invoice (only if no payments exist)")]
        [SwaggerResponse(204, "Invoice deleted successfully")]
        [SwaggerResponse(404, "Invoice not found")]
        [SwaggerResponse(400, "Cannot delete invoice with payments")]
        public async Task<IActionResult> DeleteInvoice(Guid id)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized("User not authenticated");
            }
            var result = await _invoiceService.DeleteInvoiceAsync(id, currentUserId, GetClientIpAddress());
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get invoices by property
        /// </summary>
        [HttpGet("property/{propertyId}")]
        [SwaggerOperation(Summary = "Get invoices by property", Description = "Retrieve all invoices for a specific property")]
        [SwaggerResponse(200, "Invoices retrieved successfully", typeof(InvoiceListDto))]
        public async Task<IActionResult> GetInvoicesByProperty(
            Guid propertyId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var result = await _invoiceService.GetInvoicesByPropertyAsync(propertyId, page, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get invoices by tenant
        /// </summary>
        [HttpGet("tenant/{tenantId}")]
        [SwaggerOperation(Summary = "Get invoices by tenant", Description = "Retrieve all invoices for a specific tenant")]
        [SwaggerResponse(200, "Invoices retrieved successfully", typeof(InvoiceListDto))]
        public async Task<IActionResult> GetInvoicesByTenant(
            Guid tenantId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var result = await _invoiceService.GetInvoicesByTenantAsync(tenantId, page, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get invoices received by the current authenticated user (as tenant)
        /// </summary>
        [HttpGet("me")]
        [SwaggerOperation(Summary = "Get my received invoices", Description = "Retrieve invoices for which the current user is the tenant")]
        [SwaggerResponse(200, "Invoices retrieved successfully", typeof(InvoiceListDto))]
        public async Task<IActionResult> GetMyInvoices(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized("User not authenticated");
            }

            var result = await _invoiceService.GetInvoicesForUserAsync(currentUserId, page, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get invoices issued by the current authenticated user
        /// </summary>
        [HttpGet("issued-by/me")]
        [SwaggerOperation(Summary = "Get invoices issued by me", Description = "Retrieve invoices created/issued by the current authenticated user")]
        [SwaggerResponse(200, "Invoices retrieved successfully", typeof(InvoiceListDto))]
        public async Task<IActionResult> GetInvoicesIssuedByMe(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var currentUserId = User.GetCurrentUserId();
            if (currentUserId == Guid.Empty)
            {
                return Unauthorized("User not authenticated");
            }

            var result = await _invoiceService.GetInvoicesByIssuerAsync(currentUserId, page, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Helper method to get client IP address
        /// </summary>
        private string GetClientIpAddress()
        {
            // Check for forwarded IP first (in case of proxy/load balancer)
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

        /// <summary>
        /// Helper method to get current user ID from JWT claims
        /// </summary>
        
    }
}