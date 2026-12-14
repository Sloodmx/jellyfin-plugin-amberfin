using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using Jellyfin.Plugin.Jellyflix.Configuration;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.Jellyflix;

/// <summary>
/// Jellyflix: a streaming-style skin for the Jellyfin web client.
/// </summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    /// <summary>
    /// Initializes a new instance of the <see cref="Plugin"/> class.
    /// </summary>
    /// <param name="applicationPaths">Instance of the <see cref="IApplicationPaths"/> interface.</param>
    /// <param name="xmlSerializer">Instance of the <see cref="IXmlSerializer"/> interface.</param>
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        MigrateLegacyConfiguration(applicationPaths.PluginConfigurationsPath);
        Instance = this;
    }

    /// <summary>
    /// The plugin was called Amberfin before 1.2.0.0: carry its settings file over
    /// once, so updating from the catalog keeps the admin's settings.
    /// </summary>
    /// <param name="configurationsPath">Jellyfin plugin configurations folder.</param>
    /// <returns>True when the legacy file was copied.</returns>
    public static bool MigrateLegacyConfiguration(string configurationsPath)
    {
        try
        {
            var current = Path.Combine(configurationsPath, "Jellyfin.Plugin.Jellyflix.xml");
            var legacy = Path.Combine(configurationsPath, "Jellyfin.Plugin.Amberfin.xml");
            if (File.Exists(current) || !File.Exists(legacy))
            {
                return false;
            }

            File.Copy(legacy, current);
            return true;
        }
        catch (IOException)
        {
            return false;
        }
        catch (UnauthorizedAccessException)
        {
            return false;
        }
    }

    /// <inheritdoc />
    public override string Name => "Jellyflix";

    /// <inheritdoc />
    public override Guid Id => Guid.Parse("4f3b7a52-8f0e-4c7a-9a8e-5b1d2c3e4f60");

    /// <inheritdoc />
    public override string Description => "A streaming-style skin for the Jellyfin web client.";

    /// <summary>
    /// Gets the current plugin instance.
    /// </summary>
    public static Plugin? Instance { get; private set; }

    /// <inheritdoc />
    public IEnumerable<PluginPageInfo> GetPages()
    {
        return
        [
            new PluginPageInfo
            {
                Name = Name,
                EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.configPage.html", GetType().Namespace)
            }
        ];
    }
}
