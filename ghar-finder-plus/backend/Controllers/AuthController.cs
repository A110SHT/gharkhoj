using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Swashbuckle.AspNetCore.Annotations;
using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Services;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Controllers
{
    /// <summary>
    /// Authentication controller for user login, registration, and token management
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [SwaggerTag("Authentication operations including login, registration, and token management")]
    public class AuthController : ControllerBase
    {
        private readonly GharKhojDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthController> _logger;
        private readonly IAuthService _authService;
        private readonly IAuditService _auditService;
        private readonly IUserService _userService;

        public AuthController(
            GharKhojDbContext context, 
            IConfiguration configuration, 
            ILogger<AuthController> logger,
            IAuthService authService,
            IAuditService auditService,
            IUserService userService)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
            _authService = authService;
            _auditService = auditService;
            _userService = userService;
        }

        /// <summary>
        /// Authenticates a user and returns a JWT token
        /// </summary>
        /// <param name="loginDto">User login credentials</param>
        /// <returns>JWT token and user information if authentication is successful</returns>
        [HttpPost("login")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "User login",
            Description = "Authenticates a user with email and password, returns JWT token on success"
        )]
        [SwaggerResponse(200, "Login successful", typeof(AuthResult))]
        [SwaggerResponse(400, "Invalid request data")]
        [SwaggerResponse(401, "Invalid credentials")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
        {
            var ipAddress = GetClientIpAddress();
            var userAgent = Request.Headers["User-Agent"].ToString();
            
            try
            {
                var result = await _authService.AuthenticateAsync(loginDto.Email, loginDto.Password);

                // Log login result
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == loginDto.Email);
                if (user != null)
                {
                    await _auditService.LogAuthenticationAsync(
                        user.Id,
                        "Login",
                        ipAddress,
                        userAgent,
                        result.Success,
                        result.Success ? null : result.Error
                    );
                }

                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during login for email: {Email}", loginDto.Email);
                
                // Log system error during login
                await _auditService.LogSystemEventAsync(
                    "LoginError", 
                    $"System error during login attempt for email: {loginDto.Email}",
                    ex.Message
                );
                
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred during login", 500));
            }
        }

        /// <summary>
        /// Registers a new user account
        /// </summary>
        /// <param name="registerDto">User registration information</param>
        /// <returns>JWT token and user information if registration is successful</returns>
        [HttpPost("register")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "User registration",
            Description = "Creates a new user account and returns JWT token on success"
        )]
        [SwaggerResponse(201, "Registration successful", typeof(AuthResult))]
        [SwaggerResponse(400, "Invalid request data or user already exists")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> Register([FromBody] RegisterDto registerDto)
        {
            var ipAddress = GetClientIpAddress();
            var userAgent = Request.Headers["User-Agent"].ToString();
            
            try
            {
                var result = await _authService.RegisterAsync(registerDto);

                // Log registration attempt outcome
                await _auditService.LogSystemEventAsync(
                    result.Success ? "RegistrationSuccess" : "RegistrationFailed",
                    result.Success ? $"Registration successful for email: {registerDto.Email}" : $"Failed registration attempt for email: {registerDto.Email}",
                    result.Success ? null : result.Error
                );

                if (result.Success && result.Value?.User != null)
                {
                    await _auditService.LogAuthenticationAsync(
                        result.Value!.User!.Id,
                        "Register",
                        ipAddress,
                        userAgent,
                        true
                    );
                }

                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during registration for email: {Email}", registerDto.Email);
                
                // Log system error during registration
                await _auditService.LogSystemEventAsync(
                    "RegistrationError", 
                    $"System error during registration attempt for email: {registerDto.Email}",
                    ex.Message
                );
                
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred during registration", 500));
            }
        }

        /// <summary>
        /// Refreshes an existing JWT token
        /// </summary>
        /// <returns>New JWT token if refresh is successful</returns>
        [HttpPost("refresh-token")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Refresh JWT token",
            Description = "Generates a new JWT token for the authenticated user"
        )]
        [SwaggerResponse(200, "Token refresh successful", typeof(AuthResult))]
        [SwaggerResponse(401, "Unauthorized - invalid or expired token")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> RefreshToken()
        {
            try
            {
                var userIdClaim = User.FindFirst("sub") ?? User.FindFirst("id");
                if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
                {
                    return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("Invalid token", 401));
                }

                var result = await _authService.RefreshTokenAsync(userId);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during token refresh");
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred during token refresh", 500));
            }
        }

        /// <summary>
        /// Gets the current authenticated user's information
        /// </summary>
        /// <returns>Current user information</returns>
        [HttpGet("me")]
        [Authorize]
        [SwaggerOperation(
            Summary = "Get current user",
            Description = "Retrieves the current authenticated user's profile information"
        )]
        [SwaggerResponse(200, "User information retrieved successfully", typeof(UserDto))]
        [SwaggerResponse(401, "Unauthorized - invalid or expired token")]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> GetCurrentUser()
        {
            try
            {
                var userIdClaim = User.FindFirst("sub") ?? User.FindFirst("id");
                if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
                {
                    return ApiResponse.CreateResult(this, Result<UserDto>.Fail("Invalid token", 401));
                }

                var isAdmin = User.IsInRole("Admin");
                var result = await _userService.GetUserByIdAsync(userId, userId, isAdmin);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving current user");
                return ApiResponse.CreateResult(this, Result<UserDto>.Fail("An error occurred while retrieving user information", 500));
            }
        }

        /// <summary>
        /// Verifies a user's email using the verification token
        /// </summary>
        /// <param name="dto">Verification token payload</param>
        /// <returns>Status of email verification</returns>
        [HttpPost("verify-email")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Verify email",
            Description = "Verifies a user's email address using the verification token"
        )]
        [SwaggerResponse(200, "Email verified successfully", typeof(AuthResult))]
        [SwaggerResponse(400, "Invalid or expired token")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailDto dto)
        {
            try
            {
                var result = await _authService.VerifyEmailAsync(dto.Token);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during email verification");
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred during email verification", 500));
            }
        }

        /// <summary>
        /// Resends the email verification token to a user's email
        /// </summary>
        /// <param name="dto">Email payload</param>
        /// <returns>Status of resend operation</returns>
        [HttpPost("resend-verification")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Resend email verification",
            Description = "Resends an email verification token to the specified email"
        )]
        [SwaggerResponse(200, "Verification email resent", typeof(AuthResult))]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(400, "Email already verified")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> ResendEmailVerification([FromBody] ResendEmailVerificationDto dto)
        {
            try
            {
                var result = await _authService.ResendEmailVerificationAsync(dto.Email);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during resend email verification");
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred while resending verification", 500));
            }
        }

        /// <summary>
        /// Initiates the forgot password flow by sending a reset email
        /// </summary>
        /// <param name="dto">Email payload</param>
        /// <returns>Status of forgot password operation</returns>
        [HttpPost("forgot-password")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Forgot password",
            Description = "Sends a password reset email to the provided address"
        )]
        [SwaggerResponse(200, "Password reset email sent", typeof(AuthResult))]
        [SwaggerResponse(404, "User not found")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
        {
            try
            {
                var result = await _authService.ForgotPasswordAsync(dto.Email);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during forgot password for email: {Email}", dto.Email);
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred while initiating password reset", 500));
            }
        }

        /// <summary>
        /// Resets a user's password using a valid reset token
        /// </summary>
        /// <param name="dto">Reset token and new password</param>
        /// <returns>Status of password reset</returns>
        [HttpPost("reset-password")]
        [AllowAnonymous]
        [SwaggerOperation(
            Summary = "Reset password",
            Description = "Resets the user's password using a valid reset token"
        )]
        [SwaggerResponse(200, "Password reset successful", typeof(AuthResult))]
        [SwaggerResponse(400, "Invalid or expired token")]
        [SwaggerResponse(500, "Internal server error")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
        {
            try
            {
                var result = await _authService.ResetPasswordAsync(dto.Token, dto.NewPassword);
                return ApiResponse.CreateResult(this, result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during password reset");
                return ApiResponse.CreateResult(this, Result<AuthResult>.Fail("An error occurred during password reset", 500));
            }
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
    }

    // DTOs for authentication
    public class LoginDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class RegisterDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string ConfirmPassword { get; set; } = string.Empty;
        public string? FullName { get; set; }
        public string? Phone { get; set; }
        // Optional role to assign during registration (e.g., Admin, Landlord, Tenant, Agent)
        public string? Role { get; set; }
    }

    public class AuthResponseDto
    {
        public string Token { get; set; } = string.Empty;
        public UserDto User { get; set; } = new();
    }

    /// <summary>
    /// DTO for email verification
    /// </summary>
    public class VerifyEmailDto
    {
        [Required]
        public string Token { get; set; } = string.Empty;
    }

    /// <summary>
    /// DTO for resending email verification
    /// </summary>
    public class ResendEmailVerificationDto
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
    }

    /// <summary>
    /// DTO for sending phone verification
    /// </summary>
    public class SendPhoneVerificationDto
    {
        [Required]
        [Phone]
        public string PhoneNumber { get; set; } = string.Empty;
    }

    /// <summary>
    /// DTO for phone verification
    /// </summary>
    public class VerifyPhoneDto
    {
        [Required]
        [Phone]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required]
        [StringLength(6, MinimumLength = 6)]
        public string Code { get; set; } = string.Empty;
    }

    /// <summary>
    /// DTO for forgot password
    /// </summary>
    public class ForgotPasswordDto
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
    }

    /// <summary>
    /// DTO for reset password
    /// </summary>
    public class ResetPasswordDto
    {
        [Required]
        public string Token { get; set; } = string.Empty;

        [Required]
        [StringLength(100, MinimumLength = 6)]
        public string NewPassword { get; set; } = string.Empty;
    }
}