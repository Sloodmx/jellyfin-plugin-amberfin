# Jellyflix

A streaming-service style skin for the Jellyfin web client, shipped as a server plugin. Install it once on the server and every browser gets the new look: nothing to install on the clients. The visual language is adapted from StreamFlix, without its glass and motion effects.

![Home](assets/home.png)

| Top 10 and seasonal row | Details |
|---|---|
| ![Top 10](assets/top10.png) | ![Details](assets/details.png) |

| Library | Sign-in |
|---|---|
| ![Library](assets/library.png) | ![Sign-in](assets/login.png) |

| Player (paused) | Phone |
|---|---|
| ![Player paused](assets/player.png) | ![Phone](assets/phone.png) |

| Settings |
|---|
| ![Settings](assets/settings.png) |

## Features

### Look and navigation
- Netflix-style layout: top navigation bar (bottom tab bar on phones), dark palette, one accent color (Netflix red by default), bundled Inter font.
- Branding: your own name or logo in the top-left corner and on the sign-in page.
- Back button in the top bar, edge swipe to go back on phones, logo as the home button.
- Header search that keeps the focus while you type, even when the search page opens.
- Skeleton placeholders while My List and details pages load.

### Home
- Billboard with the title logo, Play, More info and My List, optional muted trailer (poster card on phones).
- Full-width poster rows: Continue Watching, New Movies, New TV Shows, Top 10, seasonal row, My List, Because You Watched, New Episodes, a hand-picked row and genre rows.
- **Row order**: tick the rows you want and order them with arrows in the settings.
- **Top 10**: this week's TMDb trends that are in your library (most trending first, refreshed every 6 hours), topped up with the most played titles. Shown on one line on desktop, with giant outlined numerals.
- **Seasonal row**: Christmas in December, Halloween in October, Valentine's Day, Easter and summer. Titles are picked from their TMDb keywords (two matching keywords or the holiday in the title, so a film with a single Christmas scene stays out), with a Horror / Romance genre fallback for Halloween and Valentine's Day.
- **Hand-picked row**: put a tag of your choice on movies or series (Edit metadata > Tags) and they get their own row.
- Row arrows, Shift+wheel and trackpad scrolling on desktop, free momentum swiping on phones.
- Badges: "Recently added" ribbons, a watched check mark, time left on Continue Watching.

### Hover preview (desktop)
- Hovering a card opens a preview with the backdrop, title logo, year, rating, runtime, "Ends at" time and quality.
- Quick actions: Play / Resume, My List, watched, and an options button that opens Jellyfin's own item menu (its entries follow each user's rights).
- Library and search grids show no buttons over the posters: the preview has them.

### Details page
- Title logo over the backdrop (the localized and original titles are hidden when a logo exists), quality chips (4K, HDR, Dolby Vision, Atmos, 5.1, CC), "Ends at" time.
- "Play S1:E4" on series, redesigned episode list with optional spoiler blur.

### Player
- Restyled controls, skip button and next-episode card.
- Quality menu with the resolution next to each bitrate ("1080p · 8 Mbps"), capped at the source resolution.
- Pause screen with the title logo, summary and end time.

### Sign-in page
- Centered dark glass card over Jellyfin's splash screen (or an optional poster wall).
- Works with password managers (named, autofill-friendly fields), optional external "Forgot password" link.

