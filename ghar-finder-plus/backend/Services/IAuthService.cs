using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Controllers;
using GharKhoj.Api.Utilities;
using System.Security.Claims;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// Interface for authentication service operations
    /// </summary>
    public interface IAuthService
    {
        /// <summary>
        /// Authenticate user with email and password
        /// </summary>
        /// <param name="email">User email</param>
        /// <param name="password">User password</param>
        /// <returns>Authentication result with user and token</returns>
        Task<Result<AuthResult>> AuthenticateAsync(string email, string password);

        /// <summary>
        /// Register a new user
        /// </summary>
        /// <param name="registerDto">Registration data</param>
        /// <returns>Authentication result with user and token</returns>
        Task<Result<AuthResult>> RegisterAsync(RegisterDto registerDto);

        /// <summary>
        /// Generate JWT token for user
        /// </summary>
        /// <param name="user">User entity</param>
        /// <param name="roles">User roles</param>
        /// <returns>JWT token string</returns>
        string GenerateJwtToken(User user, List<string>? roles = null);

        /// <summary>
        /// Validate JWT token
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>Token validation result</returns>
        Task<TokenValidationResult> ValidateTokenAsync(string token);

        /// <summary>
        /// Refresh JWT token
        /// </summary>
        /// <param name="userId">User ID</param>
        /// <returns>New authentication result</returns>
        Task<Result<AuthResult>> RefreshTokenAsync(Guid userId);

        /// <summary>
        /// Hash password using secure algorithm
        /// </summary>
        /// <param name="password">Plain text password</param>
        /// <returns>Hashed password</returns>
        string HashPassword(string password);

        /// <summary>
        /// Verify password against hash
        /// </summary>
        /// <param name="password">Plain text password</param>
        /// <param name="hash">Stored password hash</param>
        /// <returns>True if password matches</returns>
        bool VerifyPassword(string password, string hash);

        /// <summary>
        /// Get user claims from JWT token
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>Claims principal</returns>
        ClaimsPrincipal? GetPrincipalFromToken(string token);

        /// <summary>
        /// Extract user ID from JWT token
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>User ID if valid, null otherwise</returns>
        Guid? GetUserIdFromToken(string token);

        /// <summary>
        /// Check if JWT token is expired
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>True if token is expired</returns>
        bool IsTokenExpired(string token);

        /// <summary>
        /// Verify user email with verification token
        /// </summary>
        /// <param name="token">Email verification token</param>
        /// <returns>Authentication result</returns>
        Task<Result<AuthResult>> VerifyEmailAsync(string token);

        /// <summary>
        /// Resend email verification to user
        /// </summary>
        /// <param name="email">User email</param>
        /// <returns>Authentication result</returns>
        Task<Result<AuthResult>> ResendEmailVerificationAsync(string email);

        /// <summary>
        /// Send phone verification code via SMS
        /// </summary>
        /// <param name="phoneNumber">Phone number to send code to</param>
        /// <returns>Authentication result</returns>
        Task<Result<AuthResult>> SendPhoneVerificationAsync(string phoneNumber);

        /// <summary>
        /// Verify phone number with verification code
        /// </summary>
        /// <param name="phoneNumber">Phone number</param>
        /// <param name="code">Verification code</param>
        /// <returns>Authentication result</returns>
        Task<Result<AuthResult>> VerifyPhoneAsync(string phoneNumber, string code);

        /// <summary>
        /// Initiate forgot password process by sending reset email
        /// </summary>
        /// <param name="email">User email</param>
        /// <returns>Authentication result</returns>
        Task<Result<AuthResult>> ForgotPasswordAsync(string email);

        /// <summary>
        /// Reset password using reset token
        /// </summary>
        /// <param name="token">Password reset token</param>
        /// <param name="newPassword">New password</param>
        /// <returns>Authentication result</returns>
        Task<Result<AuthResult>> ResetPasswordAsync(string token, string newPassword);
    }

    /// <summary>
    /// Authentication result model
    /// </summary>
    public class AuthResult
    {
        public bool Success { get; set; }
        public string? Token { get; set; }
        public UserDto? User { get; set; }
        public string? ErrorMessage { get; set; }
        // HTTP status code to guide controller response mapping
        public int StatusCode { get; set; } = 200;
        public List<string> Errors { get; set; } = new();
    }

    /// <summary>
    /// Token validation result model
    /// </summary>
    public class TokenValidationResult
    {
        public bool IsValid { get; set; }
        public Guid? UserId { get; set; }
        public List<string> Roles { get; set; } = new();
        public string? ErrorMessage { get; set; }
    }
}