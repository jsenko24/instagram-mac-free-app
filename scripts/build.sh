#!/bin/sh
# Buduje aplikację do dist/. Zmienne: NAME (nazwa), ARCH (arm64, x64, universal).
# Jeśli istnieje assets/local-icon.png (tylko u Ciebie, poza repozytorium), używa tej ikony.
set -e
cd "$(dirname "$0")/.."
NAME="${NAME:-Instagram Mac Free App}"
ARCH="${ARCH:-$(uname -m | sed 's/x86_64/x64/')}"
ICON=assets/icon.png
[ -f assets/local-icon.png ] && ICON=assets/local-icon.png

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
SET="$TMP/icon.iconset"
mkdir -p "$SET"
for s in 16 32 128 256 512; do
  sips -z $s $s "$ICON" --out "$SET/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$ICON" --out "$SET/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$SET" -o "$TMP/icon.icns"

cat > "$TMP/extend.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>NSCameraUsageDescription</key><string>Kamera jest potrzebna do rozmów wideo i zdjęć na Instagramie.</string>
<key>NSMicrophoneUsageDescription</key><string>Mikrofon jest potrzebny do rozmów i wiadomości głosowych.</string>
<key>NSAudioCaptureUsageDescription</key><string>Dźwięk systemu jest potrzebny przy udostępnianiu ekranu.</string>
</dict></plist>
PLIST

# Opcjonalnie: ręcznie pobrany silnik z vendor/ (przy wolnym łączu).
ZIPDIR=""
[ -d vendor ] && ZIPDIR="--electron-zip-dir=vendor"

npx electron-packager . "$NAME" --platform=darwin --arch="$ARCH" --out=dist --overwrite $ZIPDIR \
  --icon="$TMP/icon.icns" --app-bundle-id=io.github.jsenko24.instagram-mac-free-app --extend-info="$TMP/extend.plist" \
  --prune=true --ignore='^/vendor' --ignore='^/dist' --ignore='^/scripts' --ignore='^/assets' --ignore='^/docs' --ignore='^/\.github'

codesign --force --deep --sign - "dist/$NAME-darwin-$ARCH/$NAME.app"
