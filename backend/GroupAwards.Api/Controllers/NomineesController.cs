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
public class NomineesController(
    GroupAwardsDbContext db,
    ImageStorageService imageStorage) : ControllerBase
{
    /// <summary>Add a nominee while the award is in Draft (FR-22).</summary>
    [HttpPost("categories/{categoryId:guid}/nominees")]
    public async Task<ActionResult<NomineeDto>> Create(Guid categoryId, CreateNomineeRequest request)
    {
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

        // Any signed-in link holder may edit the structure while Draft (FR-22).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { error = "Nominee name is required." });
        }

        var displayOrder = await db.Nominees
            .Where(n => n.CategoryId == categoryId)
            .CountAsync();
        var nominee = new Nominee
        {
            CategoryId = categoryId,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            DisplayOrder = displayOrder,
        };

        db.Nominees.Add(nominee);
        await db.SaveChangesAsync();
        return Ok(nominee.ToDto());
    }

    /// <summary>Edit a nominee while the award is in Draft (FR-22).</summary>
    [HttpPut("nominees/{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateNomineeRequest request)
    {
        var nominee = await db.Nominees.FindAsync(id);
        if (nominee is null)
        {
            return NotFound();
        }

        var category = await db.Categories.FindAsync(nominee.CategoryId);
        var award = category is null ? null : await db.Awards.FindAsync(category.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-22).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        if (request.Name is not null)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
            {
                return BadRequest(new { error = "Nominee name cannot be empty." });
            }

            nominee.Name = request.Name.Trim();
        }

        if (request.Description is not null)
        {
            nominee.Description = request.Description.Trim();
        }

        if (request.DisplayOrder.HasValue)
        {
            nominee.DisplayOrder = request.DisplayOrder.Value;
        }

        await db.SaveChangesAsync();
        return Ok(nominee.ToDto());
    }

    /// <summary>Delete a nominee while the award is in Draft (FR-22).</summary>
    [HttpDelete("nominees/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var nominee = await db.Nominees.FindAsync(id);
        if (nominee is null)
        {
            return NotFound();
        }

        var category = await db.Categories.FindAsync(nominee.CategoryId);
        var award = category is null ? null : await db.Awards.FindAsync(category.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-22).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        imageStorage.Delete(nominee.ImagePath);
        db.Nominees.Remove(nominee);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Upload a nominee photo: jpg/png/webp/heic, max 10 MB, re-encoded without metadata (FR-23).</summary>
    [HttpPost("nominees/{id:guid}/image")]
    public async Task<ActionResult<ImageUploadResponse>> UploadImage(Guid id, IFormFile file)
    {
        var nominee = await db.Nominees.FindAsync(id);
        if (nominee is null)
        {
            return NotFound();
        }

        var category = await db.Categories.FindAsync(nominee.CategoryId);
        var award = category is null ? null : await db.Awards.FindAsync(category.AwardId);
        if (award is null)
        {
            return NotFound();
        }

        if (!await AccessControlService.CanViewAsync(User, award, db))
        {
            return NotFound();
        }

        // Any signed-in link holder may edit the structure while Draft (FR-22).
        if (award.Status != AwardStatus.Draft)
        {
            return Conflict(new { error = "The award structure is locked once voting opens." });
        }

        if (file is null || file.Length == 0)
        {
            imageStorage.LogEmptyUpload(file, id);
            return BadRequest(new { error = "No file uploaded." });
        }

        string fileName;
        string contentType;
        try
        {
            (fileName, contentType) = imageStorage.Save(file, id);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }

        var previous = nominee.ImagePath;
        nominee.ImagePath = fileName;
        nominee.ImageContentType = contentType;
        await db.SaveChangesAsync();

        if (previous is not null && previous != fileName)
        {
            imageStorage.Delete(previous);
        }

        return Ok(new ImageUploadResponse($"/uploads/{fileName}"));
    }
}
