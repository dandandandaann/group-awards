using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GroupAwards.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace GroupAwards.Api.Services;

/// <summary>Issues JWT bearer tokens for authenticated users (FR-3).</summary>
public class TokenService(IConfiguration configuration)
{
    public (string Token, DateTime ExpiresAtUtc) CreateToken(User user)
    {
        var jwt = configuration.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Key"]
            ?? throw new InvalidOperationException("Jwt:Key is not configured.")));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddDays(int.Parse(jwt["ExpiryDays"] ?? "7"));

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new("is_global_admin", user.IsGlobalAdmin.ToString()),
        };

        var token = new JwtSecurityToken(
            issuer: jwt["Issuer"],
            audience: jwt["Audience"],
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
