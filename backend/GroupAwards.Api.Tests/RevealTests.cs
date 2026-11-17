using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Xunit;

namespace GroupAwards.Api.Tests;

public class RevealTests : ApiTestBase
{
    /// <summary>
    /// Setup: open award, 1 category, nominees N1+N2+N3, tokens ready (award still open, no votes).
    /// Returns (ownerToken, voterToken, awardId, categoryId, n1, n2, n3).
    /// </summary>
    private async Task<(string OwnerToken, string Voter2Token, string AwardId, string CategoryId,
        string Nominee1Id, string Nominee2Id, string Nominee3Id)> SetupOpenAwardAsync()
    {
        var (_, owner) = await RegisterAsync("owner@example.com");
        var (_, voter) = await RegisterAsync("voter@example.com");
        var ownerToken = owner.GetProperty("token").GetString()!;
        var voterToken = voter.GetProperty("token").GetString()!;

        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var award = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = award.GetProperty("id").GetString()!;
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        var categoryId = cat.GetProperty("id").GetString()!;
        var n1 = (await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{categoryId}/nominees", new { name = "N1" })))
            .GetProperty("id").GetString()!;
        var n2 = (await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{categoryId}/nominees", new { name = "N2" })))
            .GetProperty("id").GetString()!;
        var n3 = (await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{categoryId}/nominees", new { name = "N3" })))
            .GetProperty("id").GetString()!;

        await Client.PostAsync($"/api/awards/{awardId}/open", null);

        return (ownerToken, voterToken, awardId, categoryId, n1, n2, n3);
    }

    /// <summary>Casts a vote as the given user while open; helper for tests.</summary>
    private async Task VoteAsync(string token, string categoryId, string nomineeId)
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", token);
        await Client.PutAsJsonAsync($"/api/categories/{categoryId}/vote", new { nomineeId });
    }

    [Fact]
    public async Task Reveal_RequiresClosedAward()
    {
        // Award is Open (not closed): reveal must 409.
        var (_, owner) = await RegisterAsync("owner@example.com");
        Client.DefaultRequestHeaders.Authorization = new("Bearer", owner.GetProperty("token").GetString());
        var award = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = award.GetProperty("id").GetString()!;
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        var categoryId = cat.GetProperty("id").GetString()!;
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "N1" });
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "N2" });
        await Client.PostAsync($"/api/awards/{awardId}/open", null);

        var response = await Client.PostAsync($"/api/categories/{categoryId}/reveal", null);
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Reveal_OwnerOnly()
    {
        var (ownerToken, voterToken, awardId, categoryId, _, _, _) = await SetupOpenAwardAsync();

        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await Client.PostAsync($"/api/categories/{categoryId}/reveal", null)).StatusCode);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        Assert.Equal(HttpStatusCode.OK,
            (await Client.PostAsync($"/api/categories/{categoryId}/reveal", null)).StatusCode);
    }

    [Fact]
    public async Task Reveal_Twice_Returns409()
    {
        var (ownerToken, _, awardId, categoryId, _, _, _) = await SetupOpenAwardAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);

        Assert.Equal(HttpStatusCode.OK,
            (await Client.PostAsync($"/api/categories/{categoryId}/reveal", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,
            (await Client.PostAsync($"/api/categories/{categoryId}/reveal", null)).StatusCode);
    }

    [Fact]
    public async Task Results_Hidden_UntilRevealed()
    {
        var (_, voterToken, awardId, categoryId, _, _, _) = await SetupOpenAwardAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);

        // Non-owner (and even owner sees nothing via public endpoint) before reveal: 403.
        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await Client.GetAsync($"/api/categories/{categoryId}/results")).StatusCode);
    }

    [Fact]
    public async Task Results_Counts_AfterReveal()
    {
        var (ownerToken, voterToken, awardId, categoryId, n1, n2, _) = await SetupOpenAwardAsync();

        // Owner votes N1, voter votes N2 (owner may vote in own award, FR-28).
        await VoteAsync(ownerToken, categoryId, n1);
        await VoteAsync(voterToken, categoryId, n2);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);
        await Client.PostAsync($"/api/categories/{categoryId}/reveal", null);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        var response = await Client.GetAsync($"/api/categories/{categoryId}/results");
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var nominees = body.GetProperty("nominees");
        Assert.Equal(3, nominees.GetArrayLength());
        Assert.Equal(1, nominees[0].GetProperty("voteCount").GetInt32());
        Assert.Equal(1, nominees[1].GetProperty("voteCount").GetInt32());
        Assert.Equal(0, nominees[2].GetProperty("voteCount").GetInt32());
        Assert.Equal(2, body.GetProperty("winnerIds").GetArrayLength()); // tie N1+N2
    }

    [Fact]
    public async Task Results_Tie_ReturnsMultipleWinners()
    {
        var (ownerToken, voterToken, awardId, categoryId, n1, n2, _) = await SetupOpenAwardAsync();

        await VoteAsync(ownerToken, categoryId, n1);
        await VoteAsync(voterToken, categoryId, n2);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);
        await Client.PostAsync($"/api/categories/{categoryId}/reveal", null);

        var body = await ReadJsonAsync(await Client.GetAsync($"/api/categories/{categoryId}/results"));
        var winnerIds = body.GetProperty("winnerIds").EnumerateArray()
            .Select(w => w.GetString()).ToList();
        Assert.Contains(n1, winnerIds);
        Assert.Contains(n2, winnerIds);
        Assert.Equal(2, winnerIds.Count);
    }

    [Fact]
    public async Task Results_ZeroVotes_NoWinner()
    {
        var (ownerToken, _, awardId, categoryId, _, _, _) = await SetupOpenAwardAsync();

        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);
        await Client.PostAsync($"/api/categories/{categoryId}/reveal", null);

        var body = await ReadJsonAsync(await Client.GetAsync($"/api/categories/{categoryId}/results"));
        Assert.Equal(0, body.GetProperty("winnerIds").GetArrayLength());
        Assert.All(body.GetProperty("nominees").EnumerateArray(),
            n => Assert.Equal(0, n.GetProperty("voteCount").GetInt32()));
    }

    [Fact]
    public async Task AwardResults_OnlyRevealedCategories()
    {
        var (_, owner) = await RegisterAsync("owner@example.com");
        Client.DefaultRequestHeaders.Authorization = new("Bearer", owner.GetProperty("token").GetString());

        var award = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = award.GetProperty("id").GetString()!;
        var slug = award.GetProperty("slug").GetString()!;
        var cat1 = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "C1" }));
        var cat2 = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "C2" }));
        var cat1Id = cat1.GetProperty("id").GetString()!;
        var cat2Id = cat2.GetProperty("id").GetString()!;
        foreach (var cid in new[] { cat1Id, cat2Id })
        {
            await Client.PostAsJsonAsync($"/api/categories/{cid}/nominees", new { name = "N1" });
            await Client.PostAsJsonAsync($"/api/categories/{cid}/nominees", new { name = "N2" });
        }

        await Client.PostAsync($"/api/awards/{awardId}/open", null);
        await Client.PostAsync($"/api/awards/{awardId}/close", null);

        // Reveal only cat1.
        await Client.PostAsync($"/api/categories/{cat1Id}/reveal", null);

        var response = await Client.GetAsync($"/api/awards/{slug}/results");
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(1, body.GetArrayLength());
        Assert.Equal(cat1Id, body[0].GetProperty("categoryId").GetString());
    }
}
