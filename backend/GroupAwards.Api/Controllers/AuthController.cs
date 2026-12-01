using System.Security.Claims;
using GroupAwards.Api.Data;
using GroupAwards.Api.Dtos;
using GroupAwards.Api.Models;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace GroupAwards.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    GroupAwardsDbContext db,
    PasswordHasher<User> passwordHasher,
    TokenService tokenService) : ControllerBase
{
    /// <summary>Register a new account. First user becomes global admin (FR-1, FR-2, FR-4).</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email)
            || !request.Email.Contains('@')
            || string.IsNullOrWhiteSpace(request.Password)
            || request.Password.Length < 6
            || string.IsNullOrWhiteSpace(request.DisplayName))
        {
            return BadRequest(new { error = "Invalid registration data." });
        }

        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email))
        {
            return Conflict(new { error = "Email already registered." });
        }

        var isFirstUser = !await db.Users.AnyAsync();
        var user = new User
        {
            Email = email,
            DisplayName = request.DisplayName.Trim(),
            IsGlobalAdmin = isFirstUser,
            PasswordHash = string.Empty, // set below via PasswordHasher
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

        db.Users.Add(user);
        await db.SaveChangesAsync();

        var (token, _) = tokenService.CreateToken(user);
        return StatusCode(StatusCodes.Status201Created, new AuthResponse(token, user.ToDto()));
    }

    /// <summary>Login with e-mail + password (FR-3, FR-5).</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null)
        {
            return Unauthorized(new { error = "Invalid credentials." });
        }

        var verification = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new { error = "Invalid credentials." });
        }

        if (user.IsBanned)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "This account is banned." });
        }

        var (token, _) = tokenService.CreateToken(user);
        return Ok(new AuthResponse(token, user.ToDto()));
    }

    /// <summary>Helper for other controllers to resolve the current user from JWT claims.</summary>
    public static Guid GetCurrentUserId(HttpContext httpContext) =>
        Guid.Parse(httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException());
}
