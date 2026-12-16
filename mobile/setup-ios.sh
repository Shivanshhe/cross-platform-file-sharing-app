#!/usr/bin/env bash
# Run on a Mac: creates the iOS project and allows local-network (offline LAN) connections.
set -euo pipefail
cd "$(dirname "$0")"
npm install
npm run sync-web
[ -d ios ] || npx cap add ios
npx cap sync ios
npx -y @capacitor/assets@3 generate --ios --iconBackgroundColor '#0b0920' --splashBackgroundColor '#0b0920' || true
PLIST=ios/App/App/Info.plist
pb() { /usr/libexec/PlistBuddy -c "$1" "$PLIST" 2>/dev/null || true; }
pb "Delete :NSAppTransportSecurity"
pb "Add :NSAppTransportSecurity dict"
pb "Add :NSAppTransportSecurity:NSAllowsLocalNetworking bool true"
pb "Add :NSAppTransportSecurity:NSAllowsArbitraryLoads bool true"
pb "Delete :NSLocalNetworkUsageDescription"
pb "Add :NSLocalNetworkUsageDescription string Orbit Share connects to your computer over Wi-Fi to send and receive files."
pb "Add :UIFileSharingEnabled bool true"
pb "Add :LSSupportsOpeningDocumentsInPlace bool true"
echo "iOS project ready: open ios/App/App.xcworkspace (or run: npx cap open ios)"
