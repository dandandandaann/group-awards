namespace GroupAwards.Api.Models;

public class Nominee
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid CategoryId { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public string? ImagePath { get; set; }
    public string? ImageContentType { get; set; }
    public int DisplayOrder { get; set; }
}
