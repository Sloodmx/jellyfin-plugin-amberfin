#!/usr/bin/env bash
# Start a throwaway Jellyfin with the freshly built Jellyflix dll and a small,
# fully local test library (no internet metadata, so screenshots are stable).
# Usage: tests/visual/setup.sh <path-to-dll>
set -euo pipefail

DLL=${1:?dll path}
IMAGE=${JF_IMAGE:-jellyfin/jellyfin:12.4.20261026-211555}
ROOT=${VT_ROOT:-$PWD/.vt}
PORT=${VT_PORT:-8096}
URL=http://localhost:$PORT
DOCKER=${DOCKER:-docker}
VER=$(grep -E '^version:' build.yaml | sed -E 's/.*"(.*)".*/\1/')
ABI=$(grep -E '^targetAbi:' build.yaml | sed -E 's/.*"(.*)".*/\1/')
GUID=$(grep -E '^guid:' build.yaml | sed -E 's/.*"(.*)".*/\1/')

rm -rf "$ROOT" && mkdir -p "$ROOT/config/plugins/Jellyflix_$VER" "$ROOT/media/movies" "$ROOT/media/shows"
cp "$DLL" "$ROOT/config/plugins/Jellyflix_$VER/"
cat > "$ROOT/config/plugins/Jellyflix_$VER/meta.json" <<EOF
{"guid":"$GUID","name":"Jellyflix","version":"$VER","targetAbi":"$ABI","status":"Active","autoUpdate":false}
EOF

# One 4 s clip reused everywhere, plus generated posters and backdrops.
FF="$DOCKER run --rm -v $ROOT/media:/media --entrypoint /usr/lib/jellyfin-ffmpeg/ffmpeg $IMAGE -loglevel error -y"
$FF -f lavfi -i testsrc2=size=1280x720:rate=24 -f lavfi -i sine=frequency=440 -t 4 \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest /media/clip.mp4
img() { # name WxH color text
  $FF -f lavfi -i "color=c=$3:s=$2" -frames:v 1 \
    -vf "drawtext=text='$4':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2" "/media/$1" 2>/dev/null \
  || $FF -f lavfi -i "color=c=$3:s=$2" -frames:v 1 "/media/$1"
}

COLORS=(0x8e1b1b 0x1b4f8e 0x2e7d32 0x6a1b9a 0xef6c00 0x00838f 0x5d4037 0x37474f)
i=0
while IFS='|' read -r title year genre; do
  [ -z "$title" ] && continue
  d="movies/$title ($year)"; c=${COLORS[$((i % 8))]}
  mkdir -p "$ROOT/media/$d"
  cp "$ROOT/media/clip.mp4" "$ROOT/media/$d/$title ($year).mp4"
  img "$d/poster.jpg" 400x600 "$c" "$title"
  img "$d/fanart.jpg" 1280x720 "$c" "$title"
  cat > "$ROOT/media/$d/movie.nfo" <<EOF
<movie><title>$title</title><year>$year</year><genre>$genre</genre><plot>Test plot for $title.</plot><mpaa>PG-13</mpaa><rating>7.$i</rating><dateadded>2026-02-$(printf %02d $((i + 1))) 10:00:00</dateadded></movie>
EOF
  i=$((i + 1))
done < tests/visual/movies.txt

for s in "Alpha Station" "Bright Harbor" "Cold Signal"; do
  d="shows/$s"; c=${COLORS[$((i % 8))]}; i=$((i + 1))
  mkdir -p "$ROOT/media/$d/Season 01" "$ROOT/media/$d/Season 02"
  img "$d/poster.jpg" 400x600 "$c" "$s"
  img "$d/fanart.jpg" 1280x720 "$c" "$s"
  echo "<tvshow><title>$s</title><genre>Drama</genre><plot>Test series $s.</plot><dateadded>2026-01-$(printf %02d $i) 10:00:00</dateadded></tvshow>" > "$ROOT/media/$d/tvshow.nfo"
  for se in 1 2; do for ep in 1 2 3 4; do
    cp "$ROOT/media/clip.mp4" "$ROOT/media/$d/Season 0$se/$s S0${se}E0$ep.mp4"
  done; done
