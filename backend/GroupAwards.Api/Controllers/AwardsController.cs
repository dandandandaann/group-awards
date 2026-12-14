using GroupAwards.Api.Data;
using GroupAwards.Api.Dtos;
using GroupAwards.Api.Models;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Controllers;

[ApiController]
[Route("api/awards")]
[Authorize]
public class AwardsController(GroupAwardsDbContext db, ImageStorageService imageStorage) : ControllerBase
{
    /// <summary>Create a new award (FR-15).</summary>
    [HttpPost]
    public async Task<ActionResult<AwardDto>> Create(CreateAwardRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            return BadRequest(new { error = "Title is required." });
        }

        var customSlug = string.IsNullOrWhiteSpace(request.Slug) ? null : SlugGenerator.Normalize(request.Slug);
        if (customSlug is not null && !SlugGenerator.IsValid(customSlug))
        {
            return BadRequest(new
            {
                error = $"Link inválido. Use de {SlugGenerator.MinLength} a {SlugGenerator.MaxLength} caracteres: "
                    + "letras sem acento, números e hífens (sem hífen no início, no fim ou repetido).",
            });
        }

        var award = new Award
        {
            OwnerId = AccessControlService.GetUserId(User),
            Slug = customSlug ?? SlugGenerator.FromTitle(request.Title),
            Title = request.Title.Trim(),
            Description = request.Description?.Trim(),
        };
        db.Awards.Add(award);

        var baseSlug = award.Slug;
        // shortcut: capped at 50 tries (9000 suffixes per title); raise if titles get that crowded.
        for (var attempt = 0; attempt < 50; attempt++)
        {
            if (SlugGenerator.Reserved.Contains(award.Slug)
                || await db.Awards.AnyAsync(a => a.Slug == award.Slug))
            {
                if (customSlug is not null)
                {
                    return SlugTaken();
                }

                award.Slug = SlugGenerator.WithRandomSuffix(baseSlug);
                continue;
            }

            try
            {
                await db.SaveChangesAsync();
                return CreatedAtAction(nameof(GetBySlug), new { slug = award.Slug }, award.ToDto());
            }
            catch (DbUpdateException ex) when (IsSlugConflict(ex))
            {
                // Lost a race to a concurrent insert of the same slug: the unique index decides.
                if (customSlug is not null)
                {
                    return SlugTaken();
                }

                award.Slug = SlugGenerator.WithRandomSuffix(baseSlug);
            }
        }

