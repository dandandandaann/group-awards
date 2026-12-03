using System.Text;
using GroupAwards.Api.Data;
using GroupAwards.Api.Models;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Error reporting to Bugsink (Sentry-compatible). With no Sentry:Dsn the SDK is disabled.
builder.WebHost.UseSentry(o =>
{
    o.Dsn = builder.Configuration["Sentry:Dsn"] ?? string.Empty;
    o.Environment = builder.Configuration["Sentry:Environment"] is { Length: > 0 } env ? env : "production";
    o.SendDefaultPii = false;
    o.TracesSampleRate = 0;
    o.MaxRequestBodySize = Sentry.Extensibility.RequestSize.None;
    o.MinimumEventLevel = LogLevel.Error;
    o.SetBeforeSend(GroupAwards.Api.Services.SentryScrubber.BeforeSend);
});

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

// Per-client-IP fixed-window limits on login/register. Behind Cloudflare + nginx the real IP
// is in CF-Connecting-IP (nginx forwards it); fall back to X-Real-IP, then the socket address.
var rateLimiting = builder.Configuration.GetSection("RateLimiting");
var rateLimitingEnabled = rateLimiting.GetValue("Enabled", true);
var loginPermits = rateLimiting.GetValue("LoginPermitLimit", 10);
var loginWindow = TimeSpan.FromMinutes(rateLimiting.GetValue("LoginWindowMinutes", 1.0));
var registerPermits = rateLimiting.GetValue("RegisterPermitLimit", 5);
var registerWindow = TimeSpan.FromMinutes(rateLimiting.GetValue("RegisterWindowMinutes", 10.0));

static string ClientIp(HttpContext context)
{
    var headers = context.Request.Headers;
    if (!string.IsNullOrWhiteSpace(headers["CF-Connecting-IP"]))
    {
        return headers["CF-Connecting-IP"].ToString().Trim();
    }
    if (!string.IsNullOrWhiteSpace(headers["X-Real-IP"]))
    {
        return headers["X-Real-IP"].ToString().Trim();
    }
    return context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
}

builder.Services.AddRateLimiter(options =>
{
    options.OnRejected = async (context, token) =>
    {
        var response = context.HttpContext.Response;
        response.StatusCode = StatusCodes.Status429TooManyRequests;
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            response.Headers.RetryAfter = ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString();
        }
        await response.WriteAsJsonAsync(
            new { error = "Muitas tentativas. Tente novamente em alguns minutos." }, token);
    };

    RateLimitPartition<string> Partition(HttpContext context, string name, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter($"{name}:{ClientIp(context)}", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = permits,
            Window = window,
            QueueLimit = 0,
        });

    options.AddPolicy("login", context => rateLimitingEnabled
        ? Partition(context, "login", loginPermits, loginWindow)
        : RateLimitPartition.GetNoLimiter("login"));
    options.AddPolicy("register", context => rateLimitingEnabled
        ? Partition(context, "register", registerPermits, registerWindow)
        : RateLimitPartition.GetNoLimiter("register"));
});

var app = builder.Build();

// Small-container libvips settings; reading the version here makes a missing native library fail at boot.
NetVips.Cache.Max = 0;
NetVips.Cache.MaxMem = 0;
NetVips.NetVips.Concurrency = 2;
app.Logger.LogInformation("libvips {Version} loaded.", NetVips.NetVips.Version(0) + "." + NetVips.NetVips.Version(1) + "." + NetVips.NetVips.Version(2));

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Public site info for the static frontend (About/privacy page).
app.MapGet("/api/site-info", (IConfiguration config, HttpContext context) =>
{
    context.Response.Headers.CacheControl = "public, max-age=300";
    return Results.Ok(new { contactEmail = config["Site:ContactEmail"] });
});

// Lets operators confirm error reporting end to end. Only mapped when explicitly enabled.
if (builder.Configuration.GetValue("Sentry:EnableTestEndpoint", false))
{
    app.MapGet("/api/_diagnostics/sentry-test", () =>
    {
        throw new InvalidOperationException("bugsink-api-test");
#pragma warning disable CS0162
        return Results.Ok();
#pragma warning restore CS0162
    });
}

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
