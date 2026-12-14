using System;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Microsoft.Net.Http.Headers;

namespace Jellyfin.Plugin.Jellyflix;

/// <summary>
/// Adds the Jellyflix stylesheet and script to the web client's index.html.
/// The file on disk is never modified: the tags are added to the response only,
/// so uninstalling or disabling the plugin restores the stock page at once.
/// </summary>
public class IndexInjectionMiddleware
{
    private const string Marker = "data-jellyflix";
    private readonly RequestDelegate _next;
    private readonly ILogger<IndexInjectionMiddleware> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="IndexInjectionMiddleware"/> class.
    /// </summary>
    /// <param name="next">Next delegate in the pipeline.</param>
    /// <param name="logger">Logger.</param>
    public IndexInjectionMiddleware(RequestDelegate next, ILogger<IndexInjectionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    /// <summary>
    /// Processes one request.
    /// </summary>
    /// <param name="context">HTTP context.</param>
    /// <returns>A task.</returns>
    public async Task InvokeAsync(HttpContext context)
    {
        var config = Plugin.Instance?.Configuration;
        if (config is null || !config.Enabled || !IsIndexRequest(context.Request))
        {
            await _next(context).ConfigureAwait(false);
            return;
        }

        // Ask for an uncompressed, unconditional response so the body can be edited.
        context.Request.Headers.Remove(HeaderNames.AcceptEncoding);
        context.Request.Headers.Remove(HeaderNames.IfModifiedSince);
        context.Request.Headers.Remove(HeaderNames.IfNoneMatch);

        var originalBody = context.Response.Body;
        await using var buffer = new MemoryStream();
        context.Response.Body = buffer;
        try
        {
            await _next(context).ConfigureAwait(false);
        }
        finally
        {
            context.Response.Body = originalBody;
        }

        buffer.Position = 0;
        var contentType = context.Response.ContentType ?? string.Empty;
        if (context.Response.StatusCode != StatusCodes.Status200OK
            || !contentType.StartsWith("text/html", StringComparison.OrdinalIgnoreCase)
            || context.Response.Headers.ContainsKey(HeaderNames.ContentEncoding))
        {
            await buffer.CopyToAsync(originalBody).ConfigureAwait(false);
            return;
        }

        string html;
        using (var reader = new StreamReader(buffer, Encoding.UTF8, false, 4096, leaveOpen: true))
        {
            html = await reader.ReadToEndAsync().ConfigureAwait(false);
        }

        var patched = Inject(html, VersionTag());
        if (ReferenceEquals(patched, html))
        {
            _logger.LogWarning("Jellyflix: no </head> found in index.html, skin not injected");
        }

        var bytes = Encoding.UTF8.GetBytes(patched);
        context.Response.ContentLength = bytes.Length;
        context.Response.Headers.Remove(HeaderNames.ETag);
        context.Response.Headers.Remove(HeaderNames.LastModified);
        context.Response.Headers.CacheControl = "no-cache";
        await originalBody.WriteAsync(bytes).ConfigureAwait(false);
    }

    /// <summary>
    /// Inserts the stylesheet and script tags before the closing head tag.
    /// Returns the same instance when nothing was injected.
    /// </summary>
    /// <param name="html">Original index.html.</param>
    /// <param name="version">Cache-busting token.</param>
    /// <returns>Patched html.</returns>
    public static string Inject(string html, string version)
    {
        ArgumentNullException.ThrowIfNull(html);
        if (html.Contains(Marker, StringComparison.Ordinal))
        {
            return html;
        }

        var idx = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
        if (idx < 0)
        {
            return html;
        }

        var tags = "<link rel=\"stylesheet\" " + Marker + " href=\"../Jellyflix/jellyflix.css?v=" + version + "\">"
            + "<script defer " + Marker + " src=\"../Jellyflix/jellyflix.js?v=" + version + "\"></script>";
        return html.Insert(idx, tags);
    }

    /// <summary>
    /// Returns true for the requests that serve the web client's index.html.
    /// </summary>
    /// <param name="request">Request.</param>
    /// <returns>True when the request targets index.html.</returns>
    public static bool IsIndexRequest(HttpRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        // HEAD has no body to patch: let it through untouched.
        if (!HttpMethods.IsGet(request.Method))
        {
            return false;
        }

        var path = request.Path.Value ?? string.Empty;
        return path.EndsWith("/web/", StringComparison.OrdinalIgnoreCase)
            || path.EndsWith("/web/index.html", StringComparison.OrdinalIgnoreCase);
    }

    private static string VersionTag()
    {
        return ResourceVersion.Value;
    }
}
