using GharKhoj.Api.Data;
using GharKhoj.Api.Models;
using GharKhoj.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GharKhoj.Api.Utilities;
using GharKhoj.Api.Contracts.TenantLinks;

namespace GharKhoj.Api.Controllers
{
    [ApiController]
    [Route("api/tenant-links")]
    public class TenantLinksController : ControllerBase
    {
        private readonly ITenantLinkService _linkService;
        private readonly GharKhojDbContext _db;

        public TenantLinksController(ITenantLinkService linkService, GharKhojDbContext db)
        {
            _linkService = linkService;
            _db = db;
        }

        

        [HttpPost("initiate")]
        [Authorize]
        public async Task<IActionResult> Initiate([FromBody] CreateLinkRequestDto dto)
        {
            var inviterId = User.GetCurrentUserId();
            var result = await _linkService.InitiateActionAsync(inviterId, dto.PropertyId, dto.Email, dto.Phone, dto.Message, dto.UnitNumber);
            return ApiResponse.CreateResult(this, result);
        }
        [HttpPost("verify")]
        [AllowAnonymous]
        public async Task<IActionResult> Verify([FromBody] VerifyLinkDto dto)
        {
            var inviteeId = User.GetCurrentUserId();
            var result = await _linkService.VerifyActionAsync(dto.Token, dto.Accept, inviteeId);
            return ApiResponse.CreateResult(this, result);
        }

        [HttpGet("by-property/{propertyId}")]
        [Authorize]
        public async Task<IActionResult> GetForProperty(Guid propertyId)
        {
            var inviterId = User.GetCurrentUserId();
            var result = await _linkService.GetForPropertySummaryAsync(propertyId, inviterId);
            return ApiResponse.CreateResult(this, result);
        }
       
    }
}