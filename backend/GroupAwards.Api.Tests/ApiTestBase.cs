using GroupAwards.Api.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net.Http.Json;
using System.Text.Json;

namespace GroupAwards.Api.Tests;

/// <summary>
/// Test server factory backed by a kept-open SQLite in-memory connection, so migrations
/// and unique indexes behave exactly like production (NFR-10).
/// </summary>
public class GroupAwardsApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

    public SqliteConnection Connection => _connection;

    /// <summary>Rate limiting is off for general tests; RateLimitTests turns it on via config.</summary>
    protected virtual bool RateLimitingEnabled => false;

    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
    {
        builder.UseSetting("RateLimiting:Enabled", RateLimitingEnabled ? "true" : "false");
        _connection.Open();
        builder.ConfigureServices(services =>
        {
            // Replace the file-backed DbContext registration with the in-memory connection.
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<GroupAwardsDbContext>));
            if (descriptor is not null)
            {
                services.Remove(descriptor);
            }

            services.AddDbContext<GroupAwardsDbContext>(options => options.UseSqlite(_connection));
        });
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _connection.Dispose();
        }
        base.Dispose(disposing);
    }
}

/// <summary>Base class: fresh database per test class, JSON helpers, auth helpers.</summary>
public abstract class ApiTestBase : IDisposable
{
    protected readonly GroupAwardsApiFactory Factory;
    protected readonly HttpClient Client;
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    protected ApiTestBase()
    {
        Factory = new GroupAwardsApiFactory();
        Client = Factory.CreateClient();
    }

    protected static async Task<JsonElement> ReadJsonAsync(HttpResponseMessage response)
    {
        var content = await response.Content.ReadAsStringAsync();
        return JsonDocument.Parse(content).RootElement.Clone();
    }

    protected async Task<(HttpResponseMessage Response, JsonElement Body)> RegisterAsync(
        string email, string password = "password123", string displayName = "User")
    {
        var response = await Client.PostAsJsonAsync("/api/auth/register",
            new { email, password, displayName });
        var body = await ReadJsonAsync(response);
        return (response, body);
    }

    protected async Task<string> GetTokenAsync(string email)
    {
        var (_, body) = await RegisterAsync(email);
        return body.GetProperty("token").GetString()
            ?? throw new InvalidOperationException("No token in registration response.");
    }

    protected async Task<JsonElement> RegisterAndLoginAsync(string email, string? displayName = null)
    {
        var (_, body) = await RegisterAsync(email, displayName: displayName ?? "User");
        return body;
    }

    public void Dispose() => Factory.Dispose();
}
