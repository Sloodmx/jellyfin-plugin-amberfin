# Jellyflix

A streaming-service style skin for the Jellyfin web client, shipped as a server plugin. The visual language is adapted from StreamFlix, without its glass and motion effects. Install it once on the server and every browser gets the new look: nothing to install on the clients.

![Home](assets/home.png)

| Details | Sign-in |
|---|---|
| ![Details](assets/details.png) | ![Sign-in](assets/login.png) |

| Player (paused) | Phone |
|---|---|
| ![Player paused](assets/player.png) | ![Phone](assets/phone.png) |

## Features

- **Netflix-style layout**: top navigation bar (bottom tab bar on phones), dark palette, one accent color (Netflix red by default), bundled Inter font.
- **Branding**: your own name or logo in the top-left corner and on the sign-in page.
- **Home**: billboard with title logo, Play and More info, optional muted trailer (poster card on phones); full-width 16:9 rows; Top 10; My List; Because you watched; New episodes; genre rows; a hand-picked row driven by a tag; NEW badges.
- **Hover mini card** (desktop): the card expands with backdrop, details and quick actions (play, My List, watched).
- **Details page**: title logo over the backdrop, quality chips (4K, HDR, Dolby Vision, Atmos, 5.1, CC), "Play S1:E4" on series, redesigned episode list with optional spoiler blur.
- **Player**: restyled controls, skip button and next-episode card, pause screen with title and summary.
- **Sign-in page**: centered Netflix-like form over Jellyfin's splash screen, works with password managers (named, autofill-friendly fields), optional external "Forgot password" link.
- **Phone and TV layouts**: stacked details and full-width Play on phones, back button and edge swipe to go back, Netflix-style profile pages, round cast avatars; remote-friendly focus on TVs; honours reduced motion.
- **Navigation**: back button in the top bar, row arrows and Shift+wheel / trackpad scrolling on desktop, skeleton placeholders while My List and details pages load.
- **Profile pictures**: an optional setting stops non-administrators from changing their picture (button hidden and the upload refused by the server).

The plugin never edits files on disk: disabling or uninstalling it gives the stock web client back at the next page load.

## Compatibility

- Jellyfin **12.4** (target ABI `12.4.0.0`, .NET 10).
- Only the **web client** served by Jellyfin is restyled: browsers, and the official apps that embed it (Jellyfin for Android, Jellyfin for iOS, Jellyfin Media Player). Fully native apps (Android TV, Swiftfin, Roku, Samsung, LG...) draw their own interface and are not affected.
- Upgrading from **Amberfin** (the former name, up to 1.1.1.0): settings are carried over automatically on the first start; the old `Amberfin_*` plugin folder can then be deleted.

## Install

### From the plugin repository (recommended)

1. Dashboard > Plugins > Repositories > **+**, then add:
   ```
   https://raw.githubusercontent.com/Sloodmx/jellyfin-plugin-jellyflix/manifest/manifest.json
   ```
2. Dashboard > Plugins > Catalog > **Jellyflix** > Install.
3. Restart Jellyfin, then reload the web page (Ctrl+F5).

Updates then appear in the catalog like any other plugin.

### Manually

