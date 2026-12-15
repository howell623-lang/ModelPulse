#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DIST_DIR="$PKG_DIR/dist"
APP_BUNDLE="$DIST_DIR/ModelPulse.app"
CONTENTS_DIR="$APP_BUNDLE/Contents"
MACOS_DIR="$CONTENTS_DIR/MacOS"
RESOURCES_DIR="$CONTENTS_DIR/Resources"

echo "[1/4] Building ModelPulseMenuBar (release)..."
swift build -c release --package-path "$PKG_DIR"

RELEASE_BIN="$PKG_DIR/.build/release/ModelPulseMenuBar"
if [ ! -f "$RELEASE_BIN" ]; then
  echo "Error: release binary not found at $RELEASE_BIN"
  exit 1
fi

echo "[2/4] Assembling ModelPulse.app bundle..."
rm -rf "$APP_BUNDLE"
mkdir -p "$MACOS_DIR" "$RESOURCES_DIR"
cp "$RELEASE_BIN" "$MACOS_DIR/ModelPulse"
chmod +x "$MACOS_DIR/ModelPulse"

cat > "$CONTENTS_DIR/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleExecutable</key>
  <string>ModelPulse</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.modelpulse.menubar</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>ModelPulse</string>
  <key>CFBundleDisplayName</key>
  <string>ModelPulse</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleURLTypes</key>
  <array>
    <dict>
      <key>CFBundleURLName</key>
      <string>com.modelpulse.menubar.url</string>
      <key>CFBundleURLSchemes</key>
      <array>
        <string>modelpulse</string>
      </array>
    </dict>
  </array>
  <key>CFBundleShortVersionString</key>
  <string>0.2.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>LSUIElement</key>
  <true/>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

echo "[3/4] Generating AppIcon.icns..."
ICON_TMP="$(mktemp -d)"
ICONSET_DIR="$ICON_TMP/AppIcon.iconset"
mkdir -p "$ICONSET_DIR"

swift - "$ICON_TMP/icon_1024.png" <<'SWIFT'
import AppKit
import Foundation

let outPath = CommandLine.arguments[1]
let size = 1024
let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: size,
    pixelsHigh: size,
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bytesPerRow: 0,
    bitsPerPixel: 0
)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

let rect = NSRect(x: 0, y: 0, width: size, height: size)
let bgPath = NSBezierPath(roundedRect: rect.insetBy(dx: 48, dy: 48), xRadius: 210, yRadius: 210)
NSColor(calibratedRed: 0.06, green: 0.09, blue: 0.16, alpha: 1.0).setFill()
bgPath.fill()

// Subtle pulse ring
let ringPath = NSBezierPath(ovalIn: NSRect(x: 232, y: 232, width: 560, height: 560))
ringPath.lineWidth = 44
NSColor(calibratedRed: 0.13, green: 0.77, blue: 0.52, alpha: 0.35).setStroke()
ringPath.stroke()

// Center green status dot
let dotPath = NSBezierPath(ovalIn: NSRect(x: 352, y: 352, width: 320, height: 320))
NSColor(calibratedRed: 0.13, green: 0.77, blue: 0.52, alpha: 1.0).setFill()
dotPath.fill()

NSGraphicsContext.restoreGraphicsState()
if let png = rep.representation(using: .png, properties: [:]) {
    try png.write(to: URL(fileURLWithPath: outPath))
}
SWIFT

for px in 16 32 128 256 512; do
  sips -z "$px" "$px" "$ICON_TMP/icon_1024.png" --out "$ICONSET_DIR/icon_${px}x${px}.png" >/dev/null
  px2=$((px * 2))
  sips -z "$px2" "$px2" "$ICON_TMP/icon_1024.png" --out "$ICONSET_DIR/icon_${px}x${px}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET_DIR" -o "$RESOURCES_DIR/AppIcon.icns"
rm -rf "$ICON_TMP"

echo "[4/5] Ad-hoc signing ModelPulse.app..."
codesign --force --deep --sign - "$APP_BUNDLE"

ZIP_PATH="$DIST_DIR/ModelPulse-macOS.zip"
rm -f "$ZIP_PATH"
echo "[5/5] Packaging ModelPulse-macOS.zip..."
ditto -c -k --sequesterRsrc --keepParent "$APP_BUNDLE" "$ZIP_PATH"
shasum -a 256 "$ZIP_PATH"

echo "Done! Built:"
echo "  App: $APP_BUNDLE"
echo "  Zip: $ZIP_PATH"
