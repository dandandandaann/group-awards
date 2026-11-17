using GroupAwards.Api.Models;

namespace GroupAwards.Api.Dtos;

public record RegisterRequest(string Email, string Password, string DisplayName);
public record LoginRequest(string Email, string Password);
public record UserDto(Guid Id, string Email, string DisplayName, bool IsGlobalAdmin);
public record AuthResponse(string Token, UserDto User);

public static class UserDtoMapper
{
    public static UserDto ToDto(this User user) =>
        new(user.Id, user.Email, user.DisplayName, user.IsGlobalAdmin);
}
