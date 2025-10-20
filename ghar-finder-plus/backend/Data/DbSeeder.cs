using GharKhoj.Api.Models;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace GharKhoj.Api.Data
{
    /// <summary>
    /// Database seeder to populate the database with sample data
    /// </summary>
    public class DbSeeder
    {
        private readonly GharKhojDbContext _context;

        public DbSeeder(GharKhojDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Seeds the database with sample data
        /// </summary>
        public async Task SeedAsync()
        {
            // Ensure database is created
            await _context.Database.EnsureCreatedAsync();

            // Always ensure SuperAdmin exists (even if other data exists)
            await EnsureSuperAdminExistsAsync();

            // Optional minimal seed mode: only ensure SuperAdmin and skip sample data
            var minimalSeed = System.Environment.GetEnvironmentVariable("GHARKHOJ_SEED_MINIMAL");
            if (!string.IsNullOrWhiteSpace(minimalSeed) && (minimalSeed == "1" || minimalSeed.Equals("true", StringComparison.OrdinalIgnoreCase)))
            {
                // Ensure any pending changes are persisted (SuperAdmin)
                await _context.SaveChangesAsync();
                return;
            }

            // Check if data already exists
            if (await _context.Users.CountAsync() > 1) // More than just SuperAdmin
            {
                return; // Database already seeded
            }

            // Seed data
            var users = await SeedUsersAsync();
            await SeedSettingsAsync();
            await _context.SaveChangesAsync();
        }

        /// <summary>
        /// Ensures the SuperAdmin user exists in the database
        /// </summary>
        private async Task EnsureSuperAdminExistsAsync()
        {
            const string superAdminEmail = "superadmin@yopmail.com";

            // Check if SuperAdmin already exists
            var existingSuperAdmin = await _context.Users
                .FirstOrDefaultAsync(u => u.Email == superAdminEmail);

            if (existingSuperAdmin != null)
            {
                return; // SuperAdmin already exists
            }

            // Create SuperAdmin user
            var superAdminUser = new User
            {
                Id = Guid.NewGuid(),
                FullName = "Super Admin",
                Email = superAdminEmail,
                Phone = "+1000000000",
                PasswordHash = HashPassword("superadmin"),
                IsEmailVerified = true,
                IsPhoneVerified = true,
                Status = UserStatus.Active,
                IsTwoFactorEnabled = false,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _context.Users.AddAsync(superAdminUser);
            await _context.SaveChangesAsync();

            // Create SuperAdmin role
            var superAdminRole = new UserRole
            {
                Id = Guid.NewGuid(),
                UserId = superAdminUser.Id,
                Role = "SuperAdmin",
                CreatedAt = DateTime.UtcNow
            };

            await _context.UserRoles.AddAsync(superAdminRole);
            await _context.SaveChangesAsync();
        }

        private async Task<List<User>> SeedUsersAsync()
        {
            var users = new List<User>
            {
                new User
                {
                    Id = Guid.NewGuid(),
                    FullName = "Admin User",
                    Email = "admin@gharkhoj.com",
                    Phone = "+1234567894",
                    PasswordHash = HashPassword("AdminPass123!"),
                    IsEmailVerified = true,
                    IsPhoneVerified = true,
                    Status = UserStatus.Active,
                    IsTwoFactorEnabled = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-35),
                    UpdatedAt = DateTime.UtcNow.AddDays(-35)
                }
            };

            await _context.Users.AddRangeAsync(users);
            await _context.SaveChangesAsync();

            // Create user roles
            var userRoles = new List<UserRole>
            {
                new UserRole { Id = Guid.NewGuid(), UserId = users[0].Id, Role = "Landlord", CreatedAt = DateTime.UtcNow.AddDays(-30) },
                new UserRole { Id = Guid.NewGuid(), UserId = users[1].Id, Role = "Landlord", CreatedAt = DateTime.UtcNow.AddDays(-25) },
                new UserRole { Id = Guid.NewGuid(), UserId = users[2].Id, Role = "Tenant", CreatedAt = DateTime.UtcNow.AddDays(-20) },
                new UserRole { Id = Guid.NewGuid(), UserId = users[3].Id, Role = "Tenant", CreatedAt = DateTime.UtcNow.AddDays(-15) },
                new UserRole { Id = Guid.NewGuid(), UserId = users[4].Id, Role = "Admin", CreatedAt = DateTime.UtcNow.AddDays(-35) }
            };

            await _context.UserRoles.AddRangeAsync(userRoles);
            await _context.SaveChangesAsync();

            return users;
        }





        private async Task SeedSettingsAsync()
        {
            // Check if settings already exist
            if (await _context.Settings.AnyAsync())
            {
                return;
            }

            // Resolve a system user id to associate settings
            Guid systemUserId;
            // Prefer SuperAdmin
            var superAdminRole = await _context.UserRoles
                .AsNoTracking()
                .FirstOrDefaultAsync(ur => ur.Role.ToLower() == "superadmin");
            if (superAdminRole != null)
            {
                systemUserId = superAdminRole.UserId;
            }
            else
            {
                // Fallback to Admin
                var adminRole = await _context.UserRoles
                    .AsNoTracking()
                    .FirstOrDefaultAsync(ur => ur.Role.ToLower() == "admin");
                if (adminRole != null)
                {
                    systemUserId = adminRole.UserId;
                }
                else
                {
                    // Final fallback: any existing user
                    var anyUserId = await _context.Users
                        .AsNoTracking()
                        .Select(u => u.Id)
                        .FirstOrDefaultAsync();
                    if (anyUserId == Guid.Empty)
                    {
                        throw new InvalidOperationException("No users found to associate seeded settings. Ensure SuperAdmin seeding runs first.");
                    }
                    systemUserId = anyUserId;
                }
            }

            var settings = new List<Setting>
            {
                new Setting
                {
                    Id = Guid.NewGuid(),
                    UserId = systemUserId,
                    Key = "CompanyName",
                    Value = "GharKhoj Property Management",
                    Description = "Company name displayed in the application",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new Setting
                {
                    Id = Guid.NewGuid(),
                    UserId = systemUserId,
                    Key = "CompanyEmail",
                    Value = "info@gharkhoj.com",
                    Description = "Company contact email address",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new Setting
                {
                    Id = Guid.NewGuid(),
                    UserId = systemUserId,
                    Key = "CompanyPhone",
                    Value = "+1-800-GHARKHOJ",
                    Description = "Company contact phone number",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new Setting
                {
                    Id = Guid.NewGuid(),
                    UserId = systemUserId,
                    Key = "DefaultCurrency",
                    Value = "USD",
                    Description = "Default currency for the application",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                },
                new Setting
                {
                    Id = Guid.NewGuid(),
                    UserId = systemUserId,
                    Key = "MaintenanceMode",
                    Value = "false",
                    Description = "Enable/disable maintenance mode",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                }
            };

            await _context.Settings.AddRangeAsync(settings);
            await _context.SaveChangesAsync();
        }

        private string HashPassword(string password)
        {
            using var sha256 = SHA256.Create();
            var hashedBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
            return Convert.ToBase64String(hashedBytes);
        }
    }
}