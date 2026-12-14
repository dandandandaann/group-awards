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
public class CategoriesController(GroupAwardsDbContext db, ImageStorageService imageStorage) : ControllerBase
{
    public const string DuplicateSuffix = " - Duplicado";

    /// <summary>Add a category while the award is in Draft (FR-21).</summary>
    [HttpPost("awards/{awardId:guid}/categories")]
    public async Task<ActionResult<CategoryDto>> Create(Guid awardId, CreateCategoryRequest request)
    {
        var award = await db.Awards.FindAsync(awardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-21).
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

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-21).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { error = "Category name is required." });
        }

        category.Name = request.Name.Trim();
        if (request.Description is not null)
        {
            var description = request.Description.Trim();
            category.Description = description.Length == 0 ? null : description;
        }

        if (request.DisplayOrder.HasValue)
        {
            category.DisplayOrder = request.DisplayOrder.Value;
        }

        await db.SaveChangesAsync();
        return Ok(category.ToDto());
    }

    /// <summary>
    /// Copy a category with its description and nominees (names, descriptions, photos) while the
    /// award is in Draft. The copy goes last and its name gets the " - Duplicado" suffix.
    /// Photos are copied to new files, so editing or deleting one category never touches the other.
    /// </summary>
    [HttpPost("categories/{id:guid}/duplicate")]
    public async Task<ActionResult<CategoryDto>> Duplicate(Guid id)
    {
        var source = await db.Categories
            .Include(c => c.Nominees)
            .FirstOrDefaultAsync(c => c.Id == id);
        if (source is null)
        {
            return NotFound();
        }

        var award = await db.Awards.FindAsync(source.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-21).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        var displayOrder = await db.Categories
            .Where(c => c.AwardId == source.AwardId)
            .CountAsync();
        var copy = new Category
        {
            AwardId = source.AwardId,
            Name = source.Name + DuplicateSuffix,
            Description = source.Description,
            DisplayOrder = displayOrder,
        };

        var copiedImages = new List<string>();
        try
        {
            foreach (var nominee in source.Nominees.OrderBy(n => n.DisplayOrder))
            {
                var imagePath = nominee.ImagePath is null ? null : imageStorage.Copy(nominee.ImagePath);
                if (imagePath is not null)
                {
                    copiedImages.Add(imagePath);
                }

                copy.Nominees.Add(new Nominee
                {
                    CategoryId = copy.Id,
                    Name = nominee.Name,
                    Description = nominee.Description,
                    ImagePath = imagePath,
                    ImageContentType = imagePath is null ? null : nominee.ImageContentType,
                    DisplayOrder = nominee.DisplayOrder,
                });
            }

            db.Categories.Add(copy);
            await db.SaveChangesAsync();
        }
        catch
        {
            // Don't leave orphaned photo copies behind when the duplicate isn't saved.
            copiedImages.ForEach(imageStorage.Delete);
            throw;
        }

        return StatusCode(StatusCodes.Status201Created, copy.ToDto());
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

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-21).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        db.Categories.Remove(category);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Reveal a category: award must be Closed, one-way (FR-33).</summary>
    [HttpPost("categories/{id:guid}/reveal")]
    public async Task<IActionResult> Reveal(Guid id)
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

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db))
        {
            return Forbid();
        }

        if (award.Status != AwardStatus.Closed)
        {
            return Conflict(new { error = "Categories can only be revealed after voting closes." });
        }

        if (category.RevealedAt is not null)
        {
            return Conflict(new { error = "Category already revealed." });
        }

        category.RevealedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(new { revealedAt = category.RevealedAt });
    }

    /// <summary>Category results with counts; hidden until revealed (FR-34, FR-35).</summary>
    [HttpGet("categories/{id:guid}/results")]
    public async Task<ActionResult<CategoryResultsDto>> Results(Guid id)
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

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        if (!await AccessControlService.IsOwnerOrGlobalAdminAsync(User, award, db)
            && category.RevealedAt is null)
        {
            return Forbid();
        }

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

        return Ok(new CategoryResultsDto(category.Id, category.Name, resultItems, winnerIds));
    }
}
