using System.Text.RegularExpressions;
using Sentry;

namespace GroupAwards.Api.Services;

/// <summary>Strips personal data and award slugs (unlisted invite links) from events before they leave the API.</summary>
public static partial class SentryScrubber
{
    // Matches /awards/<slug> but keeps the fixed routes /awards/mine and /awards/voted.
    [GeneratedRegex(@"/awards/(?!(?:mine|voted)(?:[/?#]|$))[^/?#]+", RegexOptions.IgnoreCase)]
    private static partial Regex SlugPattern();

    private static readonly string[] RemovedHeaders =
        ["Authorization", "Cookie", "Set-Cookie", "CF-Connecting-IP", "X-Forwarded-For", "X-Real-IP", "Referer"];

    public static string ScrubSlug(string value) => SlugPattern().Replace(value, "/awards/:slug");

    public static SentryEvent? BeforeSend(SentryEvent sentryEvent, SentryHint hint)
    {
        sentryEvent.User = new SentryUser();

        var request = sentryEvent.Request;
        request.QueryString = null;
        request.Cookies = null;
        foreach (var header in RemovedHeaders)
        {
            foreach (var key in request.Headers.Keys.Where(k => string.Equals(k, header, StringComparison.OrdinalIgnoreCase)).ToList())
            {
                request.Headers.Remove(key);
            }
        }
        if (request.Url is { } url)
        {
            request.Url = ScrubSlug(url);
        }

        if (sentryEvent.TransactionName is { } transaction)
        {
            sentryEvent.TransactionName = ScrubSlug(transaction);
        }

        return sentryEvent;
    }
}
