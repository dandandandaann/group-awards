using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using GroupAwards.Api.Data;
using Xunit;

namespace GroupAwards.Api.Tests;

public class AdminTests : ApiTestBase
{
    private async Task<(string AdminToken, string UserToken, string UserId)> SetupAsync()
    {
        // First user is admin.
        var (_, admin) = await RegisterAsync("admin@example.com");
        var (_, user) = await RegisterAsync("user@example.com");
        return (admin.GetProperty("token").GetString()!,
            user.GetProperty("token").GetString()!,
            user.GetProperty("user").GetProperty("id").GetString()!);
    }

    private void SetToken(string token) =>
        Client.DefaultRequestHeaders.Authorization = new("Bearer", token);

    [Fact]
    public async Task AdminEndpoints_NonAdmin_Returns403()
    {
        var (_, userToken, _) = await SetupAsync();
        SetToken(userToken);

        Assert.Equal(HttpStatusCode.Forbidden, (await Client.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await Client.PutAsync($"/api/admin/users/{Guid.NewGuid()}/ban", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client.PutAsJsonAsync(
            $"/api/admin/users/{Guid.NewGuid()}/password", new { newPassword = "x2" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client.PutAsJsonAsync(
            $"/api/admin/users/{Guid.NewGuid()}/global-admin", new { isGlobalAdmin = true })).StatusCode);
    }

    [Fact]
    public async Task Admin_CanListUsers_WithAwardCount()
    {
        var (adminToken, userToken, _) = await SetupAsync();

        // Non-admin creates an award.
        SetToken(userToken);
        await Client.PostAsJsonAsync("/api/awards", new { title = "Award" });

        SetToken(adminToken);
        var response = await Client.GetAsync("/api/admin/users");
        var users = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, users.GetArrayLength());
        Assert.Equal(1, users[1].GetProperty("awardCount").GetInt32());
        Assert.True(users[0].GetProperty("isGlobalAdmin").GetBoolean());
    }

    [Fact]
    public async Task Admin_Ban_User_CannotLogin()
    {
        var (adminToken, _, userId) = await SetupAsync();
        SetToken(adminToken);

        Assert.Equal(HttpStatusCode.OK,
            (await Client.PutAsync($"/api/admin/users/{userId}/ban", null)).StatusCode);

        // Banned user cannot login (FR-5).
        SetToken("");
        Client.DefaultRequestHeaders.Authorization = null;
        var login = await Client.PostAsJsonAsync("/api/auth/login",
            new { email = "user@example.com", password = "password123" });
        Assert.Equal(HttpStatusCode.Forbidden, login.StatusCode);

        // Unban restores access.
        SetToken(adminToken);
        Assert.Equal(HttpStatusCode.OK,
            (await Client.PutAsync($"/api/admin/users/{userId}/unban", null)).StatusCode);
        SetToken("");
        Client.DefaultRequestHeaders.Authorization = null;
        var loginAgain = await Client.PostAsJsonAsync("/api/auth/login",
            new { email = "user@example.com", password = "password123" });
        Assert.Equal(HttpStatusCode.OK, loginAgain.StatusCode);
    }

    [Fact]
    public async Task Admin_ResetPassword_UserLogsInWithNewPassword()
    {
        var (adminToken, _, userId) = await SetupAsync();
        SetToken(adminToken);

        var response = await Client.PutAsJsonAsync($"/api/admin/users/{userId}/password",
            new { newPassword = "brandNew123" });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        Client.DefaultRequestHeaders.Authorization = null;
        var login = await Client.PostAsJsonAsync("/api/auth/login",
            new { email = "user@example.com", password = "brandNew123" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
    }

    [Fact]
    public async Task Admin_Promote_User_GainsGlobalAdmin()
    {
        var (adminToken, userToken, userId) = await SetupAsync();
        SetToken(adminToken);

        var response = await Client.PutAsJsonAsync($"/api/admin/users/{userId}/global-admin",
            new { isGlobalAdmin = true });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Promoted user now passes admin gates.
        SetToken(userToken);
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task Admin_CannotBanSelf()
    {
        var (adminToken, _, _) = await SetupAsync();
        SetToken(adminToken);

        var me = await ReadJsonAsync(await Client.GetAsync("/api/users/me"));
        var adminId = me.GetProperty("id").GetString()!;

        Assert.Equal(HttpStatusCode.BadRequest,
            (await Client.PutAsync($"/api/admin/users/{adminId}/ban", null)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Client.PutAsJsonAsync(
            $"/api/admin/users/{adminId}/global-admin", new { isGlobalAdmin = false })).StatusCode);
    }
}
