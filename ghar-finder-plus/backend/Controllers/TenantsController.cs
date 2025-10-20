using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using AutoMapper;
using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;
using Swashbuckle.AspNetCore.Annotations;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Tenant management controller for CRUD operations and tenant search
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    [SwaggerTag("Tenant management endpoints for listing, searching, and managing tenants")]
    public class TenantsController : ControllerBase
    {
        private readonly GharKhojDbContext _context;
        private readonly IMapper _mapper;
        private readonly ILogger<TenantsController> _logger;
        private readonly IAuditService _auditService;
        private readonly ITenantService _tenantService;

        public TenantsController(GharKhojDbContext context, IMapper mapper, ILogger<TenantsController> logger, IAuditService auditService, ITenantService tenantService)
        {
            _context = context;
            _mapper = mapper;
            _logger = logger;
            _auditService = auditService;
            _tenantService = tenantService;
        }

        /// <summary>
        /// Get all tenants with pagination, search, and filtering options
        /// </summary>
        /// <param name="pageNumber">Page number for pagination (default: 1)</param>
        /// <param name="pageSize">Number of items per page (default: 10)</param>
        /// <param name="search">Search term for tenant name or email</param>
        /// <param name="propertyId">Filter by property ID</param>
        /// <param name="status">Filter by tenant status (active, inactive, etc.)</param>
        /// <returns>Paginated list of tenants matching the criteria</returns>
        /// <response code="200">Tenants retrieved successfully</response>
        /// <response code="400">Invalid query parameters</response>
        /// <response code="500">Internal server error</response>
        [HttpGet]
        [SwaggerOperation(
            Summary = "Get Tenants with Filters",
            Description = "Retrieves a paginated list of tenants with optional search and filtering capabilities"
        )]
        [SwaggerResponse(200, "Tenants retrieved successfully", typeof(TenantListDto))]
        [SwaggerResponse(400, "Invalid query parameters")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetTenants(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] Guid? propertyId = null,
            [FromQuery] string? status = null)
        {
            var result = await _tenantService.GetTenantsAsync(pageNumber, pageSize, search, propertyId, status);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get a specific tenant by ID
        /// </summary>
        /// <param name="id">Tenant ID</param>
        /// <returns>Tenant details</returns>
        /// <response code="200">Tenant retrieved successfully</response>
        /// <response code="404">Tenant not found</response>
        /// <response code="500">Internal server error</response>
        [HttpGet("{id}")]
        [SwaggerOperation(
            Summary = "Get Tenant by ID",
            Description = "Retrieves a specific tenant by their unique identifier"
        )]
        [SwaggerResponse(200, "Tenant retrieved successfully", typeof(TenantDto))]
        [SwaggerResponse(404, "Tenant not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetTenant(Guid id)
        {
            var result = await _tenantService.GetTenantAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get the current logged-in user's tenant record
        /// </summary>
        /// <returns>Tenant details for the current user</returns>
        /// <response code="200">Tenant retrieved successfully</response>
        /// <response code="404">Tenant not found</response>
        /// <response code="500">Internal server error</response>
        [HttpGet("me")]
        [SwaggerOperation(
            Summary = "Get Current User Tenant",
            Description = "Retrieves the tenant record associated with the current authenticated user"
        )]
        [SwaggerResponse(200, "Tenant retrieved successfully", typeof(TenantDto))]
        [SwaggerResponse(404, "Tenant not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetCurrentUsersTenant()
        {
            var userId = User.GetCurrentUserId();
            var result = await _tenantService.GetTenantByUserAsync(userId);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Create a new tenant
        /// </summary>
        /// <param name="createTenantDto">Tenant creation data</param>
        /// <returns>Created tenant</returns>
        /// <response code="201">Tenant created successfully</response>
        /// <response code="400">Invalid tenant data</response>
        /// <response code="500">Internal server error</response>
        [HttpPost]
        [SwaggerOperation(
            Summary = "Create New Tenant",
            Description = "Creates a new tenant with the provided information"
        )]
        [SwaggerResponse(201, "Tenant created successfully", typeof(TenantDto))]
        [SwaggerResponse(400, "Invalid tenant data")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> CreateTenant([FromBody] CreateTenantDto createTenantDto)
        {
            var result = await _tenantService.CreateTenantAsync(createTenantDto);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Update an existing tenant
        /// </summary>
        /// <param name="id">Tenant ID</param>
        /// <param name="updateTenantDto">Tenant update data</param>
        /// <returns>Updated tenant</returns>
        /// <response code="200">Tenant updated successfully</response>
        /// <response code="400">Invalid tenant data</response>
        /// <response code="404">Tenant not found</response>
        /// <response code="500">Internal server error</response>
        [HttpPut("{id}")]
        [SwaggerOperation(
            Summary = "Update Tenant",
            Description = "Updates an existing tenant with the provided information"
        )]
        [SwaggerResponse(200, "Tenant updated successfully", typeof(TenantDto))]
        [SwaggerResponse(400, "Invalid tenant data")]
        [SwaggerResponse(404, "Tenant not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> UpdateTenant(Guid id, [FromBody] UpdateTenantDto updateTenantDto)
        {
            var result = await _tenantService.UpdateTenantAsync(id, updateTenantDto);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Delete a tenant
        /// </summary>
        /// <param name="id">Tenant ID</param>
        /// <returns>Success message</returns>
        /// <response code="200">Tenant deleted successfully</response>
        /// <response code="404">Tenant not found</response>
        /// <response code="400">Cannot delete tenant with active invoices or payments</response>
        /// <response code="500">Internal server error</response>
        [HttpDelete("{id}")]
        [SwaggerOperation(
            Summary = "Delete Tenant",
            Description = "Deletes a tenant if they have no active invoices or payments"
        )]
        [SwaggerResponse(200, "Tenant deleted successfully")]
        [SwaggerResponse(404, "Tenant not found")]
        [SwaggerResponse(400, "Cannot delete tenant with active invoices or payments")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> DeleteTenant(Guid id)
        {
            var result = await _tenantService.DeleteTenantAsync(id);
            return ApiResponse.CreateResult(this, result);
        }

        /// <summary>
        /// Get tenants by property ID
        /// </summary>
        /// <param name="propertyId">Property ID</param>
        /// <param name="pageNumber">Page number for pagination (default: 1)</param>
        /// <param name="pageSize">Number of items per page (default: 10)</param>
        /// <returns>List of tenants for the specified property</returns>
        /// <response code="200">Tenants retrieved successfully</response>
        /// <response code="404">Property not found</response>
        /// <response code="500">Internal server error</response>
        [HttpGet("property/{propertyId}")]
        [SwaggerOperation(
            Summary = "Get Tenants by Property",
            Description = "Retrieves all tenants for a specific property"
        )]
        [SwaggerResponse(200, "Tenants retrieved successfully", typeof(TenantListDto))]
        [SwaggerResponse(404, "Property not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetTenantsByProperty(
            Guid propertyId,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10)
        {
            var result = await _tenantService.GetTenantsByPropertyAsync(propertyId, pageNumber, pageSize);
            return ApiResponse.CreateResult(this, result);
        }

        private string GetClientIpAddress()
        {
            // Check for forwarded IP first (common in load balancers/proxies)
            var forwardedFor = HttpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',')[0].Trim();
            }

            // Check for real IP header
            var realIp = HttpContext.Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            // Fall back to remote IP address
            return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }

        
    }
}