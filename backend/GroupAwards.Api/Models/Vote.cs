namespace GroupAwards.Api.Models;

public class Vote
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid CategoryId { get; set; }
    public required Guid VoterId { get; set; }
    public required Guid NomineeId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
