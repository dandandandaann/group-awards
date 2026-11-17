using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Xunit;

namespace GroupAwards.Api.Tests;

public class VotingTests : ApiTestBase
{
    /// <summary>
    /// Creates an open award with one category ("Cat") with nominees N1, N2 (and optionally N3),
    /// returns (ownerToken, voterToken, awardId, awardSlug, categoryId, nominee1Id, nominee2Id, nominee3Id).
    /// </summary>
    private async Task<(string OwnerToken, string VoterToken, string AwardId, string AwardSlug,
        string CategoryId, string Nominee1Id, string Nominee2Id, string Nominee3Id)> SetupOpenAwardAsync(
        bool withThirdNominee = true)
    {
        var (_, owner) = await RegisterAsync("owner@example.com");
        var (_, voter) = await RegisterAsync("voter@example.com");
        var ownerToken = owner.GetProperty("token").GetString()!;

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
        string? n3 = null;
        if (withThirdNominee)
        {
            n3 = (await ReadJsonAsync(await Client.PostAsJsonAsync(
                $"/api/categories/{categoryId}/nominees", new { name = "N3" })))
                .GetProperty("id").GetString()!;
        }

        var openResponse = await Client.PostAsync($"/api/awards/{awardId}/open", null);
        Assert.True(openResponse.IsSuccessStatusCode, "Setup: open award failed");

        return (ownerToken, voter.GetProperty("token").GetString()!, awardId,
            award.GetProperty("slug").GetString()!, categoryId, n1, n2, n3!);
    }

    [Fact]
    public async Task Open_Draft_RequiresCategoriesAndTwoNominees_Each()
    {
        var (_, owner) = await RegisterAsync("owner@example.com");
        Client.DefaultRequestHeaders.Authorization = new("Bearer", owner.GetProperty("token").GetString());

        var award = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = award.GetProperty("id").GetString()!;

        // No categories at all.
        Assert.Equal(HttpStatusCode.Conflict,
            (await Client.PostAsync($"/api/awards/{awardId}/open", null)).StatusCode);

        // One category with a single nominee.
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        await Client.PostAsJsonAsync($"/api/categories/{cat.GetProperty("id").GetString()}/nominees",
            new { name = "OnlyOne" });
        Assert.Equal(HttpStatusCode.Conflict,
            (await Client.PostAsync($"/api/awards/{awardId}/open", null)).StatusCode);
    }

