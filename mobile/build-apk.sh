#!/usr/bin/env bash
# Builds a signed release APK. Needs the Android SDK (ANDROID_HOME) and Java 21.
# Usage: KEYSTORE=path/to/orbit-share.keystore KEYPASS=yourpassword ./build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"
npm install && npm run sync-web && npx cap sync android
(cd android && ./gradlew assembleRelease)
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
"$BT/zipalign" -f -p 4 android/app/build/outputs/apk/release/app-release-unsigned.apk /tmp/orbit-aligned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --ks-key-alias orbitshare --out OrbitShare-android.apk /tmp/orbit-aligned.apk
echo "Built mobile/OrbitShare-android.apk"
