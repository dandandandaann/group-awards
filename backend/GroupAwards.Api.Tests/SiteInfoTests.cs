using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace GroupAwards.Api.Tests;

public class SiteInfoTests
{
    private sealed record SiteInfo(string ContactEmail);

    private sealed class ConfiguredFactory : GroupAwardsApiFactory
    {
        protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
        {
            builder.UseSetting("Site:ContactEmail", "custom@example.com");
            base.ConfigureWebHost(builder);
        }
    }

    [Fact]
    public async Task SiteInfo_Anonymous_ReturnsConfiguredContactEmail()
    {
        using var factory = new ConfiguredFactory();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/site-info");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("max-age=300", response.Headers.CacheControl?.ToString());
        var body = await response.Content.ReadFromJsonAsync<SiteInfo>(
            new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web));
        Assert.Equal("custom@example.com", body!.ContactEmail);
    }
}
