using System.Text.RegularExpressions;
using Sentry;

namespace GroupAwards.Api.Services;

/// <summary>Strips personal data and award slugs (unlisted invite links) from events before they leave the API.</summary>
public static partial class SentryScrubber
{
    // Matches /awards/<slug> but keeps the fixed routes /awards/mine and /awards/voted.
    [GeneratedRegex(@"/awards/(?!(?:mine|voted)(?:[/?#]|$))[^/?#]+", RegexOptions.IgnoreCase)]
    private static partial Regex SlugPattern();

    private static readonly string[] AllowedHeaders = ["Accept", "User-Agent", "Content-Type"];

    public static string ScrubSlug(string value) => SlugPattern().Replace(value, "/awards/:slug");

    public static SentryEvent? BeforeSend(SentryEvent sentryEvent, SentryHint hint)
    {
        sentryEvent.User = new SentryUser();

        var request = sentryEvent.Request;
        request.QueryString = null;
        request.Cookies = null;
        request.Data = null;
        request.Env.Clear();
        foreach (var key in request.Headers.Keys.Where(k => !AllowedHeaders.Contains(k, StringComparer.OrdinalIgnoreCase)).ToList())
        {
            request.Headers.Remove(key);
        }
        if (request.Url is { } url)
        {
            request.Url = ScrubSlug(url);
        }

        if (sentryEvent.TransactionName is { } transaction)
        {
            sentryEvent.TransactionName = ScrubSlug(transaction);
        }

        if (sentryEvent.Message is { } message)
        {
            message.Message = message.Message is { } m ? ScrubSlug(m) : null;
            message.Formatted = message.Formatted is { } f ? ScrubSlug(f) : null;
        }

        if (sentryEvent.SentryExceptions is { } exceptions)
        {
            foreach (var exception in exceptions)
            {
                exception.Value = exception.Value is { } v ? ScrubSlug(v) : null;
            }
        }

        foreach (var pair in sentryEvent.Extra.ToList())
        {
            if (pair.Value is string text)
            {
                sentryEvent.SetExtra(pair.Key, ScrubSlug(text));
            }
        }

        foreach (var pair in sentryEvent.Tags.ToList())
        {
            if (pair.Value is { } tag)
            {
                sentryEvent.SetTag(pair.Key, ScrubSlug(tag));
            }
        }

        return sentryEvent;
    }

    /// <summary>Breadcrumbs are immutable in Sentry 7.x, so they are rebuilt with scrubbed text at capture time.</summary>
    public static Breadcrumb? BeforeBreadcrumb(Breadcrumb breadcrumb, SentryHint hint) =>
        new(
            ScrubSlug(breadcrumb.Message ?? string.Empty),
            breadcrumb.Type ?? string.Empty,
            breadcrumb.Data?.ToDictionary(d => d.Key, d => ScrubSlug(d.Value)),
            breadcrumb.Category,
            breadcrumb.Level);
}
