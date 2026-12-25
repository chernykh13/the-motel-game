#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/little-farm/assets"
MANIFEST="$ROOT/tools/cc0_assets.txt"
while IFS='|' read -r relative url; do
  [ -z "$relative" ] && continue
  target="$DEST/$relative"
  mkdir -p "$(dirname "$target")"
  echo "Downloading $relative"
  curl --fail --location --retry 3 --silent --show-error "$url" --output "$target"
  test -s "$target"
done < "$MANIFEST"
echo "Quaternius CC0 assets ready in $DEST"
