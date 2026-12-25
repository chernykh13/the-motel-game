#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/little-farm/assets"
mkdir -p "$DEST"
download() {
  local name="$1"
  local url="$2"
  echo "Downloading $name"
  curl --fail --location --retry 3 --silent --show-error --user-agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36" --referer "https://poly.pizza/" "$url" --output "$DEST/$name"
  test -s "$DEST/$name"
}
download farmhouse.glb https://static.poly.pizza/507be572-66bd-419e-bf29-265cce2cf724.glb
download barn.glb https://static.poly.pizza/e0ecaf1c-bff4-4f30-9a53-0cf0c1c90deb.glb
download henhouse.glb https://static.poly.pizza/3f01eddc-5941-42f5-acb7-363f9db61fd8.glb
download fence.glb https://static.poly.pizza/e53463b2-c5e8-4734-bc36-9ea8581ab148.glb
download silo.glb https://static.poly.pizza/3944662c-ccdd-440d-94bf-a1e37624a536.glb
download windmill.glb https://static.poly.pizza/4807851f-46d4-4541-ae98-24ec0a525f0c.glb
download cow.glb https://static.poly.pizza/48c5f4af-07d6-4493-a261-0919967afe85.glb
download sheep.glb https://static.poly.pizza/a4bd2c4e-fe71-4dbd-9881-cf3ac8a00bbf.glb
download chicken.glb https://static.poly.pizza/9ba093a4-6525-4f3b-927d-98dca72e1e40.glb
download crops.glb https://static.poly.pizza/2df95a2a-38b4-40dd-ac8d-9b290b550c63.glb
echo "CC0 farm assets ready in $DEST"
