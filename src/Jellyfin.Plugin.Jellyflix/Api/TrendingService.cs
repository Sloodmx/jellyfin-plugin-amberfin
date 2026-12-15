using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net.Http;
using System.Reflection;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Jellyfin.Data.Enums;
using MediaBrowser.Controller.Dto;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Entities;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Jellyflix.Api;

/// <summary>
/// Weekly TMDb trends matched against the local library, for the Top 10 row.
/// Uses the TMDb key that ships with Jellyfin's own TMDb provider, so nothing
/// has to be configured. The result is cached for a few hours.
/// </summary>
internal static class TrendingService
{
    private const int Pages = 15;
    private const int MaxIds = 40;
    private static readonly TimeSpan Ttl = TimeSpan.FromHours(6);
    private static readonly TimeSpan RetryAfterFailure = TimeSpan.FromMinutes(20);
    private static readonly SemaphoreSlim Lock = new(1, 1);
    private static string[] _ids = Array.Empty<string>();
    private static DateTime _fetched = DateTime.MinValue;
    private static DateTime _expires = DateTime.MinValue;

    /// <summary>
    /// Gets the library item ids (N format) in trend order, at most <see cref="MaxIds"/>.
    /// Users only see what their own access allows, because the client fetches
    /// these ids with the user's token. Empty when TMDb is unreachable.
    /// </summary>
    public static async Task<string[]> GetIdsAsync(ILibraryManager libraryManager, IHttpClientFactory httpClientFactory, ILogger logger, CancellationToken cancellationToken)
    {
        if (DateTime.UtcNow < _expires)
        {
            return _ids;
        }

        await Lock.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            if (DateTime.UtcNow < _expires)
            {
                return _ids;
            }

            try
            {
                var trends = await FetchTrendsAsync(httpClientFactory, logger, cancellationToken).ConfigureAwait(false);
                if (trends.Count > 0)
                {
                    _ids = Match(libraryManager, trends, out var known);
                    logger.LogInformation("Jellyflix Top 10: {Trends} TMDb trends, {Known} library titles with a TMDb id, {Matched} matched", trends.Count, known, _ids.Length);
                    _fetched = DateTime.UtcNow;
                    _expires = _fetched + Ttl;
                    return _ids;
                }
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException or TaskCanceledException or InvalidOperationException)
            {
                // Keep the previous list (or nothing): the client falls back to local plays.
                logger.LogWarning(ex, "Jellyflix Top 10: TMDb trends unavailable");
            }

            _expires = DateTime.UtcNow + RetryAfterFailure;
            return _ids;
        }
        finally
        {
            Lock.Release();
        }
    }

    /// <summary>
    /// TMDb key of Jellyfin's own TMDb provider: the custom key from its
    /// plugin settings when set, else the key that ships with Jellyfin
    /// (a 32-hex string constant in MediaBrowser.Providers).
    /// </summary>
    private static string? ApiKey()
    {
        var asm = AppDomain.CurrentDomain.GetAssemblies()
            .FirstOrDefault(a => string.Equals(a.GetName().Name, "MediaBrowser.Providers", StringComparison.Ordinal));
        if (asm is null)
        {
            return null;
        }

        try
        {
            var plugin = asm.GetType("MediaBrowser.Providers.Plugins.Tmdb.Plugin");
            var instance = plugin?.GetProperty("Instance", BindingFlags.Public | BindingFlags.Static)?.GetValue(null);
            var conf = instance?.GetType().GetProperty("Configuration")?.GetValue(instance);
            var custom = conf?.GetType().GetProperty("TmdbApiKey")?.GetValue(conf) as string;
            if (!string.IsNullOrWhiteSpace(custom))
            {
                return custom.Trim();
            }
        }
        catch (Exception ex) when (ex is TargetInvocationException or AmbiguousMatchException)
        {
            // Fall through to the built-in key.
        }

        Type[] types;
        try
        {
            types = asm.GetTypes();
        }
        catch (ReflectionTypeLoadException ex)
        {
            types = ex.Types.Where(t => t is not null).ToArray()!;
        }

        foreach (var type in types.Where(t => t.Namespace?.Contains("Tmdb", StringComparison.Ordinal) == true))
        {
            foreach (var field in type.GetFields(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static))
            {
                if (field.FieldType != typeof(string))
                {
                    continue;
                }

                var value = (field.IsLiteral ? field.GetRawConstantValue() : field.GetValue(null)) as string;
                if (value is { Length: 32 } && value.All(Uri.IsHexDigit))
                {
                    return value;
                }
            }
        }

        return null;
    }

    /// <summary>Trend list as (kind, tmdb id), most trending first.</summary>
    private static async Task<List<(bool Movie, string Id)>> FetchTrendsAsync(IHttpClientFactory httpClientFactory, ILogger logger, CancellationToken cancellationToken)
    {
        var list = new List<(bool Movie, string Id)>();
        var key = ApiKey();
        if (key is null)
        {
            logger.LogWarning("Jellyflix Top 10: no TMDb key found in Jellyfin's TMDb provider");
            return list;
        }

        var client = httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(15);
        for (var page = 1; page <= Pages; page++)
        {
            var url = "https://api.themoviedb.org/3/trending/all/week?api_key=" + Uri.EscapeDataString(key) + "&page=" + page.ToString(CultureInfo.InvariantCulture);
            using var resp = await client.GetAsync(new Uri(url), cancellationToken).ConfigureAwait(false);
            if (!resp.IsSuccessStatusCode)
            {
                logger.LogWarning("Jellyflix Top 10: TMDb answered {Status}", (int)resp.StatusCode);
                break;
            }

            using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false), cancellationToken: cancellationToken).ConfigureAwait(false);
            if (!doc.RootElement.TryGetProperty("results", out var results) || results.GetArrayLength() == 0)
            {
                break;
            }

            foreach (var r in results.EnumerateArray())
            {
                var media = r.TryGetProperty("media_type", out var mt) ? mt.GetString() : null;
                if (!r.TryGetProperty("id", out var idEl) || (media != "movie" && media != "tv"))
                {
                    continue;
                }

                list.Add((media == "movie", idEl.GetInt64().ToString(CultureInfo.InvariantCulture)));
            }
        }

        return list;
    }

    private static string[] Match(ILibraryManager libraryManager, List<(bool Movie, string Id)> trends, out int known)
    {
        var items = libraryManager.GetItemList(new InternalItemsQuery
        {
            IncludeItemTypes = [BaseItemKind.Movie, BaseItemKind.Series],
            Recursive = true,
            IsVirtualItem = false,
            DtoOptions = new DtoOptions(true)
        });

        var movies = new Dictionary<string, Guid>(StringComparer.Ordinal);
        var shows = new Dictionary<string, Guid>(StringComparer.Ordinal);
        foreach (var item in items)
        {
            if (!item.TryGetProviderId(MetadataProvider.Tmdb, out var tmdb) || string.IsNullOrEmpty(tmdb))
            {
                continue;
            }

            var map = item is MediaBrowser.Controller.Entities.Movies.Movie ? movies : shows;
            map.TryAdd(tmdb, item.Id);
        }

        known = movies.Count + shows.Count;
        var seen = new HashSet<Guid>();
        var ids = new List<string>();
        foreach (var (movie, id) in trends)
        {
            if ((movie ? movies : shows).TryGetValue(id, out var guid) && seen.Add(guid))
            {
                ids.Add(guid.ToString("N", CultureInfo.InvariantCulture));
                if (ids.Count >= MaxIds)
                {
                    break;
                }
            }
        }

        return ids.ToArray();
    }
}
