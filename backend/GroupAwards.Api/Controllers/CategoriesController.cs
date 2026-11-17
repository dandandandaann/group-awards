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
public class CategoriesController(GroupAwardsDbContext db) : ControllerBase
{
    /// <summary>Add a category while the award is in Draft (FR-21).</summary>
    [HttpPost("awards/{awardId:guid}/categories")]
    public async Task<ActionResult<CategoryDto>> Create(Guid awardId, CreateCategoryRequest request)
    {
        var award = await db.Awards.FindAsync(awardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!AccessControlService.IsOwnerOrGlobalAdmin(User, award))
        {
            return Forbid();
        }

        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { error = "Category name is required." });
        }

        var displayOrder = await db.Categories
            .Where(c => c.AwardId == awardId)
            .CountAsync();
        var category = new Category
        {
            AwardId = awardId,
            Name = request.Name.Trim(),
            DisplayOrder = displayOrder,
        };

        db.Categories.Add(category);
        await db.SaveChangesAsync();
        return StatusCode(StatusCodes.Status201Created, category.ToDto());
    }

    /// <summary>Rename/reorder a category while the award is in Draft (FR-21).</summary>
    [HttpPut("categories/{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateCategoryRequest request)
    {
        var category = await db.Categories.FindAsync(id);
        if (category is null)
        {
            return NotFound();
        }

        var award = await db.Awards.FindAsync(category.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!AccessControlService.IsOwnerOrGlobalAdmin(User, award))
        {
            return Forbid();
        }

        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { error = "Category name is required." });
        }

        category.Name = request.Name.Trim();
        if (request.DisplayOrder.HasValue)
        {
            category.DisplayOrder = request.DisplayOrder.Value;
        }

        await db.SaveChangesAsync();
        return Ok(category.ToDto());
    }

    /// <summary>Delete a category (cascades nominees + votes) while the award is in Draft (FR-25).</summary>
    [HttpDelete("categories/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var category = await db.Categories.FindAsync(id);
        if (category is null)
        {
            return NotFound();
        }

        var award = await db.Awards.FindAsync(category.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!AccessControlService.IsOwnerOrGlobalAdmin(User, award))
        {
            return Forbid();
        }

        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        db.Categories.Remove(category);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
