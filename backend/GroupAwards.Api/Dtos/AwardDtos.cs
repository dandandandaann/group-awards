using GroupAwards.Api.Models;

namespace GroupAwards.Api.Dtos;

// ----- Awards -----
public record CreateAwardRequest(string Title, string? Description, string? Slug = null);
// No Slug: the share link is fixed at creation (FR-16).
public record UpdateAwardRequest(string Title, string? Description);
public record SetVisibilityRequest(bool IsHidden);
public record AwardDto(Guid Id, Guid OwnerId, string Slug, string Title, string? Description,
    AwardStatus Status, int CategoryCount, bool IsHidden);
public record VotedAwardDto(Guid Id, Guid OwnerId, string Slug, string Title, string? Description,
    AwardStatus Status, int VotedCategoryCount, int CategoryCount, bool IsHidden);
public record AwardDetailDto(Guid Id, Guid OwnerId, string Slug, string Title, string? Description,
    AwardStatus Status, bool IsHidden, List<CategoryDto> Categories);
public record CategoryDto(Guid Id, string Name, string? Description, int DisplayOrder,
    DateTime? RevealedAt, List<NomineeDto> Nominees);
public record NomineeDto(Guid Id, string Name, string? Description, string? ImageUrl, int DisplayOrder);
public record VoterDto(Guid UserId, string DisplayName, int VotedCategoryCount);
public record NomineeResultDto(Guid Id, string Name, string? ImageUrl, int VoteCount);
public record CategoryResultsDto(Guid CategoryId, string CategoryName,
    List<NomineeResultDto> Nominees, List<Guid> WinnerIds);

// ----- Categories -----
public record CreateCategoryRequest(string Name);
// Description: null leaves it unchanged; blank clears it.
public record UpdateCategoryRequest(string Name, int? DisplayOrder, string? Description = null);

// ----- Nominees -----
public record CreateNomineeRequest(string Name, string? Description);
public record UpdateNomineeRequest(string? Name, string? Description, int? DisplayOrder);
public record ImageUploadResponse(string ImageUrl);

// ----- Votes -----
public record VoteRequest(Guid NomineeId);
public record MyVotesResponse(Dictionary<string, Guid> Votes);

public static class AwardDtoMapper
{
    public static AwardDto ToDto(this Award award) =>
        new(award.Id, award.OwnerId, award.Slug, award.Title, award.Description,
            award.Status, award.Categories.Count, award.IsHidden);

    public static AwardDetailDto ToDetailDto(this Award award) =>
        new(award.Id, award.OwnerId, award.Slug, award.Title, award.Description,
            award.Status, award.IsHidden,
            award.Categories
                .OrderBy(c => c.DisplayOrder)
                .Select(c => c.ToDto())
                .ToList());

    public static CategoryDto ToDto(this Category category) =>
        new(category.Id, category.Name, category.Description, category.DisplayOrder, category.RevealedAt,
            category.Nominees
                .OrderBy(n => n.DisplayOrder)
                .Select(n => n.ToDto())
                .ToList());

    public static NomineeDto ToDto(this Nominee nominee) =>
        new(nominee.Id, nominee.Name, nominee.Description,
            nominee.ImagePath is null ? null : $"/uploads/{nominee.ImagePath}",
            nominee.DisplayOrder);
}
