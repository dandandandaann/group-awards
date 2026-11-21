using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace GroupAwards.Api.Services;

/// <summary>Award share-link slugs: custom, title-derived or random (FR-16).</summary>
public static partial class SlugGenerator
{
    private const string Alphabet = "abcdefghijkmnopqrstuvwxyz23456789";
    private const int RandomLength = 12;

    public const int MinLength = 3;
    public const int MaxLength = 60;

    /// <summary>Slugs that would collide with routes under /awards/ (frontend) or /api/awards/ (API).</summary>
    public static readonly IReadOnlySet<string> Reserved = new HashSet<string> { "novo", "mine", "voted" };

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex ValidFormat();

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumeric();

    /// <summary>Random 12-character URL-safe slug.</summary>
    public static string Generate()
    {
        var bytes = RandomNumberGenerator.GetBytes(RandomLength);
        return new string(bytes.Select(b => Alphabet[b % Alphabet.Length]).ToArray());
    }

    public static string Normalize(string slug) => slug.Trim().ToLowerInvariant();

    /// <summary>a-z, 0-9 and single inner hyphens, 3-60 characters.</summary>
    public static bool IsValid(string slug) =>
        slug.Length is >= MinLength and <= MaxLength && ValidFormat().IsMatch(slug);

    /// <summary>"Oscar da Família" -> "oscar-da-familia"; random when nothing usable remains.</summary>
    public static string FromTitle(string title)
    {
        var withoutAccents = new StringBuilder();
        foreach (var c in title.Normalize(NormalizationForm.FormD))
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
            {
                withoutAccents.Append(c);
            }
        }

        var slug = NonAlphanumeric().Replace(withoutAccents.ToString().ToLowerInvariant(), "-").Trim('-');
        slug = Truncate(slug, MaxLength);
        return slug.Length >= MinLength ? slug : Generate();
    }

    /// <summary>Appends a random "-NNNN", shortening the base so the result stays within MaxLength.</summary>
    public static string WithRandomSuffix(string baseSlug)
    {
        var suffix = "-" + RandomNumberGenerator.GetInt32(1000, 10000);
        return Truncate(baseSlug, MaxLength - suffix.Length) + suffix;
    }

    private static string Truncate(string slug, int length) =>
        slug.Length <= length ? slug : slug[..length].TrimEnd('-');
}