1. Download `jellyflix_<version>.zip` from the [releases](https://github.com/Sloodmx/jellyfin-plugin-jellyflix/releases).
2. Extract `Jellyfin.Plugin.Jellyflix.dll` into `<config>/plugins/Jellyflix_<version>/`.
3. Restart Jellyfin.

## Settings

Dashboard > Plugins > Jellyflix. Changes apply at the next page load (F5), no restart needed.

| Setting | Default | Description |
|---|---|---|
| **Branding** | | |
| Brand name | empty | Text shown top left and on the sign-in page. Empty uses the server name. |
| Brand logo URL | empty | Optional image (https://... or /path) shown instead of the brand name. Empty keeps the text. |
| Accent color | `#e50914` | Buttons, progress bars and highlights. Netflix red is #e50914. |
| Poster size | Medium | Size of the cards in rows and libraries. |
| **Home** | | |
| Billboard | on | Large featured title at the top of the home page. |
| Billboard on phones too | off | Poster-style billboard card with Play and My List on screens 800 px wide or less. |
| Billboard items | Recently added | Where the billboard picks its titles. |
| Number of billboard items | `8` | How many titles the billboard rotates through. |
| Seconds per billboard item | `9` | Delay before the billboard moves to the next title. |
| Play trailers in the billboard | on | Muted YouTube trailer (youtube-nocookie.com), desktop only, never with reduced motion. |
| Streaming-style rows | on | Replaces the stock home sections with full-width rows of 16:9 cards. |
| Top 10 row | on | Most played titles, then the best rated ones. |
| My List row | on | Your Jellyfin favorites. |
| Because you watched row | on | Titles similar to the last movie or series you played. |
| New episodes row | on | Recently added episodes you have not watched. |
| Top 10 source | Trending | Trending: this week's TMDb trends that are in the library, topped up with the most played titles. Local: most played titles. |
| Row order | continue, latest, top10, seasonal, mylist, because, neweps, featured, genres | Order of the home rows, set with arrows in the Rows tab. |
| Seasonal row | on | Themed row around holidays (Halloween in October, Christmas in December, Valentine's Day, Easter, summer), picked from tags (TMDb keywords) with a genre fallback. |
| Genre rows | on | One row per popular genre. |
| Number of genre rows | `3` | How many genre rows to show. |
| Hand-picked row tag | `jellyflix-featured` | Tag movies or series with this (Edit metadata, Tags) to show them in a row. Empty hides the row. |
| Hand-picked row title | empty | Empty uses "Staff picks" in the user's language. |
| Hide the large library tiles | on | The top menu already lists the libraries. |
| Preview card on hover | on | Desktop only: hovering a card expands it with details and quick actions. |
| My List buttons | on | Adds a + button to the billboard and previews. |
| NEW badge duration (days) | `7` | Titles added in the last N days get a NEW badge. 0 turns it off. |
| Dot on unwatched titles | off | Small accent dot on movies and episodes not watched yet. |
| **Details** | | |
| Redesigned episode list | on | Thumbnails, runtimes and summaries on series and season pages. |
| Blur unwatched episode thumbnails | off | Revealed on hover or focus. |
| Blur unwatched episode summaries too | off | Only applies when thumbnail blur is on. |
| **Player** | | |
| Restyled player controls | on | Seek bar, buttons, skip intro and the next-episode card. |
| Pause screen | on | Shows the title and summary after the video has been paused for a while. |
| Pause screen delay (seconds) | `10` | How long the video stays paused before the pause screen appears. |
| **Sign-in** | | |
| Background | Jellyfin default | The poster wall shows random posters to visitors who are not signed in (ratings above 13 are skipped). Off by default. |
| Forgot password link | empty | Optional https:// page (for example an LDAP self-service portal). Empty keeps Jellyfin's own reset flow. |
| Show account tiles (Who's watching) | off | Off: always ask for username and password. On: users not hidden from the login screen appear as tiles. |
| Hide the profile picture change button | off | Hides the add/delete image buttons on the profile page and makes the server refuse picture uploads from non-administrators. |
| **Advanced** | | |
| Enable the skin | on | Turn off to get the stock web client back without uninstalling. |
| Search in the header | on | Search icon in the top bar that opens a search field. |

## Privacy

- **Account list hidden by default**: the sign-in page always asks for a username and password. Account tiles (and the Switch Profile menu entry) only appear if you enable them, and even then only for users not hidden from the login screen in Jellyfin.
- **Poster wall off by default**: the sign-in background follows Jellyfin's own branding. The optional poster wall shows random posters to visitors who are not signed in, so it is opt-in (titles rated above 13 are skipped).
- `GET /Jellyflix/Config` is anonymous because the sign-in page needs it; it only contains the display settings above, never a secret.
- Trailers (opt-out) load from `youtube-nocookie.com` on desktop browsers only.

## Uninstall

Dashboard > Plugins > Jellyflix > Uninstall, then restart Jellyfin and reload the page. To switch the look off without uninstalling, untick **Enable the skin** under Advanced.

## How it works

- A middleware adds one `<link>` and one `<script>` tag to the web client's `index.html` as it is served. The file on disk is not modified.
- `GET /Jellyflix/jellyflix.css` and `GET /Jellyflix/jellyflix.js` serve the embedded assets; URLs carry a content hash, so upgrades bust the browser cache.
- The script only adds classes and a few elements. It never patches the web client's code, so an unexpected web client change degrades to the stock look instead of breaking the page.

## Build

```bash
dotnet build src/Jellyfin.Plugin.Jellyflix -c Release -o out
dotnet test tests/Jellyfin.Plugin.Jellyflix.Tests
```

Releases: push a tag `vX.Y.Z.W`. The `Release` workflow builds the zip, publishes the GitHub release and updates `manifest.json` on the `manifest` branch. See [CHANGELOG.md](CHANGELOG.md).

## Credits

Parts of the visual design are adapted from StreamFlix for Jellyfin (https://github.com/streamflix-dev/jellyfin-streamflix), GPLv3.

## License

GPL-3.0. Not affiliated with Netflix, Inc. or the Jellyfin project.
