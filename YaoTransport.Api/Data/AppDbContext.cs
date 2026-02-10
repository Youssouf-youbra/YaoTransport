using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using YaoTransport.Api.Entities;

namespace YaoTransport.Api.Data
{
    public class AppDbContext
        : IdentityDbContext<IdentityUser<Guid>, IdentityRole<Guid>, Guid>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        // ===================== DbSets =====================
        public DbSet<Driver> Drivers => Set<Driver>();
        public DbSet<Employee> Employees => Set<Employee>();
        public DbSet<Truck> Trucks => Set<Truck>();
        public DbSet<MaintenanceRecord> MaintenanceRecords => Set<MaintenanceRecord>();
        public DbSet<Trip> Trips => Set<Trip>();

        // ===================== Model config =====================
        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // ---------- TRUCK ----------
            builder.Entity<Truck>(entity =>
            {
                entity.HasKey(t => t.Id);

                entity.Property(t => t.PlateNumber)
                    .IsRequired()
                    .HasMaxLength(30);

                entity.HasIndex(t => t.PlateNumber)
                    .IsUnique();
            });

            // ---------- MAINTENANCE ----------
            builder.Entity<MaintenanceRecord>(entity =>
            {
                entity.HasKey(m => m.Id);

                entity.Property(m => m.Type)
                    .IsRequired()
                    .HasMaxLength(50);

                entity.Property(m => m.Reason)
                    .IsRequired()
                    .HasMaxLength(200);

                entity.Property(m => m.Cost)
                    .HasColumnType("numeric(12,2)");

                entity.HasOne(m => m.Truck)
                    .WithMany(t => t.MaintenanceRecords)
                    .HasForeignKey(m => m.TruckId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // ---------- EMPLOYEE ----------
            builder.Entity<Employee>(entity =>
            {
                entity.HasKey(e => e.Id);

                entity.Property(e => e.FirstName)
                    .IsRequired()
                    .HasMaxLength(80);

                entity.Property(e => e.LastName)
                    .IsRequired()
                    .HasMaxLength(80);

                entity.Property(e => e.Email)
                    .IsRequired()
                    .HasMaxLength(150);

                entity.HasIndex(e => e.Email)
                    .IsUnique();

                entity.Property(e => e.Phone)
                    .HasMaxLength(30);

                entity.Property(e => e.Role)
                    .IsRequired()
                    .HasMaxLength(30);

                entity.Property(e => e.Status)
                    .IsRequired()
                    .HasMaxLength(20);
            });

            // ---------- TRIP ----------
            builder.Entity<Trip>(entity =>
            {
                entity.HasKey(t => t.Id);

                entity.Property(t => t.Route)
                    .IsRequired()
                    .HasMaxLength(120);

                entity.Property(t => t.Status)
                    .IsRequired()
                    .HasMaxLength(30);

                entity.Property(t => t.NetProfit)
                    .HasColumnType("numeric(18,2)");

                entity.HasOne(t => t.Truck)
                    .WithMany()
                    .HasForeignKey(t => t.TruckId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasIndex(t => new { t.TruckId, t.TripDate });
            });
        }
    }
}
