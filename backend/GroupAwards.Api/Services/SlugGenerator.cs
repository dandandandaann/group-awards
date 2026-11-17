using System.Security.Cryptography;

namespace GroupAwards.Api.Services;

/// <summary>Generates unique 12-character URL-safe slugs for award share links (FR-16).</summary>
public static class SlugGenerator
{
    private const string Alphabet = "abcdefghijkmnopqrstuvwxyz23456789";
    private const int Length = 12;

    public static string Generate()
    {
        var bytes = RandomNumberGenerator.GetBytes(Length);
        return new string(bytes.Select(b => Alphabet[b % Alphabet.Length]).ToArray());
    }
}
