using System.Text;
using GroupAwards.Api.Data;
using GroupAwards.Api.Models;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddDbContext<GroupAwardsDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddSingleton<PasswordHasher<User>>();
builder.Services.AddSingleton<ImageStorageService>();
builder.Services.AddScoped<TokenService>();

var jwt = builder.Configuration.GetSection("Jwt");
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                jwt["Key"] ?? throw new InvalidOperationException("Jwt:Key is not configured."))),
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Public nominee image serving (FR-40, NFR-6): content type stored at upload, served verbatim,
// nosniff, no path traversal (service sanitizes the filename).
app.MapGet("/uploads/{fileName}", async (string fileName, ImageStorageService images,
    GroupAwardsDbContext db, HttpContext context) =>
{
    var nominee = await db.Nominees.AsNoTracking()
        .FirstOrDefaultAsync(n => n.ImagePath == fileName);
    if (nominee is null || !images.Exists(fileName))
    {
        return Results.NotFound();
    }

    context.Response.Headers.XContentTypeOptions = "nosniff";
    return Results.File(images.GetFullPath(fileName),
        nominee.ImageContentType ?? "application/octet-stream");
});

// Apply migrations and enable WAL mode on startup (NFR-3).
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<GroupAwardsDbContext>();
    db.Database.Migrate();
    db.Database.ExecuteSqlRaw("PRAGMA journal_mode=WAL;");
}

app.Run();

// Expose for WebApplicationFactory-based integration tests.
public partial class Program;
