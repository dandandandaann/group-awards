using GroupAwards.Api.Data;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize]
public class AdminController(
    GroupAwardsDbContext db,
    Microsoft.AspNetCore.Identity.PasswordHasher<GroupAwards.Api.Models.User> passwordHasher) : ControllerBase
{
    private async Task<bool> IsAdmin() => await AccessControlService.IsGlobalAdminAsync(User, db);

    /// <summary>All users with basic info and award count (FR-8).</summary>
    [HttpGet("users")]
    public async Task<IActionResult> Users()
    {
        if (!await IsAdmin()) return Forbid();

        var users = await db.Users
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.DisplayName,
                u.IsBanned,
                u.IsGlobalAdmin,
                u.CreatedAt,
                AwardCount = db.Awards.Count(a => a.OwnerId == u.Id),
            })
            .OrderBy(u => u.CreatedAt)
            .ToListAsync();
        return Ok(users);
    }

    /// <summary>Ban a user: blocked from login (FR-9, FR-12).</summary>
    [HttpPut("users/{id:guid}/ban")]
    public async Task<IActionResult> Ban(Guid id)
    {
        if (!await IsAdmin()) return Forbid();

        if (id == AccessControlService.GetUserId(User))
        {
            return BadRequest(new { error = "You cannot ban yourself." });
        }

        var user = await db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        user.IsBanned = true;
        await db.SaveChangesAsync();
        return Ok();
    }

    /// <summary>Unban a user (FR-9).</summary>
    [HttpPut("users/{id:guid}/unban")]
    public async Task<IActionResult> Unban(Guid id)
    {
        if (!await IsAdmin()) return Forbid();

        var user = await db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        user.IsBanned = false;
        await db.SaveChangesAsync();
        return Ok();
    }

    /// <summary>Reset a user's password (admin-supplied) (FR-6, FR-10).</summary>
    [HttpPut("users/{id:guid}/password")]
    public async Task<IActionResult> ResetPassword(Guid id, [FromBody] NewPasswordRequest request)
    {
        if (!await IsAdmin()) return Forbid();

        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 6)
        {
            return BadRequest(new { error = "Password must be at least 6 characters." });
        }

        var user = await db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        user.PasswordHash = passwordHasher.HashPassword(user, request.NewPassword);
        await db.SaveChangesAsync();
        return Ok();
    }

    /// <summary>Grant or revoke the global-admin flag (FR-11, FR-12).</summary>
    [HttpPut("users/{id:guid}/global-admin")]
    public async Task<IActionResult> SetGlobalAdmin(Guid id, [FromBody] GlobalAdminRequest request)
    {
        if (!await IsAdmin()) return Forbid();

        if (!request.IsGlobalAdmin && id == AccessControlService.GetUserId(User))
        {
            return BadRequest(new { error = "You cannot remove your own admin flag." });
        }

        var user = await db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        user.IsGlobalAdmin = request.IsGlobalAdmin;
        await db.SaveChangesAsync();
        return Ok();
    }
}

public record NewPasswordRequest(string NewPassword);
public record GlobalAdminRequest(bool IsGlobalAdmin);
