using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace GharKhoj.Api.Models
{
    public enum UserStatus
    {
        Active = 0,
        Suspended = 1,
        Deactivated = 2,
        PendingVerification = 3
    }

    public class User : BaseEntity
    {
        

        [Required]
        [MaxLength(255)]
        public string Email { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string PasswordHash { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? FullName { get; set; }

        [MaxLength(255)]
        public string? AvatarUrl { get; set; }

        [MaxLength(20)]
        public string? Phone { get; set; }

        // Address fields
        [MaxLength(255)]
        public string? AddressLine1 { get; set; }

        [MaxLength(255)]
        public string? AddressLine2 { get; set; }

        [MaxLength(100)]
        public string? City { get; set; }

        [MaxLength(100)]
        public string? State { get; set; }

        [MaxLength(20)]
        public string? PostalCode { get; set; }

        [MaxLength(100)]
        public string? Country { get; set; }

        // Email verification
        public bool IsEmailVerified { get; set; } = false;
        public string? EmailVerificationToken { get; set; }
        public DateTime? EmailVerificationTokenExpiry { get; set; }

        // Phone verification
        public bool IsPhoneVerified { get; set; } = false;
        public string? PhoneVerificationCode { get; set; }
        public DateTime? PhoneVerificationCodeExpiry { get; set; }

        // Account security
        public UserStatus Status { get; set; } = UserStatus.PendingVerification;
        public string? SuspensionReason { get; set; }
        public DateTime? SuspendedAt { get; set; }
        public Guid? SuspendedBy { get; set; }

        // Password reset
        public string? PasswordResetToken { get; set; }
        public DateTime? PasswordResetTokenExpiry { get; set; }

        // Security tracking
        public int FailedLoginAttempts { get; set; } = 0;
        public DateTime? LastFailedLoginAt { get; set; }
        public DateTime? AccountLockedUntil { get; set; }
        public DateTime? LastLoginAt { get; set; }
        public string? LastLoginIp { get; set; }

        // Two-factor authentication
        public bool IsTwoFactorEnabled { get; set; } = false;
        public string? TwoFactorSecret { get; set; }

        // BaseEntity provides CreatedAt/UpdatedAt and audit fields

        // Navigation properties
        public virtual ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
        public virtual ICollection<Property> Properties { get; set; } = new List<Property>();
        public virtual ICollection<Tenant> Tenants { get; set; } = new List<Tenant>();
        public virtual ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();
        public virtual ICollection<Payment> Payments { get; set; } = new List<Payment>();
        public virtual ICollection<UsageHistory> UsageHistories { get; set; } = new List<UsageHistory>();
        public virtual ICollection<MeterReading> MeterReadings { get; set; } = new List<MeterReading>();
        public virtual ICollection<Setting> Settings { get; set; } = new List<Setting>();
        public virtual ICollection<SavedProperty> SavedProperties { get; set; } = new List<SavedProperty>();
    }
}