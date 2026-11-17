using GroupAwards.Api.Models;

using System.Security.Claims;

namespace GroupAwards.Api.Services;

/// <summary>Centralizes owner-or-global-admin permission checks (FR-13).</summary>
public static class AccessControlService
{
    public static bool IsGlobalAdmin(ClaimsPrincipal user) =>
        bool.TryParse(user.FindFirst("is_global_admin")?.Value, out var isAdmin) && isAdmin;

    public static Guid GetUserId(ClaimsPrincipal user) =>
        Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedAccessException());

    public static bool IsOwnerOrGlobalAdmin(ClaimsPrincipal user, Award award) =>
        IsGlobalAdmin(user) || GetUserId(user) == award.OwnerId;
}
