using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using GroupAwards.Api.Data;
using GroupAwards.Api.Services;
using Xunit;

namespace GroupAwards.Api.Tests;

public class AwardTests : ApiTestBase
{
    /// <summary>Registers two users (admin = first) and returns their tokens.</summary>
    private async Task<(string OwnerToken, string OtherToken)> SetupTwoUsersAsync()
    {
        var (_, admin) = await RegisterAsync("owner@example.com");
        var (_, other) = await RegisterAsync("other@example.com");
        return (admin.GetProperty("token").GetString()!, other.GetProperty("token").GetString()!);
    }

    [Fact]
    public async Task CreateAward_ReturnsDraftWithSlug()
    {
        var token = (await SetupTwoUsersAsync()).OwnerToken;
        Client.DefaultRequestHeaders.Authorization = new("Bearer", token);

        var response = await Client.PostAsJsonAsync("/api/awards",
            new { title = "Oscar da Família", description = "Prêmios anuais" });
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(0, body.GetProperty("status").GetInt32()); // AwardStatus.Draft
        Assert.Equal("oscar-da-familia", body.GetProperty("slug").GetString());
    }

    private async Task<HttpResponseMessage> CreateAsync(string title, string? slug = null) =>
        await Client.PostAsJsonAsync("/api/awards", new { title, slug });

