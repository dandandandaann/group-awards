using System.Security.Claims;
using GroupAwards.Api.Data;
using GroupAwards.Api.Models;

namespace GroupAwards.Api.Services;

/// <summary>Centralizes owner-or-global-admin permission checks (FR-13, FR-14).</summary>
public static class AccessControlService
{
    /// <summary>Resolves admin status from the database so promotions/demotions apply immediately.</summary>
    public static async Task<bool> IsGlobalAdminAsync(ClaimsPrincipal user, GroupAwardsDbContext db)
    {
        var userId = GetUserId(user);
        var found = await db.Users.FindAsync(userId);
        return found?.IsGlobalAdmin ?? false;
    }

    public static Guid GetUserId(ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException());

    /// <summary>Owner or global admin (FR-13): admin status read from the database.</summary>
    public static async Task<bool> IsOwnerOrGlobalAdminAsync(
        ClaimsPrincipal user, Award award, GroupAwardsDbContext db)
    {
        if (GetUserId(user) == award.OwnerId)
        {
            return true;
        }

        return await IsGlobalAdminAsync(user, db);
    }

    /// <summary>Visible unless hidden; hidden awards are visible only to owner/global admin. Safe for anonymous callers.</summary>
    public static async Task<bool> CanViewAsync(ClaimsPrincipal user, Award award, GroupAwardsDbContext db)
    {
        if (!award.IsHidden)
        {
            return true;
        }

        if (user.Identity?.IsAuthenticated != true)
        {
            return false;
        }

        return await IsOwnerOrGlobalAdminAsync(user, award, db);
    }
}
