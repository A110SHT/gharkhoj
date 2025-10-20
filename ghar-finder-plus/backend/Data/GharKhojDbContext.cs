using Microsoft.EntityFrameworkCore;
using GharKhoj.Api.Models;

namespace GharKhoj.Api.Data
{
    public class GharKhojDbContext : DbContext
    {
        public GharKhojDbContext(DbContextOptions<GharKhojDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<UserRole> UserRoles { get; set; }
        public DbSet<Property> Properties { get; set; }
        public DbSet<Floor> Floors { get; set; }
        public DbSet<Unit> Units { get; set; }
        public DbSet<Tenant> Tenants { get; set; }
        public DbSet<Invoice> Invoices { get; set; }
        public DbSet<InvoiceItem> InvoiceItems { get; set; }
        public DbSet<Payment> Payments { get; set; }
        public DbSet<UsageHistory> UsageHistories { get; set; }
        public DbSet<MeterReading> MeterReadings { get; set; }
        public DbSet<Setting> Settings { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }
        public DbSet<TenantLinkRequest> TenantLinkRequests { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure enum conversions
            modelBuilder.Entity<UserRole>()
                .Property(e => e.Role)
                .HasConversion<string>();

            modelBuilder.Entity<UsageHistory>()
                .Property(e => e.ChargeType)
                .HasConversion<string>();

            modelBuilder.Entity<MeterReading>()
                .Property(e => e.ReadingType)
                .HasConversion<string>();

            // Configure array properties - use JSON for SQLite compatibility
            modelBuilder.Entity<Property>()
                .Property(e => e.Images)
                .HasConversion(
                    v => string.Join(',', v ?? new string[0]),
                    v => v.Split(',', StringSplitOptions.RemoveEmptyEntries));

            modelBuilder.Entity<Property>()
                .Property(e => e.Amenities)
                .HasConversion(
                    v => string.Join(',', v ?? new string[0]),
                    v => v.Split(',', StringSplitOptions.RemoveEmptyEntries));

            modelBuilder.Entity<Unit>()
                .Property(e => e.Images)
                .HasConversion(
                    v => string.Join(',', v ?? new string[0]),
                    v => v.Split(',', StringSplitOptions.RemoveEmptyEntries));

            // Configure indexes for better performance
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<UserRole>()
                .HasIndex(ur => new { ur.UserId, ur.Role })
                .IsUnique();

            modelBuilder.Entity<Property>()
                .HasIndex(p => p.OwnerId);

            modelBuilder.Entity<Tenant>()
                .HasIndex(t => new { t.PropertyId, t.UserId });

            modelBuilder.Entity<Invoice>()
                .HasIndex(i => i.InvoiceNumber)
                .IsUnique();

            modelBuilder.Entity<Setting>()
                .HasIndex(s => new { s.UserId, s.Key })
                .IsUnique();

            // Configure AuditLog indexes for better performance
            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => al.UserId);

            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => al.EventType);

            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => al.CreatedAt);

            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => new { al.EntityId, al.EntityType });

            // Configure TenantLinkRequest indexes
            modelBuilder.Entity<TenantLinkRequest>()
                .HasIndex(tlr => new { tlr.PropertyId, tlr.InviterUserId, tlr.Status });

            modelBuilder.Entity<TenantLinkRequest>()
                .HasIndex(tlr => tlr.Token)
                .IsUnique();

            // Configure relationships
            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.User)
                .WithMany(u => u.UserRoles)
                .HasForeignKey(ur => ur.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Property>()
                .HasOne(p => p.Owner)
                .WithMany(u => u.Properties)
                .HasForeignKey(p => p.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Property>()
                .HasMany(p => p.Floors)
                .WithOne(f => f.Property)
                .HasForeignKey(f => f.PropertyId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Tenant>()
                .HasOne(t => t.Property)
                .WithMany(p => p.Tenants)
                .HasForeignKey(t => t.PropertyId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Floor>()
                .HasMany(f => f.Units)
                .WithOne(u => u.Floor)
                .HasForeignKey(u => u.FloorId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Tenant>()
                .HasOne(t => t.User)
                .WithMany(u => u.Tenants)
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<TenantLinkRequest>()
                .HasOne(tlr => tlr.Property)
                .WithMany(p => p.TenantLinkRequests)
                .HasForeignKey(tlr => tlr.PropertyId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<TenantLinkRequest>()
                .HasOne(tlr => tlr.InviterUser)
                .WithMany()
                .HasForeignKey(tlr => tlr.InviterUserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<TenantLinkRequest>()
                .HasOne(tlr => tlr.InviteeUser)
                .WithMany()
                .HasForeignKey(tlr => tlr.InviteeUserId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Invoice>()
                .HasOne(i => i.Property)
                .WithMany(p => p.Invoices)
                .HasForeignKey(i => i.PropertyId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Invoice>()
                .HasOne(i => i.Tenant)
                .WithMany(t => t.Invoices)
                .HasForeignKey(i => i.TenantId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Invoice>()
                .HasOne(i => i.IssuedByUser)
                .WithMany(u => u.Invoices)
                .HasForeignKey(i => i.IssuedBy)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InvoiceItem>()
                .HasOne(ii => ii.Invoice)
                .WithMany(i => i.InvoiceItems)
                .HasForeignKey(ii => ii.InvoiceId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Payment>()
                .HasOne(p => p.Invoice)
                .WithMany(i => i.Payments)
                .HasForeignKey(p => p.InvoiceId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Payment>()
                .HasOne(p => p.Tenant)
                .WithMany(t => t.Payments)
                .HasForeignKey(p => p.TenantId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<UsageHistory>()
                .HasOne(uh => uh.Property)
                .WithMany(p => p.UsageHistories)
                .HasForeignKey(uh => uh.PropertyId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<UsageHistory>()
                .HasOne(uh => uh.Tenant)
                .WithMany(t => t.UsageHistories)
                .HasForeignKey(uh => uh.TenantId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<UsageHistory>()
                .HasOne(uh => uh.FloorUnit)
                .WithMany()
                .HasForeignKey(uh => uh.FloorUnitId)
                .OnDelete(DeleteBehavior.SetNull);

            // Ensure only one active usage per property/tenant/charge type
            modelBuilder.Entity<UsageHistory>()
                .HasIndex(uh => new { uh.PropertyId, uh.TenantId, uh.ChargeType })
                .HasFilter("\"IsActive\" = true AND \"TenantId\" IS NOT NULL")
                .IsUnique();

            // Ensure only one active usage per property/unit/charge type when tenant is not specified
            modelBuilder.Entity<UsageHistory>()
                .HasIndex(uh => new { uh.PropertyId, uh.FloorUnitId, uh.ChargeType })
                .HasFilter("\"IsActive\" = true AND \"TenantId\" IS NULL AND \"FloorUnitId\" IS NOT NULL")
                .IsUnique();

            // Ensure only one active usage per property/charge type at property-level (no tenant, no unit)
            modelBuilder.Entity<UsageHistory>()
                .HasIndex(uh => new { uh.PropertyId, uh.ChargeType })
                .HasFilter("\"IsActive\" = true AND \"TenantId\" IS NULL AND \"FloorUnitId\" IS NULL")
                .IsUnique();

            modelBuilder.Entity<MeterReading>()
                .HasOne(mr => mr.Property)
                .WithMany(p => p.MeterReadings)
                .HasForeignKey(mr => mr.PropertyId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<MeterReading>()
                .HasOne(mr => mr.RecordedByUser)
                .WithMany(u => u.MeterReadings)
                .HasForeignKey(mr => mr.RecordedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // Link meter readings to a specific floor unit when provided
            modelBuilder.Entity<MeterReading>()
                .HasOne(mr => mr.FloorUnit)
                .WithMany()
                .HasForeignKey(mr => mr.FloorUnitId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Setting>()
                .HasOne(s => s.User)
                .WithMany(u => u.Settings)
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            // Configure AuditLog relationships
            modelBuilder.Entity<AuditLog>()
                .HasOne(al => al.User)
                .WithMany()
                .HasForeignKey(al => al.UserId)
                .OnDelete(DeleteBehavior.SetNull);
        }
    }
}