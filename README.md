# Amberfin

A Plex-inspired skin for the Jellyfin web client, shipped as a server plugin.

![Home](assets/home.png)

| Library | Details |
|---|---|
| ![Library](assets/library.png) | ![Details](assets/details.png) |

## What it changes

- Docked library sidebar on wide screens (Home, Favorites, every library, admin links for administrators)
- Search box in the header
- Spotlight carousel on the home page (recently added, random, or random unwatched), with logo, rating, genres, Play and More info
- Darker palette with an amber accent (configurable), rounded posters, accent outline on hover
- Details page with a full-width backdrop and a labelled Play button
- The large "My Media" tiles are hidden on the home page (optional), since the sidebar lists the libraries

Everything is scoped under one CSS class and the plugin never edits files on disk: disabling or uninstalling it gives the stock web client back at the next page load.

## Scope

Only the **web client** (browser, and apps that embed it such as Jellyfin Media Player) is restyled. Native apps (Android, Android TV, iOS, Roku, Samsung, LG...) draw their own interface and are not affected.

## Requirements

- Jellyfin **12.4** or newer
- The web client hosted by the server (the default)

## Install

### From the plugin repository (recommended)

1. Dashboard → Plugins → Repositories → add:
   ```
   https://raw.githubusercontent.com/Sloodmx/jellyfin-plugin-amberfin/manifest/manifest.json
   ```
2. Catalog → **Amberfin** → Install
3. Restart Jellyfin, then reload the web page (Ctrl+F5)

### Manually

1. Download `amberfin_<version>.zip` from the [releases](https://github.com/Sloodmx/jellyfin-plugin-amberfin/releases)
2. Extract `Jellyfin.Plugin.Amberfin.dll` into `<config>/plugins/Amberfin_<version>/`
3. Restart Jellyfin

## Settings

Dashboard → Plugins → Amberfin:

| Setting | Default | |
|---|---|---|
| Enable the skin | on | Off restores the stock web client without uninstalling |
| Accent color | `#e5a00d` | |
| Docked side menu | on | Screens wider than 1000 px |
| Search box in the header | on | |
| Hide the large library tiles | on | |
| Spotlight carousel | on | |
| Spotlight items | Recently added | Recently added, Random, Random not watched yet |
| Number of spotlight items | 8 | 1 to 20 |
| Seconds per spotlight item | 9 | |

Changes apply at the next page load.

## How it works

- A middleware registered by the plugin adds one `<link>` and one `<script>` tag to the web client's `index.html` as it is served. The file on disk is not modified.
- `GET /Amberfin/amberfin.css` and `GET /Amberfin/amberfin.js` serve the embedded assets (URLs carry a content hash, so upgrades bust the browser cache).
- `GET /Amberfin/Config` returns the display settings above. It is anonymous and contains no secret.
- The script only adds classes and a few elements (sidebar, search box, carousel). It never patches the web client's code, so an unexpected web client change degrades to the stock look instead of breaking the page.

## Build

```bash
dotnet build src/Jellyfin.Plugin.Amberfin -c Release -o out
dotnet test tests/Jellyfin.Plugin.Amberfin.Tests
```

Releases: push a tag `vX.Y.Z.W`. The `Release` workflow builds the zip, publishes the GitHub release and updates `manifest.json` on the `manifest` branch.

## License

GPL-3.0. Not affiliated with Plex Inc. or the Jellyfin project.
