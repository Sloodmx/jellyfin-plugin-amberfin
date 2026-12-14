using System;
using System.Threading.Tasks;
using Jellyfin.Data;
using Jellyfin.Database.Implementations.Enums;
using MediaBrowser.Controller.Net;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Jellyflix;

/// <summary>
/// When <c>HideAvatarChange</c> is on, refuses profile picture uploads and deletions
/// (POST/DELETE /UserImage, legacy /Users/{id}/Images/...) for non-administrators,
/// so hiding the button cannot be bypassed through the API.
/// </summary>
public class AvatarGuardMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<AvatarGuardMiddleware> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="AvatarGuardMiddleware"/> class.
    /// </summary>
    /// <param name="next">Next delegate.</param>
    /// <param name="logger">Logger.</param>
    public AvatarGuardMiddleware(RequestDelegate next, ILogger<AvatarGuardMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    /// <summary>
    /// Handles the request.
    /// </summary>
    /// <param name="context">HTTP context.</param>
    /// <param name="auth">Jellyfin authorization context.</param>
    /// <returns>A task.</returns>
    public async Task InvokeAsync(HttpContext context, IAuthorizationContext auth)
    {
        var cfg = Plugin.Instance?.Configuration;
        if (cfg is not null && cfg.Enabled && cfg.HideAvatarChange && IsAvatarWrite(context.Request))
        {
            var info = await auth.GetAuthorizationInfo(context).ConfigureAwait(false);
            var isAdmin = info.IsApiKey || (info.User is not null && info.User.HasPermission(PermissionKind.IsAdministrator));
            if (!isAdmin)
            {
                _logger.LogInformation("Jellyflix: profile picture change refused for {User}", info.User?.Username ?? "anonymous");
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }
        }

        await _next(context).ConfigureAwait(false);
    }

    /// <summary>
    /// Whether the request writes a user profile image.
    /// </summary>
    /// <param name="request">The request.</param>
    /// <returns>True for avatar uploads and deletions.</returns>
    public static bool IsAvatarWrite(HttpRequest request)
    {
        if (!HttpMethods.IsPost(request.Method) && !HttpMethods.IsDelete(request.Method))
        {
            return false;
        }

        var path = request.Path.Value ?? string.Empty;
        if (path.EndsWith("/UserImage", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        // Legacy route: /Users/{id}/Images/{type}[/{index}]
        var i = path.IndexOf("/Users/", StringComparison.OrdinalIgnoreCase);
        return i >= 0 && path.IndexOf("/Images", i + 7, StringComparison.OrdinalIgnoreCase) > 0;
    }
}
