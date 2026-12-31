#!/usr/bin/env bash
# 루나 가디언 v1.2.0 (자동 업데이트 에디션) — 릴리스 APK 빌드 + zipalign + 서명(v1/v2/v3) + 검증
#
# 서명 키는 저장소에 커밋하지 않는다. 아래 환경변수로 받는다:
#   LUNA_KEYSTORE_PATH      서명 키스토어 파일 경로 (Actions에서는 secret 복원한 $RUNNER_TEMP/luna-release.jks)
#   LUNA_KEYSTORE_PASSWORD  키스토어/키 비밀번호 (PKCS12: store/key 동일)
#   LUNA_KEY_ALIAS          키 별칭 (기본값: lunaguardian)
# 키 환경변수가 없으면 서명 없이 정렬된 "unsigned" APK를 만든다:
#   luna-guardian-v1.2.0-auto-unsigned.apk   (나중에 apksigner로 서명해서 배포)
# 키가 있으면 서명된 APK를 만든다:
#   luna-guardian-v1.2.0-auto.apk            (release, debuggable=false, zipalign -p 4, v1/v2/v3)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK_ROOT="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$SDK_ROOT" ]; then
  echo "ANDROID_HOME / ANDROID_SDK_ROOT 가 설정되어 있지 않습니다." >&2
  exit 1
fi

BUILD_TOOLS="$SDK_ROOT/build-tools/35.0.0"
if [ ! -x "$BUILD_TOOLS/apksigner" ]; then
  BUILD_TOOLS="$(ls -d "$SDK_ROOT"/build-tools/* 2>/dev/null | sort -V | tail -1)"
fi
if [ ! -x "$BUILD_TOOLS/apksigner" ]; then
  echo "apksigner 를 찾을 수 없습니다: $SDK_ROOT/build-tools" >&2
  exit 1
fi

SIGNED_OUT="$ROOT/luna-guardian-v1.2.0-auto.apk"
UNSIGNED_OUT="$ROOT/luna-guardian-v1.2.0-auto-unsigned.apk"
ALIGNED="$ROOT/.luna-aligned.apk"
KEY_ALIAS="${LUNA_KEY_ALIAS:-lunaguardian}"
KEYSTORE="${LUNA_KEYSTORE_PATH:-}"
KEY_PASS="${LUNA_KEYSTORE_PASSWORD:-}"
HAS_KEY=0
if [ -n "$KEYSTORE" ] && [ -f "$KEYSTORE" ] && [ -n "$KEY_PASS" ]; then
  HAS_KEY=1
fi

echo "==> gradle assembleRelease (build-tools: $BUILD_TOOLS)"
cd "$ROOT/android"
chmod +x gradlew
./gradlew assembleRelease --no-daemon --console=plain --max-workers=1 --stacktrace \
  -Dorg.gradle.jvmargs="-Xmx1024m -XX:MaxMetaspaceSize=384m -Dfile.encoding=UTF-8"
rm -f hs_err_pid*.log

SRC="$ROOT/android/app/build/outputs/apk/release/app-release-unsigned.apk"
if [ ! -f "$SRC" ]; then
  echo "릴리스 APK를 찾지 못했습니다: $SRC" >&2
  ls -la "$ROOT/android/app/build/outputs/apk/release" 2>/dev/null || true
  exit 1
fi

echo "==> zipalign -p -f 4"
"$BUILD_TOOLS/zipalign" -p -f 4 "$SRC" "$ALIGNED"

if [ "$HAS_KEY" -eq 1 ]; then
  echo "==> apksigner sign (v1 + v2 + v3)"
  rm -f "$SIGNED_OUT" "$SIGNED_OUT.idsig" "$UNSIGNED_OUT"
  "$BUILD_TOOLS/apksigner" sign \
    --ks "$KEYSTORE" --ks-type PKCS12 --ks-key-alias "$KEY_ALIAS" \
    --ks-pass "pass:$KEY_PASS" --key-pass "pass:$KEY_PASS" \
    --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
    --v4-signing-enabled false --min-sdk-version 23 \
    --out "$SIGNED_OUT" "$ALIGNED"
  rm -f "$ALIGNED"
  OUT="$SIGNED_OUT"
  echo "==> apksigner verify"
  "$BUILD_TOOLS/apksigner" verify --verbose --print-certs "$OUT" | grep -v "WARNING: META-INF"
else
  echo "::warning::릴리스 키스토어 환경변수(LUNA_KEYSTORE_PATH / LUNA_KEYSTORE_PASSWORD)가 없어 서명 없이 정렬된 unsigned APK를 생성합니다."
  rm -f "$UNSIGNED_OUT" "$SIGNED_OUT" "$SIGNED_OUT.idsig"
  mv "$ALIGNED" "$UNSIGNED_OUT"
  OUT="$UNSIGNED_OUT"
fi

echo "==> zipalign check (4-byte + 16KB page)"
"$BUILD_TOOLS/zipalign" -c -P 16 -v 4 "$OUT" | tail -1

echo "==> aapt2 badging"
"$BUILD_TOOLS/aapt2" dump badging "$OUT" | grep -E "^(package|minSdkVersion|targetSdkVersion|application: |application-debuggable|launchable-activity)" || true

ls -lh "$OUT"
sha256sum "$OUT"
echo "==> release APK ready: $OUT (signed=$HAS_KEY)"
