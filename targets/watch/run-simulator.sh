#!/bin/bash
# Build the watch app and open it on the Apple Watch simulator that is already running.
# Sample screens: ./run-simulator.sh -screen live -activity hike
# This is a preview only: a real watch needs the app embedded in the signed iPhone app.
set -euo pipefail
cd "$(dirname "$0")"
OUT=$(mktemp -d)
APP="$OUT/NomadRunWatch.app"
ID=mn.nomadrun.app.watchkitapp
mkdir "$APP"
cp assets/*.png assets/*.ttf "$APP/"

WATCH=${WATCH:-$(xcrun simctl list devices booted | grep "Apple Watch" | head -1 | grep -oE '[0-9A-F-]{36}' || true)}
[ -n "$WATCH" ] || { echo "Open an Apple Watch simulator first."; exit 1; }

cat > "$APP/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>$ID</string>
  <key>CFBundleExecutable</key><string>NomadRunWatch</string>
  <key>CFBundleName</key><string>NomadRun</string>
  <key>CFBundleDisplayName</key><string>NomadRun</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleSupportedPlatforms</key><array><string>WatchSimulator</string></array>
  <key>DTPlatformName</key><string>watchsimulator</string>
  <key>MinimumOSVersion</key><string>11.0</string>
  <key>UIDeviceFamily</key><array><integer>4</integer></array>
  <key>WKApplication</key><true/>
  <key>WKWatchOnly</key><true/>
  <key>WKBackgroundModes</key><array><string>workout-processing</string></array>
  <key>UIAppFonts</key><array>
    <string>Anton-Regular.ttf</string><string>Onest-Bold.ttf</string>
    <string>Onest-Black.ttf</string><string>Unbounded-ExtraBold.ttf</string>
  </array>
  <key>NSLocationWhenInUseUsageDescription</key><string>NomadRun uses your location during outdoor runs and hikes to draw your route.</string>
  <key>NSMotionUsageDescription</key><string>NomadRun measures how far you climb during runs and hikes.</string>
  <key>NSHealthShareUsageDescription</key><string>NomadRun shows your steps, distance, calories and heart rate during a run.</string>
  <key>NSHealthUpdateUsageDescription</key><string>NomadRun saves the runs you record on your watch as workouts.</string>
</dict></plist>
PLIST
cat > "$OUT/app.entitlements" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>application-identifier</key><string>$ID</string>
  <key>com.apple.developer.healthkit</key><true/>
</dict></plist>
PLIST

xcrun --sdk watchsimulator swiftc -D DEBUG -swift-version 5 -parse-as-library \
  -target "$(uname -m)-apple-watchos11.0-simulator" -module-name NomadRunWatch ./*.swift \
  -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __entitlements -Xlinker "$OUT/app.entitlements" \
  -o "$APP/NomadRunWatch"
codesign --force --sign - "$APP"
xcrun simctl install "$WATCH" "$APP"
xcrun simctl launch --terminate-running-process "$WATCH" "$ID" "$@"
