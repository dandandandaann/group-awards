namespace GroupAwards.Api.Models;

public enum AwardStatus
{
    Draft = 0,
    Open = 1,
    Closed = 2,
}

public class Award
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid OwnerId { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public string? Description { get; set; }
    public AwardStatus Status { get; set; } = AwardStatus.Draft;
    public bool IsHidden { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Category> Categories { get; set; } = [];
}