        throw new InvalidOperationException("Could not generate a unique slug.");
    }

    private ConflictObjectResult SlugTaken() =>
        Conflict(new { error = "Este link já está em uso ou é reservado. Escolha outro." });

    private static bool IsSlugConflict(DbUpdateException ex) =>
        ex.InnerException is SqliteException { SqliteErrorCode: 19 } sqlite
        && sqlite.Message.Contains("Awards.Slug");

    /// <summary>Awards owned by the current user (FR-15).</summary>
    [HttpGet("mine")]
    public async Task<ActionResult<IEnumerable<AwardDto>>> Mine()
    {
        var userId = AccessControlService.GetUserId(User);
        var awards = await db.Awards
            .Where(a => a.OwnerId == userId)
            .Include(a => a.Categories)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();
        return Ok(awards.Select(a => a.ToDto()));
    }

    /// <summary>Awards the current user has voted in (≥1 vote), any status (FR-41).</summary>
    [HttpGet("voted")]
    public async Task<ActionResult<IEnumerable<VotedAwardDto>>> Voted()
    {
        var userId = AccessControlService.GetUserId(User);

        // One vote per user per category (unique index), so count == distinct categories voted.
        var voteCounts = await db.Votes
            .Where(v => v.VoterId == userId)
            .Join(db.Categories, v => v.CategoryId, c => c.Id, (v, c) => c.AwardId)
            .GroupBy(awardId => awardId)
            .Select(g => new { AwardId = g.Key, VotedCategoryCount = g.Count() })
            .ToDictionaryAsync(x => x.AwardId, x => x.VotedCategoryCount);

        var awardIds = voteCounts.Keys.ToList();
        var awards = await db.Awards
            .Where(a => awardIds.Contains(a.Id))
            .Include(a => a.Categories)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();

        var isAdmin = await AccessControlService.IsGlobalAdminAsync(User, db);
        awards = awards.Where(a => !a.IsHidden || isAdmin || a.OwnerId == userId).ToList();

        return Ok(awards.Select(a => new VotedAwardDto(
            a.Id, a.OwnerId, a.Slug, a.Title, a.Description, a.Status,
            voteCounts.GetValueOrDefault(a.Id), a.Categories.Count, a.IsHidden)));
    }

    /// <summary>Public read by slug; Draft visible to any signed-in link holder (FR-16, FR-17).</summary>
    [AllowAnonymous]
    [HttpGet("{slug}")]
    public async Task<ActionResult<AwardDetailDto>> GetBySlug(string slug)
    {
        var award = await db.Awards
            .Include(a => a.Categories.OrderBy(c => c.DisplayOrder))
            .ThenInclude(c => c.Nominees.OrderBy(n => n.DisplayOrder))
            .FirstOrDefaultAsync(a => a.Slug == slug);
        if (award is null || !await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Draft: the share link invites collaborators, who must sign in to see and edit it.
        if (award.Status == AwardStatus.Draft && !User.Identity!.IsAuthenticated)
        {
            return NotFound();
        }

        return Ok(award.ToDetailDto());
    }

    /// <summary>Update title/description, Draft only (FR-18).</summary>
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateAwardRequest request)
    {
        var award = await db.Awards.FindAsync(id);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return award.IsHidden ? NotFound() : Forbid();
        }

        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "Only draft awards can be edited." });
        }

        if (string.IsNullOrWhiteSpace(request.Title))
        {
            return BadRequest(new { error = "Title is required." });
        }

        award.Title = request.Title.Trim();
        award.Description = request.Description?.Trim();
        await db.SaveChangesAsync();
        return Ok(award.ToDto());
    }

    /// <summary>Delete an award, any status (FR-19).</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var award = await db.Awards
            .Include(a => a.Categories)
            .ThenInclude(c => c.Nominees)
            .FirstOrDefaultAsync(a => a.Id == id);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return award.IsHidden ? NotFound() : Forbid();
        }

        foreach (var image in award.Categories.SelectMany(c => c.Nominees)
                     .Where(n => n.ImagePath is not null).Select(n => n.ImagePath))
        {
            imageStorage.Delete(image);
        }

        db.Awards.Remove(award);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Open voting; locks structure (FR-24, FR-26).</summary>
    [HttpPost("{id:guid}/open")]
    public async Task<IActionResult> Open(Guid id)
    {
        var award = await db.Awards
            .Include(a => a.Categories)
            .ThenInclude(c => c.Nominees)
            .FirstOrDefaultAsync(a => a.Id == id);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return award.IsHidden ? NotFound() : Forbid();
        }

        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "Only draft awards can be opened." });
        }

        if (award.Categories.Count < 1
            || award.Categories.Any(c => c.Nominees.Count < 2))
        {
            return Conflict(new { error = "At least 1 category with 2+ nominees each is required." });
        }

        award.Status = AwardStatus.Open;
        await db.SaveChangesAsync();
        return Ok(award.ToDto());
    }

    /// <summary>Close voting (FR-27).</summary>
    [HttpPost("{id:guid}/close")]
    public async Task<IActionResult> Close(Guid id)
    {
        var award = await db.Awards.FindAsync(id);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return award.IsHidden ? NotFound() : Forbid();
        }

        if (award.Status != AwardStatus.Open)
        {
            return Conflict(new { error = "Only open awards can be closed." });
        }

        award.Status = AwardStatus.Closed;
        await db.SaveChangesAsync();
        return Ok(award.ToDto());
    }

    /// <summary>Hide or show an award, any status. Non-managers get 404 if hidden, 403 if public.</summary>
    [HttpPut("{id:guid}/visibility")]
    public async Task<ActionResult<AwardDto>> SetVisibility(Guid id, SetVisibilityRequest request)
    {
        var award = await db.Awards.Include(a => a.Categories).FirstOrDefaultAsync(a => a.Id == id);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return award.IsHidden ? NotFound() : Forbid();
        }

        award.IsHidden = request.IsHidden;
        await db.SaveChangesAsync();
        return Ok(award.ToDto());
    }

    /// <summary>Which users voted — names and counts only, never vote contents (FR-38, FR-39).</summary>
    [HttpGet("{id:guid}/voters")]
    public async Task<ActionResult<IEnumerable<VoterDto>>> Voters(Guid id)
    {
        var award = await db.Awards.FindAsync(id);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return award.IsHidden ? NotFound() : Forbid();
        }

        var voteRows = await db.Votes
            .Where(v => db.Categories.Any(c => c.Id == v.CategoryId && c.AwardId == award.Id))
            .Select(v => new { v.VoterId })
            .ToListAsync();
        var voters = voteRows
            .GroupBy(v => v.VoterId)
            .Select(g => new { VoterId = g.Key, VotedCategoryCount = g.Count() })
            .ToList();

        var userIds = voters.Select(v => v.VoterId).ToList();
        var users = await db.Users
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.DisplayName);

        var result = voters
            .Select(v => new VoterDto(v.VoterId, users.GetValueOrDefault(v.VoterId, "Unknown"),
                v.VotedCategoryCount))
            .OrderByDescending(v => v.VotedCategoryCount)
            .ToList();
        return Ok(result);
    }

    /// <summary>Results for revealed categories only (FR-36).</summary>
    [HttpGet("{slug}/results")]
    [AllowAnonymous]
    public async Task<ActionResult<List<CategoryResultsDto>>> Results(string slug)
    {
        var award = await db.Awards
            .Include(a => a.Categories)
            .FirstOrDefaultAsync(a => a.Slug == slug);
        if (award is null || !await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        var revealedCategories = award.Categories
            .Where(c => c.RevealedAt is not null)
            .OrderBy(c => c.DisplayOrder)
            .ToList();

        var results = new List<CategoryResultsDto>();
        foreach (var category in revealedCategories)
        {
            var nominees = await db.Nominees
                .Where(n => n.CategoryId == category.Id)
                .OrderBy(n => n.DisplayOrder)
                .Select(n => new { n.Id, n.Name, n.ImagePath })
                .ToListAsync();
            var counts = await db.Votes
                .Where(v => v.CategoryId == category.Id)
                .GroupBy(v => v.NomineeId)
                .ToDictionaryAsync(g => g.Key, g => g.Count());

            var resultItems = nominees
                .Select(n => new NomineeResultDto(n.Id, n.Name,
                    n.ImagePath is null ? null : $"/uploads/{n.ImagePath}",
                    counts.GetValueOrDefault(n.Id, 0)))
                .ToList();
            var maxVotes = resultItems.Count == 0 ? 0 : resultItems.Max(r => r.VoteCount);
            var winnerIds = maxVotes > 0
                ? resultItems.Where(r => r.VoteCount == maxVotes).Select(r => r.Id).ToList()
                : [];
            results.Add(new CategoryResultsDto(category.Id, category.Name, resultItems, winnerIds));
        }

        return Ok(results);
    }
}
