#!/usr/bin/env bash
# 루나 가디언 v1.2.0 — `npx cap add android` 후 생성된 Android 프로젝트에
# 앱 이름/아이콘/스플래시/세로 고정/버전/테마를 적용한다.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MAIN="$ROOT/android/app/src/main"

if [ ! -d "$MAIN" ]; then
  echo "android platform not found at $MAIN — run 'npx cap add android' first" >&2
  exit 1
fi

echo "==> applying resource overlay (strings / colors / styles / icons / splash)"
cp -R "$ROOT/android-overlay/app/src/main/." "$MAIN/"

echo "==> patching AndroidManifest.xml (portrait lock + adjustResize)"
python3 - "$MAIN/AndroidManifest.xml" <<'PY'
import re, sys

path = sys.argv[1]
s = open(path, encoding="utf-8").read()

if "android:screenOrientation" not in s:
    m = re.search(r"<activity\b[^>]*>", s, re.S)
    if not m:
        raise SystemExit("activity tag not found in AndroidManifest.xml")
    tag = m.group(0)
    new_tag = tag[:-1].rstrip() + '\n            android:screenOrientation="portrait"\n            android:windowSoftInputMode="adjustResize">'
    s = s.replace(tag, new_tag, 1)

open(path, "w", encoding="utf-8").write(s)
print("manifest patched")
PY

echo "==> patching app/build.gradle (versionName 1.2.0 / versionCode 120)"
python3 - "$ROOT/android/app/build.gradle" <<'PY'
import re, sys

path = sys.argv[1]
s = open(path, encoding="utf-8").read()
s = re.sub(r'versionName\s+"[^"]*"', 'versionName "1.2.0"', s)
s = re.sub(r"versionCode\s+\d+", "versionCode 120", s)
open(path, "w", encoding="utf-8").write(s)
print("build.gradle patched")
PY

echo "==> verifying key settings"
grep -q 'screenOrientation="portrait"' "$MAIN/AndroidManifest.xml" && echo "  screenOrientation=portrait OK"
grep -q '<string name="app_name">루나 가디언</string>' "$MAIN/res/values/strings.xml" && echo "  app_name=루나 가디언 OK"
grep -q 'versionName "1.2.0"' "$ROOT/android/app/build.gradle" && echo "  versionName=1.2.0 OK"
ls "$MAIN/res/mipmap-xxxhdpi/"
echo "==> apply-android done"
