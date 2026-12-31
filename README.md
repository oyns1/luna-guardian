# 루나 가디언 (Luna Guardian) — Android · 자동 업데이트 에디션

`루나 가디언` 미니앱을 **Capacitor 7** 로 감싼 Android 앱 프로젝트입니다.
**v1.2.0**부터는 앱이 **GitHub Pages**(`https://oyns1.github.io/luna-guardian/`)에 배포된 최신 게임을
그대로 불러오는 **자동 업데이트 구조**(`capacitor.config.json` 의 `server.url`)로 동작합니다.
게임을 수정해 `www/`(과 Pages 배포용 `docs/`)를 푸시하면 앱 내용이 즉시 최신으로 바뀝니다.

## GitHub Pages (자동 업데이트 서버)

- 배포 원본: **`docs/`** ( = `www/` 미러, `.nojekyll` 포함)
- 저장소 설정: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/docs`**
- 주소: `https://oyns1.github.io/luna-guardian/`
- 게임 수정 시: `www/` 수정 후 `rm -rf docs && cp -R www docs` → 커밋·푸시

## APK 빌드 · 배포

- 공개 다운로드(영구): https://github.com/oyns1/luna-guardian/releases/latest
  (`v1.2.0` 릴리스 자산: `luna-guardian-v1.2.0-auto.apk`)
- **릴리스 서명 키는 저장소에 없습니다**(`.gitignore` 로 `*.jks`/`*.keystore`/`android-keystore/` 차단).
  키스토어는 저장소 밖에서 `LUNA_KEYSTORE_PATH` / `LUNA_KEYSTORE_PASSWORD` 환경변수로만 전달합니다.
  같은 키로 서명해야 새 버전이 기존 설치 위에 덮어쓰기(업데이트)됩니다.
- CI 워크플로 템플릿은 **`ci/`** 폴더에 있습니다 (`ci/deploy-pages.yml`, `ci/build-apk.yml`).
  현재 GitHub 연결 토큰에 `workflows` 권한이 없어 `.github/workflows/` 로 올리지 못했으며,
  권한이 생기면 `cp -R ci .github/workflows` 로 활성화하면 됩니다.
  (`build-apk.yml` 은 `LUNA_KEYSTORE_BASE64` / `LUNA_KEYSTORE_PASSWORD` GitHub Secret 이 있으면 서명·Release 게시까지 자동, 없으면 unsigned 아티팩트만 생성)

## 구성

| 경로 | 설명 |
| --- | --- |
| `www/` | 게임 본체 (HTML/CSS/JS/이미지/폰트) — Capacitor `webDir` |
| `docs/` | GitHub Pages 배포용 `www/` 미러 |
| `ci/` | GitHub Actions 워크플로 템플릿 (Pages 배포 / APK 빌드) |
| `assets-src/` | 앱 아이콘 원본(`avatar-1024.png`, 여우귀 루나 얼굴)과 타이틀 폰트 |
| `tools/gen-assets.py` | 아이콘(1024 마스터·밀도별 mipmap·적응형 전경)과 스플래시 생성 스크립트 |
| `android-overlay/` | `cap add android` 뒤 덮어쓰는 네이티브 리소스 (앱 이름·테마·아이콘·스플래시) |
| `scripts/apply-android.sh` | 오버레이 복사 + 세로 고정 + 버전(1.2.0 / 120) 패치 |
| `scripts/build-release.sh` | `assembleRelease` → `zipalign -p 4` → `apksigner`(v1/v2/v3) → 검증 |
| `capacitor.config.json` | `appId` `com.lunaguardian.game`, `appName` `루나 가디언`, `server.url` = Pages 주소 |

## 빌드 (로컬)

```bash
npm install
npx cap add android
bash scripts/apply-android.sh
npx cap sync android
LUNA_KEYSTORE_PATH=/path/to/luna-release.jks LUNA_KEYSTORE_PASSWORD=... bash scripts/build-release.sh
# 결과: luna-guardian-v1.2.0-auto.apk (release, debuggable=false, zipalign -p 4 + v1/v2/v3 서명)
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
