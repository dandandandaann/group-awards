using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace GroupAwards.Api.Tests;

public class VisibilityTests : ApiTestBase
{
    private void SetToken(string? token) =>
        Client.DefaultRequestHeaders.Authorization = token is null ? null : new("Bearer", token);

    private async Task<(string Admin, string Owner, string Other)> SetupAsync()
    {
        // First registered user is the global admin.
        var admin = (await RegisterAsync("admin@example.com")).Body.GetProperty("token").GetString()!;
        var owner = (await RegisterAsync("owner@example.com")).Body.GetProperty("token").GetString()!;
        var other = (await RegisterAsync("other@example.com")).Body.GetProperty("token").GetString()!;
        return (admin, owner, other);
    }

    private async Task<(string Id, JsonElement Body)> CreateAwardAsync()
    {
        var body = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "Vis" }));
        return (body.GetProperty("id").GetString()!, body);
    }

    private Task<HttpResponseMessage> SetHiddenAsync(string id, bool hidden) =>
        Client.PutAsJsonAsync($"/api/awards/{id}/visibility", new { isHidden = hidden });

    private async Task MoveToStatusAsync(string awardId, string status)
    {
        if (status == "Draft")
        {
            return;
        }

        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/awards/{awardId}/categories", new { name = "Cat" }));
        var catId = cat.GetProperty("id").GetString();
        await Client.PostAsJsonAsync($"/api/categories/{catId}/nominees", new { name = "N1" });
        await Client.PostAsJsonAsync($"/api/categories/{catId}/nominees", new { name = "N2" });
        Assert.Equal(HttpStatusCode.OK, (await Client.PostAsync($"/api/awards/{awardId}/open", null)).StatusCode);
        if (status == "Closed")
        {
            Assert.Equal(HttpStatusCode.OK, (await Client.PostAsync($"/api/awards/{awardId}/close", null)).StatusCode);
        }
    }

    [Fact]
    public async Task NewAward_IsPublicByDefault_AndDtosCarryIsHidden()
    {
        var (_, owner, _) = await SetupAsync();
        SetToken(owner);
        var (id, created) = await CreateAwardAsync();
        Assert.False(created.GetProperty("isHidden").GetBoolean());

        var mine = await ReadJsonAsync(await Client.GetAsync("/api/awards/mine"));
        Assert.False(mine[0].GetProperty("isHidden").GetBoolean());
        var slug = created.GetProperty("slug").GetString();
        var detail = await ReadJsonAsync(await Client.GetAsync($"/api/awards/{slug}"));
        Assert.False(detail.GetProperty("isHidden").GetBoolean());

        await SetHiddenAsync(id, true);
        mine = await ReadJsonAsync(await Client.GetAsync("/api/awards/mine"));
        Assert.True(mine[0].GetProperty("isHidden").GetBoolean());
        detail = await ReadJsonAsync(await Client.GetAsync($"/api/awards/{slug}"));
        Assert.True(detail.GetProperty("isHidden").GetBoolean());
    }

    [Fact]
    public async Task VotedAwards_CarryIsHidden()
    {
        var (_, owner, other) = await SetupAsync();
        SetToken(owner);
        var (id, created) = await CreateAwardAsync();
        await MoveToStatusAsync(id, "Open");
        var slug = created.GetProperty("slug").GetString();
        var detail = await ReadJsonAsync(await Client.GetAsync($"/api/awards/{slug}"));
        var cat = detail.GetProperty("categories")[0];
        var nominee = cat.GetProperty("nominees")[0].GetProperty("id").GetString();

        SetToken(other);
        var vote = await Client.PutAsJsonAsync(
            $"/api/categories/{cat.GetProperty("id").GetString()}/vote", new { nomineeId = nominee });
        Assert.Equal(HttpStatusCode.OK, vote.StatusCode);
        var voted = await ReadJsonAsync(await Client.GetAsync("/api/awards/voted"));
        Assert.False(voted[0].GetProperty("isHidden").GetBoolean());
    }

    [Theory]
    [InlineData("Draft")]
    [InlineData("Open")]
    [InlineData("Closed")]
    public async Task Owner_CanToggle_InAnyStatus(string status)
    {
        var (_, owner, _) = await SetupAsync();
        SetToken(owner);
        var (id, _) = await CreateAwardAsync();
        await MoveToStatusAsync(id, status);

        var hide = await SetHiddenAsync(id, true);
        Assert.Equal(HttpStatusCode.OK, hide.StatusCode);
        Assert.True((await ReadJsonAsync(hide)).GetProperty("isHidden").GetBoolean());

        var show = await SetHiddenAsync(id, false);
        Assert.Equal(HttpStatusCode.OK, show.StatusCode);
        Assert.False((await ReadJsonAsync(show)).GetProperty("isHidden").GetBoolean());
    }

    [Fact]
    public async Task GlobalAdmin_CanToggleOthersAward()
    {
        var (admin, owner, _) = await SetupAsync();
        SetToken(owner);
        var (id, _) = await CreateAwardAsync();

        SetToken(admin);
        var hide = await SetHiddenAsync(id, true);
        Assert.Equal(HttpStatusCode.OK, hide.StatusCode);
        Assert.True((await ReadJsonAsync(hide)).GetProperty("isHidden").GetBoolean());
        Assert.Equal(HttpStatusCode.OK, (await SetHiddenAsync(id, false)).StatusCode);
    }

    [Fact]
    public async Task NonManager_Gets403OnPublic_404OnHidden_AndCannotChange()
    {
        var (_, owner, other) = await SetupAsync();
        SetToken(owner);
        var (id, _) = await CreateAwardAsync();

        SetToken(other);
        Assert.Equal(HttpStatusCode.Forbidden, (await SetHiddenAsync(id, true)).StatusCode);

        SetToken(owner);
        await SetHiddenAsync(id, true);

        SetToken(other);
        Assert.Equal(HttpStatusCode.NotFound, (await SetHiddenAsync(id, false)).StatusCode);

        SetToken(owner);
        var mine = await ReadJsonAsync(await Client.GetAsync("/api/awards/mine"));
        Assert.True(mine[0].GetProperty("isHidden").GetBoolean());
    }

    [Fact]
    public async Task Anonymous_Gets401_AndUnknownAwardGets404()
    {
        var (_, owner, _) = await SetupAsync();
        SetToken(owner);
        var (id, _) = await CreateAwardAsync();
        Assert.Equal(HttpStatusCode.NotFound, (await SetHiddenAsync(Guid.NewGuid().ToString(), true)).StatusCode);

        SetToken(null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SetHiddenAsync(id, true)).StatusCode);
    }
}
