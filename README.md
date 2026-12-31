# 루나 가디언 (Luna Guardian) — Android · 자동 업데이트 에디션

`루나 가디언` 미니앱을 **Capacitor 7** 로 감싼 Android 앱 프로젝트입니다.
**v1.2.0**부터는 앱이 **GitHub Pages**(`https://oyns1.github.io/luna-guardian/`)에 배포된 최신 게임을
그대로 불러오는 **자동 업데이트 구조**(`capacitor.config.json` 의 `server.url`)로 동작합니다.
게임을 수정해 `www/`(과 Pages 배포용 `docs/`)를 푸시하면 앱 내용이 즉시 최신으로 바뀝니다.

## v1.3.0 — 실전 회원가입 · 로그인 · 클라우드 자동 저장 (Supabase)

- 타이틀 화면이 **`[로그인] | [회원가입]` 2탭 인증 카드**로 바뀌었습니다. (하단 `게스트로 먼저 체험 →` 유지)
- 게임 **아이디**(영문·숫자 4~16자)는 내부적으로 `<id>@lunaguardian.app` 이메일로 매핑되어
  Supabase Auth(GoTrue REST)로 가입/로그인합니다. `sb_publishable_...` 키만 사용하며 **외부 CDN·SDK 없음**(`js/auth.js`, fetch 전용).
- **자동 로그인**(기본 ON) — 세션은 `localStorage`에 보관되고 만료 전 `refresh_token`으로 자동 갱신됩니다.
  20초마다 + 보스 처치 · 챕터 클리어 · 소환 · 합성 · 환생 · 화면 숨김 시 `player_saves`(jsonb)에 자동 저장,
  `player_profiles`(nickname·level·chapter·stage·power)도 함께 갱신되어 향후 글로벌 랭킹에 사용됩니다.
- 로그인 시 클라우드 저장과 기기 저장을 비교해 **진행이 유실되지 않도록** 병합합니다
  (새 계정 + 기존 게스트 진행은 자동 이전, 게스트가 더 높으면 선택 모달).
- 설정 모달: 현재 계정(`아이디 / 닉네임`), 클라우드 저장 상태(`방금 저장됨`·`저장 중…`·`오프라인`), `지금 클라우드 저장`, `로그아웃`.
- DB 스키마 참고: **`supabase/schema.sql`** (`player_profiles`, `player_saves`, RLS, `player_rankings` 뷰).
  실제 프로젝트에는 이미 테이블이 생성되어 있으며, SQL이 아직 없으면 앱은 로컬 저장으로 안전하게 폴백합니다.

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
