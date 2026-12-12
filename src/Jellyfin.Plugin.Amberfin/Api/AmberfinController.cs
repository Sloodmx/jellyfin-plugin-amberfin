using System.Linq;
using System.Net.Mime;
using Jellyfin.Data.Enums;
using Jellyfin.Database.Implementations.Enums;
using MediaBrowser.Controller.Dto;
using Jellyfin.Plugin.Amberfin.Configuration;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.Amberfin.Api;

/// <summary>
/// Serves the skin assets and its public settings.
/// </summary>
[ApiController]
[Route("Amberfin")]
[AllowAnonymous]
public class AmberfinController : ControllerBase
{
    private readonly ILibraryManager _libraryManager;

    /// <summary>
    /// Initializes a new instance of the <see cref="AmberfinController"/> class.
    /// </summary>
    /// <param name="libraryManager">Library manager.</param>
    public AmberfinController(ILibraryManager libraryManager)
    {
        _libraryManager = libraryManager;
    }

    /// <summary>
    /// Gets the stylesheet.
    /// </summary>
    /// <returns>The css file.</returns>
    [HttpGet("amberfin.css")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult GetCss() => Asset("amberfin.css", "text/css");

    /// <summary>
    /// Gets the script.
    /// </summary>
    /// <returns>The js file.</returns>
    [HttpGet("amberfin.js")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult GetJs() => Asset("amberfin.js", "application/javascript");

    /// <summary>
    /// Gets the bundled Inter font (SIL Open Font License).
    /// </summary>
    /// <returns>The woff2 file.</returns>
    [HttpGet("fonts/InterVariable.woff2")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult GetFont()
    {
        var stream = WebAssets.Open("fonts.InterVariable.woff2");
        if (stream is null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        return File(stream, "font/woff2");
    }

    /// <summary>
    /// Gets the settings the web client needs. Contains no secret.
    /// </summary>
    /// <returns>The public settings.</returns>
    [HttpGet("Config")]
    [Produces(MediaTypeNames.Application.Json)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult<object> GetConfig()
    {
        var c = Plugin.Instance?.Configuration ?? new PluginConfiguration();
        Response.Headers.CacheControl = "no-cache";
        return new
        {
            c.AccentColor,
            c.DockSidebar,
            c.ShowSearchBox,
            c.ShowHero,
            c.HeroItemCount,
            c.HeroIntervalSeconds,
            HeroSource = c.HeroSource.ToString(),
            c.HeroTrailers,
            c.ShowTop10,
            c.HoverPreview,
            c.UnwatchedDots,
            c.HideMyMediaRow,
            c.LoginBackdrops
        };
    }

    /// <summary>
    /// Gets random movie and series ids that have a backdrop, for the sign-in page.
    /// Returns an empty list unless the administrator enabled the option.
    /// Parental ratings above "teen" are skipped because nobody is signed in yet.
    /// </summary>
    /// <returns>Item ids.</returns>
    [HttpGet("LoginBackdrops")]
    [Produces(MediaTypeNames.Application.Json)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult<string[]> GetLoginBackdrops()
    {
        Response.Headers.CacheControl = "no-store";
        var c = Plugin.Instance?.Configuration;
        if (c is null || !c.LoginBackdrops)
        {
            return System.Array.Empty<string>();
        }

        var items = _libraryManager.GetItemList(new InternalItemsQuery
        {
            IncludeItemTypes = [BaseItemKind.Movie, BaseItemKind.Series],
            Recursive = true,
            IsVirtualItem = false,
            DtoOptions = new DtoOptions(false),
            ImageTypes = [ImageType.Primary],
            MaxParentalRating = new MediaBrowser.Model.Entities.ParentalRatingScore(13, null),
            OrderBy = [(ItemSortBy.Random, SortOrder.Ascending)],
            Limit = 40
        });

        return items.Select(i => i.Id.ToString("N", System.Globalization.CultureInfo.InvariantCulture)).ToArray();
    }

    private ActionResult Asset(string name, string contentType)
    {
        var stream = WebAssets.Open(name);
        if (stream is null)
        {
            return NotFound();
        }

        // The url carries a content hash, so a long cache is safe.
        Response.Headers.CacheControl = Request.Query.ContainsKey("v") ? "public, max-age=31536000, immutable" : "no-cache";
        return File(stream, contentType + "; charset=utf-8");
    }
}
