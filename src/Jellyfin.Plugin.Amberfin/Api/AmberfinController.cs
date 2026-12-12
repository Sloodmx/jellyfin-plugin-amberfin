using System.Net.Mime;
using Jellyfin.Plugin.Amberfin.Configuration;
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
            c.HideMyMediaRow
        };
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
