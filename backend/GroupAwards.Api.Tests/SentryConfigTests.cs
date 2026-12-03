using System.Net;
using GroupAwards.Api.Services;
using Sentry;
using Xunit;

namespace GroupAwards.Api.Tests;

public class SentryConfigTests
{
    private sealed class DiagnosticsFactory(bool enabled) : GroupAwardsApiFactory
    {
        protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
        {
            builder.UseSetting("Sentry:EnableTestEndpoint", enabled ? "true" : "false");
            base.ConfigureWebHost(builder);
        }
    }

    [Fact]
    public async Task App_StartsWithoutDsn()
    {
        using var factory = new DiagnosticsFactory(false);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/site-info");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task TestEndpoint_FlagOff_Returns404()
    {
        using var factory = new DiagnosticsFactory(false);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/_diagnostics/sentry-test");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task TestEndpoint_FlagOn_Returns500()
    {
        using var factory = new DiagnosticsFactory(true);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/_diagnostics/sentry-test");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
    }

    [Fact]
    public void BeforeSend_RemovesPersonalDataAndSlug()
    {
        var evt = new SentryEvent
        {
            User = new SentryUser { Id = "1", Email = "a@b.c", IpAddress = "1.2.3.4" },
            Request =
            {
                Url = "https://x.example/api/awards/secret-slug/results",
                QueryString = "token=abc",
                Cookies = "session=abc",
            },
        };
        evt.Request.Headers["Authorization"] = "Bearer abc";
        evt.Request.Headers["cookie"] = "session=abc";
        evt.Request.Headers["CF-Connecting-IP"] = "1.2.3.4";
        evt.Request.Headers["X-Forwarded-For"] = "1.2.3.4";
        evt.Request.Headers["Accept"] = "application/json";

        var result = SentryScrubber.BeforeSend(evt, new SentryHint())!;

        Assert.Null(result.Request.QueryString);
        Assert.Null(result.Request.Cookies);
        Assert.Equal(["Accept"], result.Request.Headers.Keys);
        Assert.Null(result.User.Id);
        Assert.Null(result.User.Email);
        Assert.Null(result.User.IpAddress);
        Assert.Equal("https://x.example/api/awards/:slug/results", result.Request.Url);
    }

    [Theory]
    [InlineData("/api/awards/my-slug", "/api/awards/:slug")]
    [InlineData("/api/awards/my-slug/my-votes", "/api/awards/:slug/my-votes")]
    [InlineData("/awards/my-slug", "/awards/:slug")]
    [InlineData("/api/awards/mine", "/api/awards/mine")]
    [InlineData("/api/awards/voted", "/api/awards/voted")]
    public void ScrubSlug_ReplacesSlugOnly(string input, string expected) =>
        Assert.Equal(expected, SentryScrubber.ScrubSlug(input));
}