    [Fact]
    public async Task Open_Then_Close_TransitionsForward()
    {
        var (ownerToken, _, awardId, awardSlug, _, _, _, _) = await SetupOpenAwardAsync(withThirdNominee: false);

        // While Open, the award is publicly readable by slug (FR-17).
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync($"/api/awards/{awardSlug}")).StatusCode);

        await Client.PostAsync($"/api/awards/{awardId}/close", null);

        // Closing again (or reopening) is invalid: forward-only (FR-27).
        Assert.Equal(HttpStatusCode.Conflict,
            (await Client.PostAsync($"/api/awards/{awardId}/close", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,
            (await Client.PostAsync($"/api/awards/{awardId}/open", null)).StatusCode);
    }

    [Fact]
    public async Task Vote_Upsert_EditableWhileOpen()
    {
        var (_, voterToken, _, _, categoryId, n1, n2, _) = await SetupOpenAwardAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);

        var first = await Client.PutAsJsonAsync($"/api/categories/{categoryId}/vote",
            new { nomineeId = n1 });
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);

        // Change the vote while open (FR-29).
        var second = await Client.PutAsJsonAsync($"/api/categories/{categoryId}/vote",
            new { nomineeId = n2 });
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
    }

    [Fact]
    public async Task Vote_Rejected_WhenClosed_Or_Draft()
    {
        // Closed award.
        var (ownerToken, voterToken, awardId, _, categoryId, n1, _, _) = await SetupOpenAwardAsync();
        await Client.PostAsync($"/api/awards/{awardId}/close", null);
        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        Assert.Equal(HttpStatusCode.Conflict, (await Client.PutAsJsonAsync(
            $"/api/categories/{categoryId}/vote", new { nomineeId = n1 })).StatusCode);

        // Draft award.
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var draft = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "D" }));
        var draftId = draft.GetProperty("id").GetString()!;
        var draftCat = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/awards/{draftId}/categories", new { name = "Cat" }));
        var draftCategoryId = draftCat.GetProperty("id").GetString()!;
        var draftN1 = (await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{draftCategoryId}/nominees", new { name = "N1" })))
            .GetProperty("id").GetString()!;

        // The owner can vote in their own open award, but not in a draft (FR-30).
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        Assert.Equal(HttpStatusCode.Conflict, (await Client.PutAsJsonAsync(
            $"/api/categories/{draftCategoryId}/vote", new { nomineeId = draftN1 })).StatusCode);
    }

    [Fact]
    public async Task Vote_NomineeFromOtherCategory_Returns400()
    {
        var (_, voterToken2, _, _, cat1Id, _, _, _) = await SetupOpenAwardAsync();

        // A nominee from a *different* award (draft) does not belong to this category.
        var (_, owner) = await RegisterAsync("foreign-owner@example.com");
        Client.DefaultRequestHeaders.Authorization = new("Bearer", owner.GetProperty("token").GetString());
        var draft = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "D" }));
        var draftCat = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/awards/{draft.GetProperty("id").GetString()}/categories", new { name = "X" }));
        var foreignNomineeId = (await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{draftCat.GetProperty("id").GetString()}/nominees", new { name = "Foreign" })))
            .GetProperty("id").GetString()!;

        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken2);
        Assert.Equal(HttpStatusCode.BadRequest, (await Client.PutAsJsonAsync(
            $"/api/categories/{cat1Id}/vote", new { nomineeId = foreignNomineeId })).StatusCode);
    }

    [Fact]
    public async Task MyVotes_Roundtrip()
    {
        var (ownerToken, voterToken, awardId, _, categoryId, _, n2, _) = await SetupOpenAwardAsync();

        // Fetch the slug as the owner (FR-20 link sharing).
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var mine = await ReadJsonAsync(await Client.GetAsync("/api/awards/mine"));
        var slug = mine[0].GetProperty("slug").GetString()!;

        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        await Client.PutAsJsonAsync($"/api/categories/{categoryId}/vote", new { nomineeId = n2 });

        var myVotes = await ReadJsonAsync(
            await Client.GetAsync($"/api/awards/{slug}/my-votes"));
        var votes = myVotes.GetProperty("votes");
        Assert.Equal(1, votes.EnumerateObject().Count());
        Assert.Equal(n2, votes.GetProperty(categoryId).GetString());
    }

    [Fact]
    public async Task VotersList_OwnerOnly_NamesNotVotes()
    {
        var (ownerToken, voterToken, awardId, _, categoryId, n1, _, _) = await SetupOpenAwardAsync();

        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        await Client.PutAsJsonAsync($"/api/categories/{categoryId}/vote", new { nomineeId = n1 });
        var voterMe = await ReadJsonAsync(await Client.GetAsync("/api/users/me"));
        var voterUserId = voterMe.GetProperty("id").GetString()!;

        // Owner sees voters with names and counts (FR-38).
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var votersResponse = await Client.GetAsync($"/api/awards/{awardId}/voters");
        var voters = await ReadJsonAsync(votersResponse);
        Assert.Equal(HttpStatusCode.OK, votersResponse.StatusCode);
        Assert.Equal(1, voters.GetArrayLength());
        Assert.Equal(1, voters[0].GetProperty("votedCategoryCount").GetInt32());
        // Response shape must not contain vote contents.
        Assert.False(voters[0].TryGetProperty("nomineeId", out _));
        Assert.False(voters[0].TryGetProperty("votes", out _));

        // Non-owner is forbidden (FR-39).
        Client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await Client.GetAsync($"/api/awards/{awardId}/voters")).StatusCode);
    }
}
