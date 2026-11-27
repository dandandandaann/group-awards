namespace GroupAwards.Api.Models;

public class Category
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid AwardId { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public int DisplayOrder { get; set; }
    public DateTime? RevealedAt { get; set; }

    public List<Nominee> Nominees { get; set; } = [];
}
