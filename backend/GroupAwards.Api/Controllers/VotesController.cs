using GroupAwards.Api.Data;
using GroupAwards.Api.Dtos;
using GroupAwards.Api.Models;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public class VotesController(GroupAwardsDbContext db) : ControllerBase
{
    /// <summary>Cast or change the vote in a category while the award is Open (FR-28..FR-30).</summary>
    [HttpPut("categories/{categoryId:guid}/vote")]
    public async Task<IActionResult> Vote(Guid categoryId, VoteRequest request)
    {
        var userId = AccessControlService.GetUserId(User);

        var category = await db.Categories.FindAsync(categoryId);
        if (category is null)
        {
            return NotFound();
        }

        var award = await db.Awards.FindAsync(category.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        if (award.Status != AwardStatus.Open)
        {
            return Conflict(new { error = "Voting is only allowed while the award is open." });
        }

        var nominee = await db.Nominees.FindAsync(request.NomineeId);
        if (nominee is null || nominee.CategoryId != categoryId)
        {
            return BadRequest(new { error = "Nominee does not belong to this category." });
        }

        var existing = await db.Votes
            .FirstOrDefaultAsync(v => v.CategoryId == categoryId && v.VoterId == userId);
        if (existing is null)
        {
            db.Votes.Add(new Vote
            {
                CategoryId = categoryId,
                VoterId = userId,
                NomineeId = request.NomineeId,
            });
        }
        else
        {
            existing.NomineeId = request.NomineeId;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync();
        return Ok();
    }

    /// <summary>The current user's votes in an award, as {categoryId: nomineeId} (FR-31).</summary>
    [HttpGet("awards/{slug}/my-votes")]
    public async Task<ActionResult<MyVotesResponse>> MyVotes(string slug)
    {
        var userId = AccessControlService.GetUserId(User);

        var award = await db.Awards.FirstOrDefaultAsync(a => a.Slug == slug);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        var votes = await db.Votes
            .Where(v => v.VoterId == userId
                && db.Categories.Any(c => c.Id == v.CategoryId && c.AwardId == award.Id))
            .ToDictionaryAsync(v => v.CategoryId.ToString(), v => v.NomineeId);

        return Ok(new MyVotesResponse(votes));
    }
}