### Phones and TVs
- Phones: stacked details, full-width Play, round cast avatars, Netflix-style profile pages, bottom tab bar.
- TV layout in the browser: bigger cards and remote-friendly focus.
- TV apps that ship their own web client (Samsung Tizen, LG webOS): see [TV apps](#tv-apps-samsung-tizen-lg-webos).
- Honours reduced motion.

### Privacy and permissions
- An optional setting stops non-administrators from changing their profile picture (button hidden and the upload refused by the server).
- The account list on the sign-in page is hidden by default.

The plugin never edits files on disk: disabling or uninstalling it gives the stock web client back at the next page load.

## Compatibility

- Jellyfin **12.4** (target ABI `12.4.0.0`, .NET 10).
- Restyled: the **web client** served by Jellyfin, in browsers and in the official apps that load it from the server (Jellyfin for Android, Jellyfin for iOS, Jellyfin Media Player).
- Partly restyled: TV apps that ship their own copy of the web client (Samsung Tizen, LG webOS), through Jellyfin's custom CSS (see below).
- Not affected: fully native apps (Android TV, Google TV, Swiftfin, Roku...) draw their own interface.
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

## TV apps (Samsung Tizen, LG webOS)

These apps run their own copy of the web client, so the plugin script is not injected. They do apply Jellyfin's custom CSS, and the plugin serves a CSS-only build of the skin for them:

1. Dashboard > General (Branding) > **Custom CSS**, add this line (use the address your TV connects to):
   ```css
   @import url("https://your-server.example/Jellyflix/tv.css");
   ```
2. Save and restart the app on the TV.

The build is scoped to the TV layout, so browsers are not affected. It restyles colors, fonts, cards, details pages and the player; the parts built by the script (billboard, streaming rows, Top 10, hover preview) need the browser version.

## Settings

Dashboard > Plugins > Jellyflix. The page is split into tabs. Changes apply at the next page load (F5), no restart needed.

| Setting | Default | Description |
|---|---|---|
| **Brand** | | |
| Brand name | empty | Text shown top left and on the sign-in page. Empty uses the server name. |
| Brand logo URL | empty | Optional image (https://... or /path) shown instead of the brand name. |
| Logo height (px) | `44` | Height of the logo in the top bar; the sign-in page shows it twice as large. |
| Accent color | `#e50914` | Buttons, progress bars and highlights. |
| Poster size | Medium | Size of the cards in rows and libraries. |
| **Home** | | |
| Billboard | on | Large featured title at the top of the home page. |
| Billboard on phones too | off | Poster-style billboard card on screens 800 px wide or less. |
| Billboard items | Recently added | Where the billboard picks its titles (recently added, random, random not watched yet). |
| Number of billboard items | `8` | How many titles the billboard rotates through. |
| Seconds per billboard item | `9` | Delay before the billboard moves to the next title. |
| Play trailers in the billboard | on | Muted YouTube trailer (youtube-nocookie.com), desktop only, never with reduced motion. |
| Streaming-style rows | on | Replaces the stock home sections with full-width rows. |
| Hide the large library tiles | on | The top menu already lists the libraries. |
| Preview card on hover | on | Desktop only: hovering a card opens the preview with details and quick actions. |
| My List buttons | on | Adds a + button to the billboard and previews. |
| NEW badge duration (days) | `7` | Titles added in the last N days get a ribbon. 0 turns it off. |
| Dot on unwatched titles | off | Small accent dot on movies and episodes not watched yet. |
| **Rows** | | |
| Row list | all on | Tick the rows to show and set their order with the arrows: Continue Watching, New Movies / New TV Shows, Top 10, Seasonal row, My List, Because You Watched, New Episodes, Hand-picked row, Genre rows. |
| Top 10 source | Trending | Trending: this week's TMDb trends found in the library, topped up with the most played titles (uses Jellyfin's built-in TMDb access, nothing to configure). Local: most played titles. |
| Number of genre rows | `3` | How many genre rows to show. |
| Hand-picked row tag | `jellyflix-featured` | Tag movies or series with this (Edit metadata > Tags) to show them in a row. Empty hides the row. |
| Hand-picked row title | empty | Empty uses "Staff Picks" in the user's language. |
| **Details** | | |
| Redesigned episode list | on | Thumbnails, runtimes and summaries on series and season pages. |
| Blur unwatched episode thumbnails | off | Revealed on hover or focus. |
| Blur unwatched episode summaries too | off | Only applies when thumbnail blur is on. |
| **Player** | | |
| Restyled player controls | on | Seek bar, buttons, skip intro and the next-episode card. |
| Pause screen | on | Shows the title, summary and end time after the video has been paused for a while. |
| Pause screen delay (seconds) | `10` | How long the video stays paused before the pause screen appears. |
| **Sign-in** | | |
| Background | Jellyfin default | Jellyfin's splash screen, a plain background, or a poster wall (random posters, ratings above 13 skipped). |
| Forgot password link | empty | Optional https:// page (for example an LDAP self-service portal). Empty keeps Jellyfin's own reset flow. |
| Show account tiles (Who's watching) | off | Off: always ask for username and password. On: users not hidden from the login screen appear as tiles. |
| Hide the profile picture change button | off | Hides the picture buttons on the profile page and makes the server refuse uploads from non-administrators. |
| **Advanced** | | |
| Enable the skin | on | Turn off to get the stock web client back without uninstalling. |
| Search in the header | on | Search icon in the top bar that opens a search field. |

## Privacy

- **Account list hidden by default**: the sign-in page always asks for a username and password unless account tiles are enabled.
- **Poster wall off by default**: it shows random posters to visitors who are not signed in, so it is opt-in.
- `GET /Jellyflix/Config` and `GET /Jellyflix/tv.css` are anonymous because the sign-in page and TV apps need them; they only contain display settings and styles, never a secret.
- `GET /Jellyflix/Top10` requires a signed-in user. The server asks TMDb for its weekly trends (with Jellyfin's own TMDb key) at most every 6 hours; browsers never contact TMDb.
- Trailers load from `youtube-nocookie.com` on desktop browsers only, and can be turned off.

## Uninstall

Dashboard > Plugins > Jellyflix > Uninstall, then restart Jellyfin and reload the page. To switch the look off without uninstalling, untick **Enable the skin** in the Advanced tab. If you added the TV import line to the custom CSS, remove it too.

## How it works

- A middleware adds one `<link>` and one `<script>` tag to the web client's `index.html` as it is served. The file on disk is not modified.
- `GET /Jellyflix/jellyflix.css` and `GET /Jellyflix/jellyflix.js` serve the embedded assets; URLs carry a content hash, so upgrades bust the browser cache.
- The script only adds classes and a few elements. It never patches the web client's code, so an unexpected web client change degrades to the stock look instead of breaking the page.
- `GET /Jellyflix/tv.css` is the same stylesheet rewritten for the TV layout, without the parts that need the script.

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
