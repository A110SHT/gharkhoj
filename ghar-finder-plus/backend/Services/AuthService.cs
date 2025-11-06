using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using GharKhoj.Api.Data;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Models;
using GharKhoj.Api.Controllers;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    /// <summary>
    /// Authentication service implementation
    /// </summary>
    public class AuthService : IAuthService
    {
        private readonly GharKhojDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthService> _logger;
        private readonly IEmailService _emailService;
        private readonly ISmsService _smsService;
        private readonly ISettingsService _settingsService;
        private readonly IRoleService _roleService;
        private readonly IPasswordHasher<User> _passwordHasher;

        public AuthService(GharKhojDbContext context, IConfiguration configuration, ILogger<AuthService> logger, IEmailService emailService, ISmsService smsService, ISettingsService settingsService, IRoleService roleService)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
            _emailService = emailService;
            _smsService = smsService;
            _settingsService = settingsService;
            _roleService = roleService;
            _passwordHasher = new PasswordHasher<User>();
        }

        public async Task<Result<AuthResult>> AuthenticateAsync(string email, string password)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Email == email);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("Invalid email or password", 401);
                }

                // Check if email verification is enabled and user's email is not verified
                var emailVerificationEnabled = await _settingsService.GetSettingAsync("EmailVerificationEnabled", true, "Verification");
                if (emailVerificationEnabled && !user.IsEmailVerified)
                {
                    return Result<AuthResult>.Fail("Please verify your email address before logging in. Check your inbox for the verification email.", 401);
                }

                // Verify password and migrate legacy hashes if needed
                var passwordOk = await VerifyPasswordAndMigrateIfLegacyAsync(password, user);
                if (!passwordOk)
                {
                    return Result<AuthResult>.Fail("Invalid email or password", 401);
                }
                
                var token = GenerateJwtToken(user);

                var auth = new AuthResult
                {
                    Success = true,
                    Token = token,
                    User = new UserDto
                    {
                        Id = user.Id,
                        Email = user.Email,
                        FullName = user.FullName,
                        AvatarUrl = user.AvatarUrl,
                        Phone = user.Phone,
                        CreatedAt = user.CreatedAt,
                        UpdatedAt = user.UpdatedAt,
                        Roles = user.UserRoles.Select(ur => ur.Role).ToList()
                    },
                    StatusCode = 200
                };
                return Result<AuthResult>.Ok(auth, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during authentication for email: {Email}", email);
                return Result<AuthResult>.Fail("An error occurred during authentication", 500);
            }
        }

        public async Task<Result<AuthResult>> RegisterAsync(RegisterDto registerDto)
        {
            try
            {
                // Check if user already exists
                if (await _context.Users.AnyAsync(u => u.Email == registerDto.Email))
                {
                    return Result<AuthResult>.Fail("A user with this email already exists", 400);
                }

                // Check if email verification is enabled
                var emailVerificationEnabled = await _settingsService.GetSettingAsync("EmailVerificationEnabled", true, "Verification");

                // Generate email verification token if enabled
                string? emailVerificationToken = null;
                DateTime? emailVerificationTokenExpiry = null;
                
                if (emailVerificationEnabled)
                {
                    emailVerificationToken = GenerateVerificationToken();
                    var expiryMinutes = await _settingsService.GetSettingAsync("EmailTokenExpiryMinutes", 60, "Verification");
                    emailVerificationTokenExpiry = DateTime.UtcNow.AddMinutes(expiryMinutes);
                }

                // Create new user
                var user = new User
                {
                    Id = Guid.NewGuid(),
                    Email = registerDto.Email,
                    FullName = registerDto.FullName,
                    Phone = registerDto.Phone,
                    PasswordHash = HashPassword(registerDto.Password),
                    Status = emailVerificationEnabled ? UserStatus.PendingVerification : UserStatus.Active,
                    IsEmailVerified = !emailVerificationEnabled, // If verification disabled, mark as verified
                    EmailVerificationToken = emailVerificationToken,
                    EmailVerificationTokenExpiry = emailVerificationTokenExpiry,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                _context.Users.Add(user);

                // Assign role (default Tenant if not provided)
                var assignedRole = "Tenant";
                if (!string.IsNullOrWhiteSpace(registerDto.Role) && _roleService.IsValidRole(registerDto.Role))
                {
                    assignedRole = registerDto.Role;
                }

                var userRole = new UserRole
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    Role = assignedRole,
                    CreatedAt = DateTime.UtcNow
                };

                _context.UserRoles.Add(userRole);
                await _context.SaveChangesAsync();

                // Send verification email if enabled
                if (emailVerificationEnabled && emailVerificationToken != null)
                {
                    try
                    {
                        await _emailService.SendEmailVerificationAsync(user.Email, user.FullName ?? "User", emailVerificationToken);
                        _logger.LogInformation("Verification email sent to {Email}", user.Email);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to send verification email to {Email}", user.Email);
                        // Don't fail registration if email sending fails
                    }
                }

                // Return appropriate response based on email verification setting
                var responseMessage = emailVerificationEnabled 
                    ? "Registration successful! Please check your email and click the verification link before logging in."
                    : "Registration successful! You are logged in automatically.";

                // Generate token if verification is disabled
                string? token = null;
                if (!emailVerificationEnabled)
                {
                    token = GenerateJwtToken(user, new List<string> { assignedRole });
                }

                var result = new AuthResult
                {
                    Success = true,
                    Token = token,
                    User = new UserDto
                    {
                        Id = user.Id,
                        Email = user.Email,
                        FullName = user.FullName,
                        AvatarUrl = user.AvatarUrl,
                        Phone = user.Phone,
                        CreatedAt = user.CreatedAt,
                        UpdatedAt = user.UpdatedAt,
                        Roles = new List<string> { assignedRole.ToString() }
                    },
                    ErrorMessage = responseMessage
                };

                // Set appropriate HTTP status code for controller mapping
                result.StatusCode = emailVerificationEnabled ? 200 : 201;
                return Result<AuthResult>.Ok(result, result.StatusCode);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during registration for email: {Email}", registerDto.Email);
                return Result<AuthResult>.Fail("An error occurred during registration", 500);
            }
        }

        public string GenerateJwtToken(User user, List<string>? roles = null)
        {
            var userRoles = roles ?? user.UserRoles?.Select(ur => ur.Role).ToList() ?? new List<string>();

            var claims = new List<Claim>
            {
                new Claim("sub", user.Id.ToString()),
                new Claim("id", user.Id.ToString()),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim("email", user.Email),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(JwtRegisteredClaimNames.Iat, DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64)
            };

            if (!string.IsNullOrEmpty(user.FullName))
            {
                claims.Add(new Claim("name", user.FullName));
            }

            // Add role claims
            foreach (var role in userRoles)
            {
                claims.Add(new Claim(ClaimTypes.Role, role));
                claims.Add(new Claim("role", role));
            }

            var jwtSettings = _configuration.GetSection("JwtSettings");
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["SecretKey"]!));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(Convert.ToDouble(jwtSettings["ExpirationInMinutes"])),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public async Task<TokenValidationResult> ValidateTokenAsync(string token)
        {
            try
            {
                var jwtSettings = _configuration.GetSection("JwtSettings");
                var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["SecretKey"]!));

                var tokenHandler = new JwtSecurityTokenHandler();
                var validationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtSettings["Issuer"],
                    ValidAudience = jwtSettings["Audience"],
                    IssuerSigningKey = key,
                    ClockSkew = TimeSpan.Zero
                };

                var principal = tokenHandler.ValidateToken(token, validationParameters, out SecurityToken validatedToken);
                
                var userIdClaim = principal.FindFirst("sub") ?? principal.FindFirst("id");
                var roles = principal.FindAll(ClaimTypes.Role).Select(c => c.Value).ToList();

                return new TokenValidationResult
                {
                    IsValid = true,
                    UserId = userIdClaim != null ? Guid.Parse(userIdClaim.Value) : null,
                    Roles = roles
                };
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Token validation failed");
                return new TokenValidationResult
                {
                    IsValid = false,
                    ErrorMessage = "Invalid token"
                };
            }
        }

        public async Task<Result<AuthResult>> RefreshTokenAsync(Guid userId)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == userId);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("User not found", 404);
                }

                var token = GenerateJwtToken(user);

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    Token = token,
                    User = new UserDto
                    {
                        Id = user.Id,
                        Email = user.Email,
                        FullName = user.FullName,
                        AvatarUrl = user.AvatarUrl,
                        Phone = user.Phone,
                        CreatedAt = user.CreatedAt,
                        UpdatedAt = user.UpdatedAt,
                        Roles = user.UserRoles.Select(ur => ur.Role.ToString()).ToList()
                    }
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during token refresh for user: {UserId}", userId);
                return Result<AuthResult>.Fail("An error occurred during token refresh", 500);
            }
        }

        public string HashPassword(string password)
        {
            // Use ASP.NET Core Identity PasswordHasher
            return _passwordHasher.HashPassword(null, password);
        }

        private string HashPasswordLegacy(string password)
        {
            // Legacy SHA256 hashing (for migration only)
            using var sha256 = SHA256.Create();
            var hashedBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
            return Convert.ToBase64String(hashedBytes);
        }

        public bool VerifyPassword(string password, string hash)
        {
            // Verify using ASP.NET Core Identity PasswordHasher, fallback to legacy SHA256
            var result = _passwordHasher.VerifyHashedPassword(null, hash, password);
            if (result == PasswordVerificationResult.Success || result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                return true;
            }
            // Legacy SHA256 compare
            var legacyHash = HashPasswordLegacy(password);
            return legacyHash == hash;
        }

        private async Task<bool> VerifyPasswordAndMigrateIfLegacyAsync(string password, User user)
        {
            // First try Identity hash verification
            var verification = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash ?? string.Empty, password);
            if (verification == PasswordVerificationResult.Success)
            {
                return true;
            }
            if (verification == PasswordVerificationResult.SuccessRehashNeeded)
            {
                // Rehash with current algorithm
                user.PasswordHash = _passwordHasher.HashPassword(user, password);
                user.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
                return true;
            }

            // Fallback: check legacy SHA256 hash and migrate if matched
            var legacyHash = HashPasswordLegacy(password);
            if (!string.IsNullOrEmpty(user.PasswordHash) && legacyHash == user.PasswordHash)
            {
                user.PasswordHash = _passwordHasher.HashPassword(user, password);
                user.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
                return true;
            }

            return false;
        }

        public async Task<Result<AuthResult>> VerifyEmailAsync(string token)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.EmailVerificationToken == token);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("Invalid verification token", 400);
                }

                if (user.EmailVerificationTokenExpiry < DateTime.UtcNow)
                {
                    return Result<AuthResult>.Fail("Verification token has expired", 400);
                }

                if (user.IsEmailVerified)
                {
                    return Result<AuthResult>.Fail("Email is already verified", 400);
                }

                // Update user verification status
                user.IsEmailVerified = true;
                user.EmailVerificationToken = null;
                user.EmailVerificationTokenExpiry = null;
                user.Status = UserStatus.Active;
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Email verified successfully for user: {Email}", user.Email);

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    ErrorMessage = "Email verified successfully"
                }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during email verification for token: {Token}", token);
                return Result<AuthResult>.Fail("An error occurred during email verification", 500);
            }
        }

        public async Task<Result<AuthResult>> ResendEmailVerificationAsync(string email)
        {
            try
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("User not found", 404);
                }

                if (user.IsEmailVerified)
                {
                    return Result<AuthResult>.Fail("Email is already verified", 400);
                }

                // Generate new verification token
                var emailVerificationToken = GenerateVerificationToken();
                var expiryMinutes = int.Parse(_configuration["Verification:EmailTokenExpiryMinutes"] ?? "60");
                
                user.EmailVerificationToken = emailVerificationToken;
                user.EmailVerificationTokenExpiry = DateTime.UtcNow.AddMinutes(expiryMinutes);
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Send verification email
                try
                {
                    await _emailService.SendEmailVerificationAsync(user.Email, user.FullName ?? "User", emailVerificationToken);
                    _logger.LogInformation("Verification email resent to {Email}", user.Email);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to resend verification email to {Email}", user.Email);
                    return Result<AuthResult>.Fail("Failed to send verification email", 500);
                }

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    ErrorMessage = "Verification email sent successfully"
                }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during email verification resend for email: {Email}", email);
                return Result<AuthResult>.Fail("An error occurred while resending verification email", 500);
            }
        }

        private string GenerateVerificationToken()
        {
            using var rng = RandomNumberGenerator.Create();
            var bytes = new byte[32];
            rng.GetBytes(bytes);
            return Convert.ToBase64String(bytes).Replace("+", "-").Replace("/", "_").Replace("=", "");
        }

        /// <summary>
        /// Generate a random verification code for SMS
        /// </summary>
        /// <returns>6-digit verification code</returns>
        private string GenerateVerificationCode()
        {
            var random = new Random();
            return random.Next(100000, 999999).ToString();
        }

        /// <summary>
        /// Send phone verification code via SMS
        /// </summary>
        /// <param name="phoneNumber">Phone number to send code to</param>
        /// <returns>Authentication result</returns>
        public async Task<Result<AuthResult>> SendPhoneVerificationAsync(string phoneNumber)
        {
            try
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Phone == phoneNumber);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("User not found", 404);
                }

                if (user.IsPhoneVerified)
                {
                    return Result<AuthResult>.Fail("Phone number is already verified", 400);
                }

                // Check if phone verification is enabled
                var phoneVerificationEnabled = await _settingsService.GetSettingAsync("PhoneVerificationEnabled", true, "Verification");
                if (!phoneVerificationEnabled)
                {
                    return Result<AuthResult>.Fail("Phone verification is disabled", 400);
                }

                // Generate verification code
                var verificationCode = GenerateVerificationCode();
                var expiryMinutes = await _settingsService.GetSettingAsync("PhoneCodeExpiryMinutes", 10, "Verification");
                
                user.PhoneVerificationCode = verificationCode;
                user.PhoneVerificationCodeExpiry = DateTime.UtcNow.AddMinutes(expiryMinutes);
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Send SMS verification code
                try
                {
                    await _smsService.SendVerificationCodeAsync(phoneNumber, verificationCode);
                    _logger.LogInformation("Verification code sent to phone: {Phone}", phoneNumber);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to send verification code to phone: {Phone}", phoneNumber);
                    return Result<AuthResult>.Fail("Failed to send verification code", 500);
                }

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    ErrorMessage = "Verification code sent successfully"
                }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during phone verification send for phone: {Phone}", phoneNumber);
                return Result<AuthResult>.Fail("An error occurred while sending verification code", 500);
            }
        }

        /// <summary>
        /// Verify phone number with verification code
        /// </summary>
        /// <param name="phoneNumber">Phone number</param>
        /// <param name="code">Verification code</param>
        /// <returns>Authentication result</returns>
        public async Task<Result<AuthResult>> VerifyPhoneAsync(string phoneNumber, string code)
        {
            try
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Phone == phoneNumber);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("User not found", 404);
                }

                if (user.IsPhoneVerified)
                {
                    return Result<AuthResult>.Fail("Phone number is already verified", 400);
                }

                if (string.IsNullOrEmpty(user.PhoneVerificationCode))
                {
                    return Result<AuthResult>.Fail("No verification code found. Please request a new code.", 400);
                }

                if (user.PhoneVerificationCodeExpiry < DateTime.UtcNow)
                {
                    return Result<AuthResult>.Fail("Verification code has expired", 400);
                }

                if (user.PhoneVerificationCode != code)
                {
                    return Result<AuthResult>.Fail("Invalid verification code", 400);
                }

                // Update user verification status
                user.IsPhoneVerified = true;
                user.PhoneVerificationCode = null;
                user.PhoneVerificationCodeExpiry = null;
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Phone verified successfully for user: {Phone}", phoneNumber);

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    ErrorMessage = "Phone number verified successfully"
                }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during phone verification for phone: {Phone}", phoneNumber);
                return Result<AuthResult>.Fail("An error occurred during phone verification", 500);
            }
        }

        /// <summary>
        /// Initiate forgot password process by sending reset email
        /// </summary>
        /// <param name="email">User email</param>
        /// <returns>Authentication result</returns>
        public async Task<Result<AuthResult>> ForgotPasswordAsync(string email)
        {
            try
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

                if (user == null)
                {
                    // Don't reveal if user exists for security reasons
                    return Result<AuthResult>.Ok(new AuthResult
                    {
                        Success = true,
                        ErrorMessage = "If an account with this email exists, a password reset link has been sent."
                    }, 200);
                }

                // Generate password reset token
                var resetToken = GenerateVerificationToken();
                var expiryMinutes = int.Parse(_configuration["Verification:EmailTokenExpiryMinutes"] ?? "60");
                
                user.PasswordResetToken = resetToken;
                user.PasswordResetTokenExpiry = DateTime.UtcNow.AddMinutes(expiryMinutes);
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Send password reset email
                try
                {
                    await _emailService.SendPasswordResetEmailAsync(user.Email, resetToken);
                    _logger.LogInformation("Password reset email sent to {Email}", user.Email);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to send password reset email to {Email}", user.Email);
                    // Don't fail the process if email sending fails
                }

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    ErrorMessage = "If an account with this email exists, a password reset link has been sent."
                }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during forgot password for email: {Email}", email);
                return Result<AuthResult>.Fail("An error occurred while processing your request", 500);
            }
        }

        /// <summary>
        /// Reset password using reset token
        /// </summary>
        /// <param name="token">Password reset token</param>
        /// <param name="newPassword">New password</param>
        /// <returns>Authentication result</returns>
        public async Task<Result<AuthResult>> ResetPasswordAsync(string token, string newPassword)
        {
            try
            {
                var user = await _context.Users.FirstOrDefaultAsync(u => u.PasswordResetToken == token);

                if (user == null)
                {
                    return Result<AuthResult>.Fail("Invalid or expired reset token", 400);
                }

                if (user.PasswordResetTokenExpiry < DateTime.UtcNow)
                {
                    return Result<AuthResult>.Fail("Reset token has expired", 400);
                }

                // Update password and clear reset token
                user.PasswordHash = HashPassword(newPassword);
                user.PasswordResetToken = null;
                user.PasswordResetTokenExpiry = null;
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Password reset successfully for user: {Email}", user.Email);

                return Result<AuthResult>.Ok(new AuthResult
                {
                    Success = true,
                    ErrorMessage = "Password has been reset successfully"
                }, 200);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during password reset for token: {Token}", token);
                return Result<AuthResult>.Fail("An error occurred during password reset", 500);
            }
        }

        /// <summary>
        /// Get claims principal from JWT token
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>Claims principal or null if invalid</returns>
        public ClaimsPrincipal? GetPrincipalFromToken(string token)
        {
            try
            {
                var tokenHandler = new JwtSecurityTokenHandler();
                var key = Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!);
                
                var validationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(key),
                    ValidateIssuer = true,
                    ValidIssuer = _configuration["Jwt:Issuer"],
                    ValidateAudience = true,
                    ValidAudience = _configuration["Jwt:Audience"],
                    ValidateLifetime = false, // Don't validate lifetime for this method
                    ClockSkew = TimeSpan.Zero
                };

                var principal = tokenHandler.ValidateToken(token, validationParameters, out SecurityToken validatedToken);
                return principal;
            }
            catch
            {
                return null;
            }
        }

        /// <summary>
        /// Get user ID from JWT token
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>User ID or null if invalid</returns>
        public Guid? GetUserIdFromToken(string token)
        {
            var principal = GetPrincipalFromToken(token);
            var userIdClaim = principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            
            if (Guid.TryParse(userIdClaim, out var userId))
            {
                return userId;
            }
            
            return null;
        }

        /// <summary>
        /// Check if JWT token is expired
        /// </summary>
        /// <param name="token">JWT token</param>
        /// <returns>True if expired, false otherwise</returns>
        public bool IsTokenExpired(string token)
        {
            try
            {
                var tokenHandler = new JwtSecurityTokenHandler();
                var jsonToken = tokenHandler.ReadJwtToken(token);
                
                return jsonToken.ValidTo < DateTime.UtcNow;
            }
            catch
            {
                return true; // Consider invalid tokens as expired
            }
        }
    }
}