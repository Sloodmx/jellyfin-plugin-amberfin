using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.Amberfin.Configuration;

/// <summary>
/// Where the home page spotlight takes its items from.
/// </summary>
public enum HeroSource
{
    /// <summary>Most recently added movies and series.</summary>
    Latest,

    /// <summary>A random selection.</summary>
    Random,

    /// <summary>A random selection of items the user has not watched.</summary>
    Unwatched
}

/// <summary>
/// Amberfin settings, editable from the plugin page in the dashboard.
/// </summary>
public class PluginConfiguration : BasePluginConfiguration
{
    /// <summary>
    /// Gets or sets a value indicating whether the skin is injected at all.
    /// </summary>
    public bool Enabled { get; set; } = true;

    /// <summary>
    /// Gets or sets the accent color, as #rrggbb.
    /// </summary>
    public string AccentColor { get; set; } = "#e5a00d";

    /// <summary>
    /// Gets or sets a value indicating whether the side menu stays docked on wide screens.
    /// </summary>
    public bool DockSidebar { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether a search box is shown in the header.
    /// </summary>
    public bool ShowSearchBox { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether the home page shows a spotlight carousel.
    /// </summary>
    public bool ShowHero { get; set; } = true;

    /// <summary>
    /// Gets or sets the number of spotlight items.
    /// </summary>
    public int HeroItemCount { get; set; } = 8;

    /// <summary>
    /// Gets or sets the delay between two spotlight items, in seconds.
    /// </summary>
    public int HeroIntervalSeconds { get; set; } = 9;

    /// <summary>
    /// Gets or sets where spotlight items come from.
    /// </summary>
    public HeroSource HeroSource { get; set; } = HeroSource.Latest;

    /// <summary>
    /// Gets or sets a value indicating whether the spotlight plays muted YouTube trailers (desktop only).
    /// </summary>
    public bool HeroTrailers { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether the home page shows a Top 10 row.
    /// </summary>
    public bool ShowTop10 { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether hovering a poster opens a preview card (desktop only).
    /// </summary>
    public bool HoverPreview { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether unwatched movies and episodes get an accent dot.
    /// </summary>
    public bool UnwatchedDots { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether the large library tiles row on the home page is hidden.
    /// </summary>
    public bool HideMyMediaRow { get; set; } = true;

    /// <summary>
    /// Gets or sets a value indicating whether the sign-in page shows backdrops from the libraries.
    /// Off by default: it reveals some titles of the libraries to visitors who are not signed in.
    /// </summary>
    public bool LoginBackdrops { get; set; }
}
