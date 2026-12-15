using System;
using System.Net.Http;
using System.Net.Mime;
using System.Threading;
using System.Threading.Tasks;
using MediaBrowser.Controller.Library;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Jellyflix.Api;

/// <summary>
/// Top 10 source for signed-in users.
/// </summary>
[ApiController]
[Route("Jellyflix")]
[Authorize]
public class JellyflixTop10Controller : ControllerBase
{
    private readonly ILibraryManager _libraryManager;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<JellyflixTop10Controller> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="JellyflixTop10Controller"/> class.
    /// </summary>
    /// <param name="libraryManager">Library manager.</param>
    /// <param name="httpClientFactory">Http client factory.</param>
    /// <param name="logger">Logger.</param>
    public JellyflixTop10Controller(ILibraryManager libraryManager, IHttpClientFactory httpClientFactory, ILogger<JellyflixTop10Controller> logger)
    {
        _logger = logger;
        _libraryManager = libraryManager;
        _httpClientFactory = httpClientFactory;
    }

    /// <summary>
    /// Gets the Top 10 candidates: library titles that trend on TMDb this
    /// week, most trending first. Empty when the source is set to local plays
    /// or TMDb is unreachable (the client then uses local plays).
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Item ids.</returns>
    [HttpGet("Top10")]
    [Produces(MediaTypeNames.Application.Json)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<ActionResult<string[]>> GetTop10(CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "private, max-age=600";
        var c = Plugin.Instance?.Configuration;
        if (c is null || !string.Equals(c.Top10Source, "Trending", StringComparison.Ordinal))
        {
            return Array.Empty<string>();
        }

        return await TrendingService.GetIdsAsync(_libraryManager, _httpClientFactory, _logger, cancellationToken).ConfigureAwait(false);
    }
}
