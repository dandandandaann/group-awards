using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Xunit;

namespace GroupAwards.Api.Tests;

public class VotedAwardsTests : ApiTestBase
{
    /// <summary>Creates an open award for the owner with `categories` categories (2 nominees each) and returns awardId.</summary>
    private async Task<(string AwardId, string Slug)> CreateOpenAwardAsync(string ownerToken, int categories)
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "Award" }));
        var awardId = created.GetProperty("id").GetString()!;

        for (var i = 0; i < categories; i++)
        {
            var cat = await ReadJsonAsync(await Client.PostAsJsonAsync(
                $"/api/awards/{awardId}/categories", new { name = $"Categoria {i}" }));
            var categoryId = cat.GetProperty("id").GetString()!;
            await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "A" });
            await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "B" });
        }

        await Client.PostAsync($"/api/awards/{awardId}/open", null);
        return (awardId, created.GetProperty("slug").GetString()!);
    }

    private static async Task VoteAsync(HttpClient client, string voterToken, string slug, int categoryCount)
    {
        client.DefaultRequestHeaders.Authorization = new("Bearer", voterToken);
        var award = await ReadJsonAsync(await client.GetAsync($"/api/awards/{slug}"));
        var categories = award.GetProperty("categories");
        for (var i = 0; i < categoryCount; i++)
        {
            var categoryId = categories[i].GetProperty("id").GetString()!;
            var nomineeId = categories[i].GetProperty("nominees")[0].GetProperty("id").GetString()!;
            await client.PutAsJsonAsync($"/api/categories/{categoryId}/vote", new { nomineeId });
        }
    }

    [Fact]
    public async Task Voted_ReturnsOnlyAwardsWithVotes_AndCorrectCounts()
    {
        var ownerToken = (await RegisterAsync("owner@example.com")).Body.GetProperty("token").GetString()!;
        var voterToken = (await RegisterAsync("voter@example.com")).Body.GetProperty("token").GetString()!;

        var (awardA, slugA) = await CreateOpenAwardAsync(ownerToken, categories: 4);
        var (awardB, slugB) = await CreateOpenAwardAsync(ownerToken, categories: 3);

        await VoteAsync(Client, voterToken, slugA, 2);
        await VoteAsync(Client, voterToken, slugB, 1);

        var response = await Client.GetAsync("/api/awards/voted");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await ReadJsonAsync(response);

        Assert.Equal(2, body.GetArrayLength());
        var byId = body.EnumerateArray()
            .ToDictionary(a => a.GetProperty("id").GetString()!);
        Assert.Equal(2, byId[awardA].GetProperty("votedCategoryCount").GetInt32());
        Assert.Equal(4, byId[awardA].GetProperty("categoryCount").GetInt32());
        Assert.Equal(1, byId[awardB].GetProperty("votedCategoryCount").GetInt32());
        Assert.Equal(3, byId[awardB].GetProperty("categoryCount").GetInt32());
    }

    [Fact]
    public async Task Voted_ExcludesAwardWithZeroVotes()
    {
        var ownerToken = (await RegisterAsync("owner@example.com")).Body.GetProperty("token").GetString()!;
        await CreateOpenAwardAsync(ownerToken, categories: 2); // owner never votes in it

        var response = await Client.GetAsync("/api/awards/voted");
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(0, body.GetArrayLength());
    }

    [Fact]
    public async Task Voted_Unauthenticated_Returns401_AndSlugRouteNotShadowed()
    {
        var ownerToken = (await RegisterAsync("owner@example.com")).Body.GetProperty("token").GetString()!;
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var slug = created.GetProperty("slug").GetString()!;
        Client.DefaultRequestHeaders.Authorization = null;

        Assert.Equal(HttpStatusCode.Unauthorized, (await Client.GetAsync("/api/awards/voted")).StatusCode);

        // The literal "voted" route must not shadow {slug}.
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var slugResponse = await Client.GetAsync($"/api/awards/{slug}");
        Assert.Equal(HttpStatusCode.OK, slugResponse.StatusCode);
        var slugBody = await ReadJsonAsync(slugResponse);
        Assert.Equal(slug, slugBody.GetProperty("slug").GetString());
    }
}
