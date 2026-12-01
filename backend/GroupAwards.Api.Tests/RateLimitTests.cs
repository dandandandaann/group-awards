using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace GroupAwards.Api.Tests;

public class RateLimitTests : IDisposable
{
    private sealed class RateLimitedFactory : GroupAwardsApiFactory
    {
        protected override bool RateLimitingEnabled => true;
    }

    private readonly RateLimitedFactory _factory = new();
    private readonly HttpClient _client;

    public RateLimitTests() => _client = _factory.CreateClient();

    private Task<HttpResponseMessage> LoginAsync(string ip)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
        {
            Content = JsonContent.Create(new { email = "nobody@example.com", password = "whatever" }),
        };
        request.Headers.Add("CF-Connecting-IP", ip);
        return _client.SendAsync(request);
    }

    [Fact]
    public async Task Login_EleventhRequestInAMinute_Returns429WithRetryAfter()
    {
        for (var i = 0; i < 10; i++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync("203.0.113.1")).StatusCode);
        }

        var response = await LoginAsync("203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        Assert.True(response.Headers.Contains("Retry-After"));
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Muitas tentativas. Tente novamente em alguns minutos.", body);
        Assert.Contains("\"error\"", body);
    }

    [Fact]
    public async Task Login_DifferentClientIp_IsNotAffected()
    {
        for (var i = 0; i < 11; i++)
        {
            await LoginAsync("203.0.113.1");
        }

        var response = await LoginAsync("203.0.113.2");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }
}
