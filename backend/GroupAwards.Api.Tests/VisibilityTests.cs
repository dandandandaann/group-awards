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

    private record Built(string Id, string Slug, string CatId, string N1, string N2);

    /// <summary>Owner builds an award with 1 category and 2 nominees, moved to the given status.</summary>
    private async Task<Built> BuildAsync(string status)
    {
        var (id, body) = await CreateAwardAsync();
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/awards/{id}/categories", new { name = "Cat" }));
        var catId = cat.GetProperty("id").GetString()!;
        var n1 = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/categories/{catId}/nominees", new { name = "N1" }));
        var n2 = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/categories/{catId}/nominees", new { name = "N2" }));
        if (status != "Draft")
        {
            Assert.Equal(HttpStatusCode.OK, (await Client.PostAsync($"/api/awards/{id}/open", null)).StatusCode);
        }

        return new(id, body.GetProperty("slug").GetString()!, catId,
            n1.GetProperty("id").GetString()!, n2.GetProperty("id").GetString()!);
    }

    private static HttpRequestMessage Req(HttpMethod method, string url, object? body = null) =>
        new(method, url) { Content = body is null ? null : JsonContent.Create(body) };

    private static HttpRequestMessage UploadReq(string nomineeId)
    {
        var form = new MultipartFormDataContent { { new ByteArrayContent([1, 2, 3]), "file", "a.jpg" } };
        return new(HttpMethod.Post, $"/api/nominees/{nomineeId}/image") { Content = form };
    }

    private async Task<HttpStatusCode> SendAsync(HttpRequestMessage request) =>
        (await Client.SendAsync(request)).StatusCode;

    // Anonymous-reachable routes, then signed-in routes. Draft edits are open to any signed-in user.
    private static List<(bool AnonOk, HttpRequestMessage Req)> HiddenRoutes(Built b) =>
    [
        (true, Req(HttpMethod.Get, $"/api/awards/{b.Slug}")),
        (true, Req(HttpMethod.Get, $"/api/awards/{b.Slug}/results")),
        (false, Req(HttpMethod.Get, $"/api/categories/{b.CatId}/results")),
        (false, Req(HttpMethod.Get, $"/api/awards/{b.Slug}/my-votes")),
        (false, Req(HttpMethod.Put, $"/api/categories/{b.CatId}/vote", new { nomineeId = b.N1 })),
        (false, Req(HttpMethod.Put, $"/api/awards/{b.Id}", new { title = "x" })),
        (false, Req(HttpMethod.Delete, $"/api/awards/{b.Id}")),
        (false, Req(HttpMethod.Post, $"/api/awards/{b.Id}/open")),
        (false, Req(HttpMethod.Post, $"/api/awards/{b.Id}/close")),
        (false, Req(HttpMethod.Get, $"/api/awards/{b.Id}/voters")),
        (false, Req(HttpMethod.Post, $"/api/categories/{b.CatId}/reveal")),
        (false, Req(HttpMethod.Post, $"/api/awards/{b.Id}/categories", new { name = "x" })),
        (false, Req(HttpMethod.Put, $"/api/categories/{b.CatId}", new { name = "x" })),
        (false, Req(HttpMethod.Post, $"/api/categories/{b.CatId}/duplicate")),
        (false, Req(HttpMethod.Post, $"/api/categories/{b.CatId}/nominees", new { name = "x" })),
        (false, Req(HttpMethod.Put, $"/api/nominees/{b.N1}", new { name = "x" })),
        (false, UploadReq(b.N1)),
        (false, Req(HttpMethod.Delete, $"/api/nominees/{b.N2}")),
        (false, Req(HttpMethod.Delete, $"/api/categories/{b.CatId}")),
    ];

    [Theory]
    [InlineData("Draft")]
    [InlineData("Open")]
    public async Task HiddenAward_Returns404OnEveryRoute_ToNonManagers(string status)
    {
        var (_, owner, other) = await SetupAsync();
        SetToken(owner);
        var b = await BuildAsync(status);
        await SetHiddenAsync(b.Id, true);

        // Anonymous: anonymous routes 404; signed-in routes are 401 (not exposing anything).
        // Signed-in non-manager (also a Draft collaborator): 404 everywhere.
        for (var i = 0; i < 2; i++)
        {
            SetToken(i == 0 ? null : other);
            foreach (var (anonOk, req) in HiddenRoutes(b))
            {
                var expected = i == 0 && !anonOk ? HttpStatusCode.Unauthorized : HttpStatusCode.NotFound;
                Assert.True(expected == await SendAsync(req), $"{(i == 0 ? "anon" : "other")} {req.Method} {req.RequestUri}");
            }
        }

        // Nothing changed behind the 404s.
        SetToken(owner);
        var detail = await ReadJsonAsync(await Client.GetAsync($"/api/awards/{b.Slug}"));
        Assert.Equal("Vis", detail.GetProperty("title").GetString());
        Assert.Equal(2, detail.GetProperty("categories")[0].GetProperty("nominees").GetArrayLength());
    }

    [Fact]
    public async Task HiddenAward_StaysFullyAccessibleToOwnerAndGlobalAdmin()
    {
        var (admin, owner, _) = await SetupAsync();
        SetToken(owner);
        var b = await BuildAsync("Open");
        await SetHiddenAsync(b.Id, true);

        foreach (var token in new[] { owner, admin })
        {
            SetToken(token);
            Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Get, $"/api/awards/{b.Slug}")));
            Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Get, $"/api/awards/{b.Slug}/results")));
            Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Get, $"/api/awards/{b.Slug}/my-votes")));
            Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Get, $"/api/categories/{b.CatId}/results")));
            Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Get, $"/api/awards/{b.Id}/voters")));
            Assert.Equal(HttpStatusCode.OK,
                await SendAsync(Req(HttpMethod.Put, $"/api/categories/{b.CatId}/vote", new { nomineeId = b.N1 })));
        }

        // Owner still sees it in "mine", and can close it and open Palco data.
        SetToken(owner);
        var mine = await ReadJsonAsync(await Client.GetAsync("/api/awards/mine"));
        Assert.Equal(b.Id, mine[0].GetProperty("id").GetString());
        Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Post, $"/api/awards/{b.Id}/close")));
    }

    [Fact]
    public async Task Draft_HiddenEdits_ByManagersStillWork()
    {
        var (admin, owner, _) = await SetupAsync();
        SetToken(owner);
        var b = await BuildAsync("Draft");
        await SetHiddenAsync(b.Id, true);

        foreach (var token in new[] { owner, admin })
        {
            SetToken(token);
            Assert.Equal(HttpStatusCode.OK,
                await SendAsync(Req(HttpMethod.Put, $"/api/nominees/{b.N1}", new { name = "Renamed" })));
            Assert.Equal(HttpStatusCode.Created,
                await SendAsync(Req(HttpMethod.Post, $"/api/categories/{b.CatId}/duplicate")));
        }
    }

    [Fact]
    public async Task HiddenAward_VotedList_FiltersForVoter_AndUnhidingRestoresEverythingWithVotesKept()
    {
        var (_, owner, other) = await SetupAsync();
        SetToken(owner);
        var b = await BuildAsync("Open");

        SetToken(other);
        Assert.Equal(HttpStatusCode.OK,
            await SendAsync(Req(HttpMethod.Put, $"/api/categories/{b.CatId}/vote", new { nomineeId = b.N1 })));

        SetToken(owner);
        await SetHiddenAsync(b.Id, true);

        SetToken(other);
        Assert.Equal(0, (await ReadJsonAsync(await Client.GetAsync("/api/awards/voted"))).GetArrayLength());
        Assert.Equal(HttpStatusCode.NotFound,
            await SendAsync(Req(HttpMethod.Put, $"/api/categories/{b.CatId}/vote", new { nomineeId = b.N2 })));

        SetToken(owner);
        await SetHiddenAsync(b.Id, false);

        SetToken(other);
        var voted = await ReadJsonAsync(await Client.GetAsync("/api/awards/voted"));
        Assert.Equal(1, voted.GetArrayLength());
        var mv = await ReadJsonAsync(await Client.GetAsync($"/api/awards/{b.Slug}/my-votes"));
        Assert.Equal(b.N1, mv.GetProperty("votes").GetProperty(b.CatId).GetString());
        Assert.Equal(HttpStatusCode.OK, await SendAsync(Req(HttpMethod.Get, $"/api/awards/{b.Slug}")));

        // Counted after un-hiding.
        SetToken(owner);
        var results = await ReadJsonAsync(await Client.GetAsync($"/api/categories/{b.CatId}/results"));
        Assert.Equal(1, results.GetProperty("nominees")[0].GetProperty("voteCount").GetInt32());
    }
}
