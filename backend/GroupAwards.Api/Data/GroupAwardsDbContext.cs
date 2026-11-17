using GroupAwards.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Data;

public class GroupAwardsDbContext(DbContextOptions<GroupAwardsDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Award> Awards => Set<Award>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Nominee> Nominees => Set<Nominee>();
    public DbSet<Vote> Votes => Set<Vote>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.Email).IsRequired();
            entity.Property(u => u.PasswordHash).IsRequired();
            entity.Property(u => u.DisplayName).IsRequired();
        });

        modelBuilder.Entity<Award>(entity =>
        {
            entity.HasIndex(a => a.Slug).IsUnique();
            entity.Property(a => a.Slug).IsRequired();
            entity.Property(a => a.Title).IsRequired();
            entity.HasOne<User>().WithMany().HasForeignKey(a => a.OwnerId);
            entity.HasMany(a => a.Categories).WithOne().HasForeignKey(c => c.AwardId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.Property(c => c.Name).IsRequired();
            entity.HasMany(c => c.Nominees).WithOne().HasForeignKey(n => n.CategoryId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Nominee>(entity =>
        {
            entity.Property(n => n.Name).IsRequired();
        });

        modelBuilder.Entity<Vote>(entity =>
        {
            entity.HasIndex(v => new { v.CategoryId, v.VoterId }).IsUnique();
            entity.HasOne<Nominee>().WithMany().HasForeignKey(v => v.NomineeId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
