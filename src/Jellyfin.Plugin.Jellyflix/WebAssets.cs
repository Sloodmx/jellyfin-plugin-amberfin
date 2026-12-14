using System;
using System.IO;
using System.Linq;
using System.Text;

namespace Jellyfin.Plugin.Jellyflix;

/// <summary>
/// Access to the embedded web assets. jellyflix.js and jellyflix.css are served
/// as the core file followed by every feature module under Web/modules, in
/// name order, so a module can never load before the core it depends on.
/// </summary>
internal static class WebAssets
{
    private const string Prefix = "Jellyfin.Plugin.Jellyflix.Web.";
    private static readonly Lazy<byte[]> _js = new(() => Bundle("jellyflix.js", ".js"));
    private static readonly Lazy<byte[]> _css = new(() => Bundle("jellyflix.css", ".css"));

    /// <summary>
    /// Opens an embedded web asset.
    /// </summary>
    /// <param name="fileName">File name under Web/, dots for folders.</param>
    /// <returns>The stream, or null when missing.</returns>
    public static Stream? Open(string fileName)
    {
        if (string.Equals(fileName, "jellyflix.js", StringComparison.Ordinal))
        {
            return new MemoryStream(_js.Value, false);
        }

        if (string.Equals(fileName, "jellyflix.css", StringComparison.Ordinal))
        {
            return new MemoryStream(_css.Value, false);
        }

        return typeof(WebAssets).Assembly.GetManifestResourceStream(Prefix + fileName);
    }

    private static byte[] Bundle(string core, string extension)
    {
        var asm = typeof(WebAssets).Assembly;
        var names = asm.GetManifestResourceNames()
            .Where(n => n.StartsWith(Prefix + "modules.", StringComparison.Ordinal)
                && n.EndsWith(extension, StringComparison.Ordinal))
            .OrderBy(n => n, StringComparer.Ordinal)
            .Prepend(Prefix + core);

        var sb = new StringBuilder();
        foreach (var name in names)
        {
            using var s = asm.GetManifestResourceStream(name);
            if (s is null)
            {
                continue;
            }

            using var reader = new StreamReader(s, Encoding.UTF8);
            sb.Append("\n/* ").Append(name.AsSpan(Prefix.Length)).Append(" */\n");
            sb.Append(reader.ReadToEnd());
        }

        return Encoding.UTF8.GetBytes(sb.ToString());
    }
}
