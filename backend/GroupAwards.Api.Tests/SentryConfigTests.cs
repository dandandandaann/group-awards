using System.Net;
using GroupAwards.Api.Services;
using Sentry;
using Sentry.Protocol;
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
        Assert.Contains("bugsink-api-test", await response.Content.ReadAsStringAsync());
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

    [Fact]
    public void BeforeSend_ClearsEnvDataAndKeepsOnlyAllowedHeaders()
    {
        var evt = new SentryEvent { Request = { Data = "body" } };
        evt.Request.Env["REMOTE_ADDR"] = "1.2.3.4";
        evt.Request.Headers["accept"] = "a";
        evt.Request.Headers["User-Agent"] = "ua";
        evt.Request.Headers["Content-Type"] = "t";
        evt.Request.Headers["Referer"] = "https://x/awards/secret";
        evt.Request.Headers["X-Custom"] = "c";

        var result = SentryScrubber.BeforeSend(evt, new SentryHint())!;

        Assert.Empty(result.Request.Env);
        Assert.Null(result.Request.Data);
        Assert.Equal(["accept", "content-type", "user-agent"], result.Request.Headers.Keys.Select(k => k.ToLowerInvariant()).Order());
    }

    [Fact]
    public void BeforeSend_ScrubsSlugEverywhere()
    {
        var evt = new SentryEvent
        {
            Message = new SentryMessage { Message = "bad /awards/s1", Formatted = "bad /awards/s2" },
            TransactionName = "GET /api/awards/s3",
            SentryExceptions = [new SentryException { Value = "not found /awards/s4/x" }],
        };
        evt.SetExtra("k", "/awards/s5");
        evt.SetTag("t", "/awards/s6");

        var result = SentryScrubber.BeforeSend(evt, new SentryHint())!;

        Assert.Equal("bad /awards/:slug", result.Message!.Message);
        Assert.Equal("bad /awards/:slug", result.Message.Formatted);
        Assert.Equal("GET /api/awards/:slug", result.TransactionName);
        Assert.Equal("not found /awards/:slug/x", result.SentryExceptions!.Single().Value);
        Assert.Equal("/awards/:slug", result.Extra["k"]);
        Assert.Equal("/awards/:slug", result.Tags["t"]);
    }

    [Fact]
    public void BeforeBreadcrumb_ScrubsMessageAndData()
    {
        var crumb = new Breadcrumb("GET /awards/secret", "http",
            new Dictionary<string, string> { ["url"] = "https://x/awards/secret/results" }, "cat", BreadcrumbLevel.Info);

        var result = SentryScrubber.BeforeBreadcrumb(crumb, new SentryHint())!;

        Assert.Equal("GET /awards/:slug", result.Message);
        Assert.Equal("https://x/awards/:slug/results", result.Data!["url"]);
        Assert.Equal("cat", result.Category);
    }

    [Fact]
    public void BeforeSend_WithoutRequest_DoesNotThrow() =>
        Assert.NotNull(SentryScrubber.BeforeSend(new SentryEvent(), new SentryHint()));

    [Theory]
    [InlineData("/awards/mine?x=1")]
    [InlineData("/awards/voted/")]
    [InlineData("/Awards/Mine")]
    public void ScrubSlug_KeepsFixedRoutes(string input) =>
        Assert.Equal(input, SentryScrubber.ScrubSlug(input));

    [Theory]
    [InlineData("/api/awards/my-slug", "/api/awards/:slug")]
    [InlineData("/api/awards/my-slug/my-votes", "/api/awards/:slug/my-votes")]
    [InlineData("/awards/my-slug", "/awards/:slug")]
    [InlineData("/api/awards/mine", "/api/awards/mine")]
    [InlineData("/api/awards/voted", "/api/awards/voted")]
    public void ScrubSlug_ReplacesSlugOnly(string input, string expected) =>
        Assert.Equal(expected, SentryScrubber.ScrubSlug(input));
}