    private async Task<string> CreateSlugAsync(string title, string? slug = null)
    {
        var response = await CreateAsync(title, slug);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await ReadJsonAsync(response)).GetProperty("slug").GetString()!;
    }

    [Fact]
    public async Task CreateAward_CustomSlug_IsNormalizedAndUsed()
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);

        Assert.Equal("festa-2026", await CreateSlugAsync("Qualquer", "  Festa-2026 "));
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync("/api/awards/festa-2026")).StatusCode);
    }

    [Fact]
    public async Task CreateAward_DuplicateOrReservedCustomSlug_Returns409()
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);
        await CreateSlugAsync("Primeiro", "meu-award");

        Assert.Equal(HttpStatusCode.Conflict, (await CreateAsync("Segundo", "meu-award")).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await CreateAsync("Segundo", "MEU-AWARD")).StatusCode);
        foreach (var reserved in new[] { "novo", "Novo", "mine", "voted" })
        {
            Assert.Equal(HttpStatusCode.Conflict, (await CreateAsync("X", reserved)).StatusCode);
        }
    }

    [Theory]
    [InlineData("ab")]
    [InlineData("-abc")]
    [InlineData("abc-")]
    [InlineData("a--b")]
    [InlineData("com espaço")]
    [InlineData("família")]
    [InlineData("a/b")]
    [InlineData("a_b")]
    [InlineData("🎉🎉🎉")]
    public async Task CreateAward_InvalidCustomSlug_Returns400(string slug)
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);

        var response = await CreateAsync("Título", slug);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Link inválido", (await ReadJsonAsync(response)).GetProperty("error").GetString());
    }

    [Fact]
    public async Task CreateAward_CustomSlug_TooLong_Returns400()
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);

        Assert.Equal(HttpStatusCode.BadRequest, (await CreateAsync("T", new string('a', 61))).StatusCode);
        Assert.Equal(new string('a', 60), await CreateSlugAsync("T", new string('a', 60)));
    }

    [Fact]
    public async Task CreateAward_SameTitleTwice_SecondGetsNumericSuffix()
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);

        Assert.Equal("oscar-da-familia", await CreateSlugAsync("Oscar da Família"));
        Assert.Matches("^oscar-da-familia-[0-9]{4}$", await CreateSlugAsync("Oscar da Família"));
    }

    [Fact]
    public async Task CreateAward_TitleDerivedSlug_EdgeCases()
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);

        // Accents, punctuation and uppercase collapse to single hyphens.
        Assert.Equal("melhores-do-ano-sao-joao", await CreateSlugAsync("  Melhores do Ano!!! (São João) "));
        // Nothing usable left: random 12-char slug.
        Assert.Matches("^[a-z0-9]{12}$", await CreateSlugAsync("🎉🏆"));
        Assert.Matches("^[a-z0-9]{12}$", await CreateSlugAsync("A"));
        // Long title is cut to 60 without a trailing hyphen; its suffixed twin also fits.
        var longTitle = string.Join(" ", Enumerable.Repeat("palavra", 20));
        var first = await CreateSlugAsync(longTitle);
        Assert.True(first.Length <= 60 && !first.EndsWith('-'));
        var second = await CreateSlugAsync(longTitle);
        Assert.True(second.Length <= 60);
        Assert.Matches("-[0-9]{4}$", second);
        // A title that slugifies to a reserved word gets a suffix.
        Assert.Matches("^novo-[0-9]{4}$", await CreateSlugAsync("Novo"));
    }

    [Fact]
    public async Task UpdateAward_CannotChangeSlug()
    {
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);
        var created = await ReadJsonAsync(await CreateAsync("Original", "fixo"));
        var awardId = created.GetProperty("id").GetString()!;

        var response = await Client.PutAsJsonAsync($"/api/awards/{awardId}",
            new { title = "Renomeado", slug = "outro" });
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("fixo", body.GetProperty("slug").GetString());
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync("/api/awards/fixo")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Client.GetAsync("/api/awards/outro")).StatusCode);
    }

    [Fact]
    public async Task SlugUniqueIndex_ViolationMessage_NamesAwardsSlug()
    {
        // AwardsController retries on a lost insert race by matching this SQLite error.
        Client.DefaultRequestHeaders.Authorization = new("Bearer", (await SetupTwoUsersAsync()).OwnerToken);
        await CreateSlugAsync("T", "corrida");

        using var scope = Factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<GroupAwardsDbContext>();
        var ownerId = db.Users.First().Id;
        db.Awards.Add(new GroupAwards.Api.Models.Award { OwnerId = ownerId, Slug = "corrida", Title = "Dup" });

        var ex = await Assert.ThrowsAsync<Microsoft.EntityFrameworkCore.DbUpdateException>(() => db.SaveChangesAsync());
        var sqlite = Assert.IsType<Microsoft.Data.Sqlite.SqliteException>(ex.InnerException);
        Assert.Equal(19, sqlite.SqliteErrorCode);
        Assert.Contains("Awards.Slug", sqlite.Message);
    }

    [Fact]
    public async Task GetAward_BySlug_Draft_VisibleToSignedInLinkHolder_HiddenFromAnonymous()
    {
        var (ownerToken, otherToken) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards",
            new { title = "Secreto" }));
        var slug = created.GetProperty("slug").GetString()!;

        // Signed-in non-owner with the link sees the Draft (collaborator).
        Client.DefaultRequestHeaders.Authorization = new("Bearer", otherToken);
        Assert.Equal(HttpStatusCode.OK, (await Client.GetAsync($"/api/awards/{slug}")).StatusCode);

        // Anonymous sees 404.
        Client.DefaultRequestHeaders.Authorization = null;
        Assert.Equal(HttpStatusCode.NotFound, (await Client.GetAsync($"/api/awards/{slug}")).StatusCode);
    }

    [Fact]
    public async Task GetAward_BySlug_Open_ReturnsCategoriesAndNominees()
    {
        var (ownerToken, otherToken) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);

        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var slug = created.GetProperty("slug").GetString()!;
        var awardId = created.GetProperty("id").GetString()!;

        var catResponse = await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Melhor filme" });
        var cat = await ReadJsonAsync(catResponse);
        var categoryId = cat.GetProperty("id").GetString()!;
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "Filme A" });
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "Filme B" });
        await Client.PostAsync($"/api/awards/{awardId}/open", null);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", otherToken);
        var response = await Client.GetAsync($"/api/awards/{slug}");
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var categories = body.GetProperty("categories");
        Assert.Equal(1, categories.GetArrayLength());
        Assert.Equal(2, categories[0].GetProperty("nominees").GetArrayLength());
    }

    [Fact]
    public async Task CategoryCrud_DraftOnly()
    {
        var (ownerToken, _) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);

        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;

        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        var categoryId = cat.GetProperty("id").GetString()!;
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "N1" });
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "N2" });

        // Open: structure locks (FR-24).
        await Client.PostAsync($"/api/awards/{awardId}/open", null);

        Assert.Equal(HttpStatusCode.Conflict, (await Client.PostAsJsonAsync(
            $"/api/awards/{awardId}/categories", new { name = "Cat2" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await Client.PutAsJsonAsync(
            $"/api/categories/{categoryId}", new { name = "Renamed" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await Client.DeleteAsync(
            $"/api/categories/{categoryId}")).StatusCode);
    }

    [Fact]
    public async Task UpdateCategory_SetsKeepsAndClearsDescription()
    {
        var (ownerToken, _) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);

        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        var categoryId = cat.GetProperty("id").GetString()!;
        Assert.Equal(JsonValueKind.Null, cat.GetProperty("description").ValueKind);

        // Set: trimmed.
        var set = await ReadJsonAsync(await Client.PutAsJsonAsync($"/api/categories/{categoryId}",
            new { name = " Melhor café ", description = "  Quem faz o melhor café do escritório  " }));
        Assert.Equal("Melhor café", set.GetProperty("name").GetString());
        Assert.Equal("Quem faz o melhor café do escritório", set.GetProperty("description").GetString());

        // Omitted: unchanged.
        var kept = await ReadJsonAsync(await Client.PutAsJsonAsync($"/api/categories/{categoryId}",
            new { name = "Renamed" }));
        Assert.Equal("Quem faz o melhor café do escritório", kept.GetProperty("description").GetString());

        // Blank: cleared.
        var cleared = await ReadJsonAsync(await Client.PutAsJsonAsync($"/api/categories/{categoryId}",
            new { name = "Renamed", description = "   " }));
        Assert.Equal(JsonValueKind.Null, cleared.GetProperty("description").ValueKind);
    }

    [Fact]
    public async Task Collaborator_CanEditStructure_ButNotAwardOrStatus()
    {
        var (ownerToken, otherToken) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;

        Client.DefaultRequestHeaders.Authorization = new("Bearer", otherToken);

        // Categories and nominees: create / edit / delete (FR-21, FR-22).
        var catResponse = await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories", new { name = "Cat" });
        Assert.Equal(HttpStatusCode.Created, catResponse.StatusCode);
        var categoryId = (await ReadJsonAsync(catResponse)).GetProperty("id").GetString()!;
        Assert.Equal(HttpStatusCode.OK, (await Client.PutAsJsonAsync(
            $"/api/categories/{categoryId}", new { name = "Renamed" })).StatusCode);

        var n1 = await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "N1" });
        Assert.Equal(HttpStatusCode.OK, n1.StatusCode);
        var n1Id = (await ReadJsonAsync(n1)).GetProperty("id").GetString()!;
        Assert.Equal(HttpStatusCode.OK, (await Client.PutAsJsonAsync(
            $"/api/nominees/{n1Id}", new { name = "N1 edit" })).StatusCode);
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "N2" });
        var n3 = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{categoryId}/nominees", new { name = "N3" }));
        Assert.Equal(HttpStatusCode.NoContent, (await Client.DeleteAsync(
            $"/api/nominees/{n3.GetProperty("id").GetString()}")).StatusCode);

        // Award itself and its status stay owner-only (FR-18, FR-19, FR-26).
        Assert.Equal(HttpStatusCode.Forbidden, (await Client.PutAsJsonAsync(
            $"/api/awards/{awardId}", new { title = "Hijack" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client.PostAsync(
            $"/api/awards/{awardId}/open", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client.DeleteAsync(
            $"/api/awards/{awardId}")).StatusCode);

        // Owner opens; structure locks for everyone (FR-24).
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        Assert.Equal(HttpStatusCode.OK, (await Client.PostAsync($"/api/awards/{awardId}/open", null)).StatusCode);

        Client.DefaultRequestHeaders.Authorization = new("Bearer", otherToken);
        Assert.Equal(HttpStatusCode.Conflict, (await Client.PostAsJsonAsync(
            $"/api/awards/{awardId}/categories", new { name = "Late" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client.PostAsync(
            $"/api/awards/{awardId}/close", null)).StatusCode);
    }

    [Fact]
    public async Task CategoryCrud_Anonymous_Returns401()
    {
        var (ownerToken, _) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;

        Client.DefaultRequestHeaders.Authorization = null;
        Assert.Equal(HttpStatusCode.Unauthorized, (await Client.PostAsJsonAsync(
            $"/api/awards/{awardId}/categories", new { name = "Anon" })).StatusCode);
    }

    [Fact]
    public async Task ImageUpload_ValidJpg_SavesAndReturnsUrl()
    {
        var (ownerToken, _) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        var nominee = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{cat.GetProperty("id").GetString()}/nominees", new { name = "N1" }));
        var nomineeId = nominee.GetProperty("id").GetString()!;

        // Minimal valid JPEG (JFIF header bytes).
        var jpegBytes = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01 };
        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(jpegBytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        content.Add(fileContent, "file", "photo.jpg");

        var response = await Client.PostAsync($"/api/nominees/{nomineeId}/image", content);
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var imageUrl = body.GetProperty("imageUrl").GetString()!;
        Assert.StartsWith("/uploads/", imageUrl);

        var imageResponse = await Client.GetAsync(imageUrl);
        Assert.Equal(HttpStatusCode.OK, imageResponse.StatusCode);
        Assert.Equal("image/jpeg", imageResponse.Content.Headers.ContentType!.MediaType);
        Assert.Equal("nosniff",
            string.Join("", imageResponse.Headers.GetValues("X-Content-Type-Options")));
    }

    [Fact]
    public async Task DuplicateCategory_CopiesEverythingWithSuffix_AndOwnPhotoFiles()
    {
        var (ownerToken, _) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;
        var slug = created.GetProperty("slug").GetString()!;
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Melhor café" }));
        var categoryId = cat.GetProperty("id").GetString()!;
        await Client.PutAsJsonAsync($"/api/categories/{categoryId}",
            new { name = "Melhor café", description = "Quem faz o melhor café" });
        var n1 = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{categoryId}/nominees", new { name = "Ana", description = "Coado" }));
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "Bia" });

        var jpegBytes = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01 };
        using (var content = new MultipartFormDataContent())
        {
            var fileContent = new ByteArrayContent(jpegBytes);
            fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
            content.Add(fileContent, "file", "photo.jpg");
            await Client.PostAsync($"/api/nominees/{n1.GetProperty("id").GetString()}/image", content);
        }

        var response = await Client.PostAsync($"/api/categories/{categoryId}/duplicate", null);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var copy = await ReadJsonAsync(response);

        Assert.NotEqual(categoryId, copy.GetProperty("id").GetString());
        Assert.Equal("Melhor café - Duplicado", copy.GetProperty("name").GetString());
        Assert.Equal("Quem faz o melhor café", copy.GetProperty("description").GetString());
        Assert.Equal(1, copy.GetProperty("displayOrder").GetInt32());
        var nominees = copy.GetProperty("nominees");
        Assert.Equal(2, nominees.GetArrayLength());
        Assert.Equal("Ana", nominees[0].GetProperty("name").GetString());
        Assert.Equal("Coado", nominees[0].GetProperty("description").GetString());
        Assert.Equal("Bia", nominees[1].GetProperty("name").GetString());
        Assert.Equal(JsonValueKind.Null, nominees[1].GetProperty("imageUrl").ValueKind);

        // The photo is a separate file: deleting the original nominee keeps the copy's photo.
        var copyImageUrl = nominees[0].GetProperty("imageUrl").GetString()!;
        var award = await ReadJsonAsync(await Client.GetAsync($"/api/awards/{slug}"));
        var originalImageUrl = award.GetProperty("categories")[0].GetProperty("nominees")[0]
            .GetProperty("imageUrl").GetString()!;
        Assert.NotEqual(originalImageUrl, copyImageUrl);
        await Client.DeleteAsync($"/api/nominees/{n1.GetProperty("id").GetString()}");
        var image = await Client.GetAsync(copyImageUrl);
        Assert.Equal(HttpStatusCode.OK, image.StatusCode);
        Assert.Equal(jpegBytes, await image.Content.ReadAsByteArrayAsync());

        // Locked once voting opens (the original needs two nominees again to open).
        await Client.PostAsJsonAsync($"/api/categories/{categoryId}/nominees", new { name = "Carla" });
        Assert.Equal(HttpStatusCode.OK,
            (await Client.PostAsync($"/api/awards/{awardId}/open", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,
            (await Client.PostAsync($"/api/categories/{categoryId}/duplicate", null)).StatusCode);
    }

    [Fact]
    public async Task ImageUpload_Rejects_TooLarge_And_WrongType()
    {
        var (ownerToken, _) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", ownerToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var awardId = created.GetProperty("id").GetString()!;
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync($"/api/awards/{awardId}/categories",
            new { name = "Cat" }));
        var nomineeId = (await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{cat.GetProperty("id").GetString()}/nominees", new { name = "N1" })))
            .GetProperty("id").GetString()!;

        // Wrong type.
        using (var content = new MultipartFormDataContent())
        {
            var fileContent = new ByteArrayContent([0x00, 0x01, 0x02]);
            fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
            content.Add(fileContent, "file", "doc.pdf");
            Assert.Equal(HttpStatusCode.BadRequest,
                (await Client.PostAsync($"/api/nominees/{nomineeId}/image", content)).StatusCode);
        }

        // Too large (> 2 MB).
        using (var content = new MultipartFormDataContent())
        {
            var fileContent = new ByteArrayContent(new byte[ImageStorageService.MaxFileSizeBytes + 1]);
            fileContent.Headers.ContentType = new MediaTypeHeaderValue("image/png");
            content.Add(fileContent, "file", "big.png");
            Assert.Equal(HttpStatusCode.BadRequest,
                (await Client.PostAsync($"/api/nominees/{nomineeId}/image", content)).StatusCode);
        }
    }

    [Fact]
    public async Task GlobalAdmin_CanEditForeignAward()
    {
        // First registered user is the global admin (FR-4, FR-13).
        var (adminToken, otherToken) = await SetupTwoUsersAsync();
        Client.DefaultRequestHeaders.Authorization = new("Bearer", otherToken);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "Mine" }));
        var awardId = created.GetProperty("id").GetString()!;

        Client.DefaultRequestHeaders.Authorization = new("Bearer", adminToken);
        var response = await Client.PutAsJsonAsync($"/api/awards/{awardId}",
            new { title = "Renamed by admin" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
