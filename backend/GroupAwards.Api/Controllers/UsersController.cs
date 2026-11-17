using GroupAwards.Api.Data;
using GroupAwards.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController(GroupAwardsDbContext db) : ControllerBase
{
    /// <summary>Current user's profile (FR-7).</summary>
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var userId = AuthController.GetCurrentUserId(HttpContext);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user is null)
        {
            return Unauthorized();
        }

        return Ok(user.ToDto());
    }
}
