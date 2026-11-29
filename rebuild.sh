#!/usr/bin/env bash
# 改完 scripts/ 里的东西后，跑这个重新出 APK
set -e
cd "$(dirname "$0")"
echo "① 拼接前端"
node scripts/build.mjs
echo "② 同步 Capacitor"
npx cap sync android
echo "③ 编译"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
cd android
./gradlew assembleDebug --no-daemon
cp app/build/outputs/apk/debug/app-debug.apk ../MarkdownNotes-v1.0.apk
echo
echo "完成：$(du -h ../MarkdownNotes-v1.0.apk | cut -f1)"
