using GroupAwards.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Data;

public class GroupAwardsDbContext(DbContextOptions<GroupAwardsDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.Email).IsRequired();
            entity.Property(u => u.PasswordHash).IsRequired();
            entity.Property(u => u.DisplayName).IsRequired();
        });
    }
}
