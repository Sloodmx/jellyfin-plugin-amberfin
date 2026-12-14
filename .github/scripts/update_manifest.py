"""Add one version to the Jellyfin plugin repository manifest."""

import json
import sys
from datetime import datetime, timezone

GUID = "4f3b7a52-8f0e-4c7a-9a8e-5b1d2c3e4f60"


def main() -> None:
    path, version, target_abi, url, checksum = sys.argv[1:6]
    try:
        with open(path, encoding="utf-8") as f:
            manifest = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        manifest = []

    plugin = next((p for p in manifest if p.get("guid") == GUID), None)
    if plugin is None:
        plugin = {"guid": GUID, "versions": []}
        manifest.append(plugin)

    # Refresh the listing text on every release so the catalog never shows a stale description.
    plugin.update(
        {
            "name": "Jellyflix",
            "description": "Restyles the Jellyfin web client like a streaming service (visual language adapted from StreamFlix): top navigation, "
            "billboard, 16:9 rows with hover previews, Top 10, redesigned details, sign-in page and player.",
            "overview": "Streaming-style skin for the Jellyfin web client",
            "owner": "Sloodmx",
            "category": "General",
        }
    )

    plugin["versions"] = [v for v in plugin["versions"] if v.get("version") != version]
    plugin["versions"].insert(
        0,
        {
            "version": version,
            "changelog": f"See https://github.com/Sloodmx/jellyfin-plugin-jellyflix/releases/tag/v{version}",
            "targetAbi": target_abi,
            "sourceUrl": url,
            "checksum": checksum,
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        },
    )

    with open(path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
