# 루나 가디언 (Luna Guardian) — Android · 자동 업데이트 에디션

`루나 가디언` 미니앱을 **Capacitor 7** 로 감싼 Android 앱 프로젝트입니다.
**v1.2.0**부터는 앱이 **GitHub Pages**(`https://oyns1.github.io/luna-guardian/`)에 배포된 최신 게임을
그대로 불러오는 **자동 업데이트 구조**(`capacitor.config.json` 의 `server.url`)로 동작합니다.
게임을 수정해 `www/` 에 푸시하면 Pages 배포만으로 앱 내용이 즉시 최신으로 바뀝니다.

## 자동화 (GitHub Actions)

| 워크플로 | 트리거 | 하는 일 |
| --- | --- | --- |
| `.github/workflows/deploy-pages.yml` | `main` push 중 `www/**` 변경 | `www/` 를 GitHub Pages 로 배포 |
| `.github/workflows/build-apk.yml` | `main` push / 수동 실행 | Capacitor Android 생성 → 커스터마이즈 → 릴리스 APK 빌드·`zipalign -p 4`·**v1/v2/v3 서명** → 아티팩트 `luna-guardian-v1.2.0-auto-apk` 업로드 + **GitHub Release `v1.2.0`** 에 첨부(영구 다운로드 링크) |

- 릴리스 서명 키는 저장소에 **없습니다**. GitHub Actions Secrets 의
  `LUNA_KEYSTORE_BASE64`(PKCS12 키스토어 base64) / `LUNA_KEYSTORE_PASSWORD` 로만 복원해 서명합니다.
  Secret 이 비어 있으면 워크플로는 경고와 함께 임시 키로 서명합니다(업데이트 덮어쓰기 불가).
- APK 다운로드(영구): `https://github.com/oyns1/luna-guardian/releases/latest`

## 구성

| 경로 | 설명 |
| --- | --- |
| `www/` | 게임 본체 (HTML/CSS/JS/이미지/폰트) — Capacitor `webDir` 이자 Pages 배포 원본 |
| `assets-src/` | 앱 아이콘 원본(`avatar-1024.png`, 여우귀 루나 얼굴)과 타이틀 폰트 |
| `tools/gen-assets.py` | 아이콘(1024 마스터·밀도별 mipmap·적응형 전경)과 스플래시 생성 스크립트 |
| `android-overlay/` | `cap add android` 뒤 덮어쓰는 네이티브 리소스 (앱 이름·테마·아이콘·스플래시) |
| `scripts/apply-android.sh` | 오버레이 복사 + 세로 고정 + 버전(1.2.0 / 120) 패치 |
| `scripts/build-release.sh` | `assembleRelease` → `zipalign` → `apksigner`(v1/v2/v3) → 검증 |
| `capacitor.config.json` | `appId` `com.lunaguardian.game`, `appName` `루나 가디언`, `server.url` = Pages 주소 |

## 빌드 (로컬)

```bash
npm install
npx cap add android
bash scripts/apply-android.sh
npx cap sync android
LUNA_KEYSTORE_PATH=/path/to/luna-release.jks LUNA_KEYSTORE_PASSWORD=... bash scripts/build-release.sh
# 결과: luna-guardian-v1.2.0-auto.apk (release, debuggable=false, zipalign + v1/v2/v3 서명)
```

필요 환경: Node 20+, JDK 21, Android SDK Platform 35 / Build-Tools 35.0.0.

## 아이콘·스플래시 다시 만들기

```bash
python3 tools/gen-assets.py   # Pillow + numpy 필요
```

## 디자인 메모

- 앱 아이콘: 남색 미드나이트(`#0b1024`) 바탕에 별가루, 금테 두른 여우귀 루나 얼굴 프레임.
  Android 8+ 적응형 아이콘(`mipmap-anydpi-v26`)과 레거시 `ic_launcher` / `ic_launcher_round` 모두 포함.
- 스플래시: `#0b1024` 배경 + 프레임 아이콘 + 금색 타이틀 `루나 가디언`.
- 상태바·내비게이션 바: `#0b1024` (다크), 세로 방향 고정, Android 15 edge-to-edge 해제(고전 레이아웃 유지).
