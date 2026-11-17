using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using GroupAwards.Api.Data;
using Xunit;

namespace GroupAwards.Api.Tests;

public class AuthTests : ApiTestBase
{
    [Fact]
    public async Task Register_FirstUser_IsGlobalAdmin()
    {
        var (response, body) = await RegisterAsync("admin@example.com", displayName: "Admin");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.True(body.GetProperty("user").GetProperty("isGlobalAdmin").GetBoolean());
        Assert.False(string.IsNullOrEmpty(body.GetProperty("token").GetString()));
    }

    [Fact]
    public async Task Register_SecondUser_IsRegularUser()
    {
        await RegisterAsync("first@example.com");
        var (response, body) = await RegisterAsync("second@example.com");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.False(body.GetProperty("user").GetProperty("isGlobalAdmin").GetBoolean());
    }

    [Fact]
    public async Task Register_DuplicateEmail_Returns409()
    {
        await RegisterAsync("dup@example.com");
        var (response, _) = await RegisterAsync("dup@example.com");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Login_ValidCredentials_ReturnsJwt()
    {
        await RegisterAsync("login@example.com", password: "secret123");
        var response = await Client.PostAsJsonAsync("/api/auth/login",
            new { email = "login@example.com", password = "secret123" });
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.False(string.IsNullOrEmpty(body.GetProperty("token").GetString()));
    }

    [Fact]
    public async Task Login_WrongPassword_Returns401()
    {
        await RegisterAsync("wrongpw@example.com", password: "correct1");
        var response = await Client.PostAsJsonAsync("/api/auth/login",
            new { email = "wrongpw@example.com", password = "incorrect" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_BannedUser_Returns403()
    {
        await RegisterAsync("banned@example.com");

        // Ban the user directly in the database (ban endpoint arrives in Task 6).
        using (var scope = Factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<GroupAwardsDbContext>();
            var user = await db.Users.SingleAsync(u => u.Email == "banned@example.com");
            user.IsBanned = true;
            await db.SaveChangesAsync();
        }

        var response = await Client.PostAsJsonAsync("/api/auth/login",
            new { email = "banned@example.com", password = "password123" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Me_WithoutToken_Returns401()
    {
        var response = await Client.GetAsync("/api/users/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_WithToken_ReturnsProfile()
    {
        var body = await RegisterAndLoginAsync("me@example.com", displayName: "Me Test");
        Client.DefaultRequestHeaders.Authorization =
            new("Bearer", body.GetProperty("token").GetString());

        var response = await Client.GetAsync("/api/users/me");
        var me = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("me@example.com", me.GetProperty("email").GetString());
        Assert.Equal("Me Test", me.GetProperty("displayName").GetString());
    }
}