done
rm "$ROOT/media/clip.mp4"
sudo -n chown -R 1000:1000 "$ROOT" 2>/dev/null || chmod -R a+rwX "$ROOT"

$DOCKER rm -f jf-vt >/dev/null 2>&1 || true
$DOCKER run -d --name jf-vt --user 1000:1000 -p $PORT:8096 -e TZ=UTC \
  -v "$ROOT/config:/config" -v "$ROOT/media:/media:ro" "$IMAGE" >/dev/null

# Ready = startup wizard endpoints answer (migrations run before that).
for _ in $(seq 1 120); do curl -sSf "$URL/Startup/Configuration" >/dev/null && break; sleep 2; done
H='Content-Type: application/json'
curl -sSf -X POST -H "$H" "$URL/Startup/Configuration" \
  -d '{"UICulture":"en-US","MetadataCountryCode":"US","PreferredMetadataLanguage":"en"}'
curl -sSf "$URL/Startup/User" >/dev/null
curl -sSf -X POST -H "$H" "$URL/Startup/User" -d '{"Name":"vt","Password":"vt-password"}'
curl -sSf -X POST -H "$H" "$URL/Startup/RemoteAccess" -d '{"EnableRemoteAccess":true}'
curl -sSf -X POST "$URL/Startup/Complete"

AUTH='MediaBrowser Client="vt", Device="ci", DeviceId="vt-ci", Version="1"'
TOKEN=$(curl -sSf -X POST -H "$H" -H "Authorization: $AUTH" "$URL/Users/AuthenticateByName" \
  -d '{"Username":"vt","Pw":"vt-password"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["AccessToken"])')
A="Authorization: $AUTH, Token=\"$TOKEN\""

# Local metadata only: nfo + poster/fanart next to the media.
OPTS='{"LibraryOptions":{"EnableRealtimeMonitor":false,"EnableInternetProviders":false,"MetadataSavers":[],
 "TypeOptions":[{"Type":"Movie","MetadataFetchers":[],"ImageFetchers":[]},{"Type":"Series","MetadataFetchers":[],"ImageFetchers":[]},
 {"Type":"Season","MetadataFetchers":[],"ImageFetchers":[]},{"Type":"Episode","MetadataFetchers":[],"ImageFetchers":["Embedded Image Extractor"]}]}}'
curl -sSf -X POST -H "$H" -H "$A" "$URL/Library/VirtualFolders?name=Movies&collectionType=movies&paths=/media/movies&refreshLibrary=false" -d "$OPTS"
curl -sSf -X POST -H "$H" -H "$A" "$URL/Library/VirtualFolders?name=TV%20Shows&collectionType=tvshows&paths=/media/shows&refreshLibrary=false" -d "$OPTS"
curl -sSf -X POST -H "$A" "$URL/Library/Refresh"

# Billboard: never rotate during a capture.
curl -sSf -H "$A" "$URL/Plugins/$GUID/Configuration" \
  | python3 -c 'import sys,json;c=json.load(sys.stdin);c["HeroIntervalSeconds"]=3600;print(json.dumps(c))' \
  | curl -sSf -X POST -H "$H" -H "$A" "$URL/Plugins/$GUID/Configuration" -d @-

# Wait for the scan to finish (all movies and episodes visible).
for _ in $(seq 1 90); do
  n=$(curl -sSf -H "$A" "$URL/Items?Recursive=true&IncludeItemTypes=Movie,Episode&Limit=0" \
      | python3 -c 'import sys,json;print(json.load(sys.stdin)["TotalRecordCount"])')
  [ "$n" -ge "$(( $(grep -c . tests/visual/movies.txt) + 24 ))" ] && break; sleep 2
done
sleep 5
echo "items=$n"
curl -sSf "$URL/web/index.html" | grep -q Jellyflix && echo "plugin injected"
