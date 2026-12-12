using System.IO;

namespace Jellyfin.Plugin.Amberfin;

/// <summary>
/// Access to the embedded css and js files.
/// </summary>
internal static class WebAssets
{
    /// <summary>
    /// Opens an embedded web asset.
    /// </summary>
    /// <param name="fileName">File name under Web/.</param>
    /// <returns>The stream, or null when missing.</returns>
    public static Stream? Open(string fileName)
    {
        return typeof(WebAssets).Assembly.GetManifestResourceStream("Jellyfin.Plugin.Amberfin.Web." + fileName);
    }
}
