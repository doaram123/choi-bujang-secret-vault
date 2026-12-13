# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계: 자료를 코드 밖으로 옮깁니다

### 1. 정적 파일 및 최신 저장소 검색 확인 절차
- 최신 GitHub 저장소 및 배포 정적 경로(`public/`, `data.json`)에서 기존 가상 메모 문구 및 `notes` 배열 데이터를 전체 검색(`git grep`)하여 0건임을 확인했습니다.
- 배포 주소의 `/data.json` 경로는 404를 반환하도록 제거했으며, `/aleph.json` 빌드 식별 파일은 정상 유지됩니다.

### 2. 남은 공개 API 약점 안내
- 현재 `/api/notes` 서버리스 함수는 서버 전용 환경변수(`SUPABASE_URL`, `SUPABASE_SECRET_KEY`)를 사용해 Supabase RLS가 적용된 테이블을 조회하지만, 엔드포인트 자체에 사용자 로그인·토큰 검증이 없어 주소를 아는 누구나 호출할 수 있는 약점이 남아 있습니다(3단계 이후 인증·인가 적용 예정).

### 3. 과거 공개 이력의 한계
- 1단계에서 공개 GitHub 저장소에 기록된 이전 커밋 이력과 옛 Vercel 배포 이력은 삭제되지 않고 남아 있으므로, 과거 노출 이력이 완전히 해소된 것은 아닙니다.

## 3단계 저장점
- Supabase Auth 이메일·비밀번호 로그인 및 로그아웃 적용
- `src/verify-login.mjs` 기반 서버 API(`GET/POST /api/notes`, `GET/PUT/DELETE /api/notes/:id`) 토큰 검증
- 다시 실행: `npm install` 후 `npm run build` 및 `npm run bundle`
## 4?? ???
- ???? `owner_id` ??? ??(`GET/POST /api/notes`, `GET/PUT/DELETE /api/notes/:id`) ??
- Supabase `public.notes` ??? RLS(`auth.uid() = owner_id`) ? `authenticated` ?? ?? ??
- ?? ??: `npm install` ? `npm run build` ? `npm run bundle`

## 5?? ???
- ????? ?? ??? Vercel ?? ??(`/api/auth`, `/api/notes`, `/api/notes/:id`)? ??? ? ?? ?? ? ?? ? ??
- `aleph.config.json`? `originalApiUrl` ? `allowedRoutes` ??, `public.notes` ?? ?? ??
- ?? ??: `npm install` ? `npm run build` ? `npm run bundle`

## 7단계 저장점
- src/decider.mjs에 신뢰 신호 출처 검증 및 복합 이상 접속 시 step_up_required 규칙 추가
- 확인 순서: npm install 후 npm run fixture:7 및 npm run decider:test 실행, 이어서 npm run build 및 npm run bundle 실행

## 8단계 저장점
- 메모(`note:<id>`), 반 공지(`notice:<id>`), 강사 자료(`instructor:<id>`) 구역 분리 및 `src/decider.mjs` `zone_access` 규칙 적용
- 확인 순서: `npm install` 후 `npm run fixture:7` 및 `npm run decider:test` 실행, 이어서 `npm run build` 및 `npm run bundle` 실행

## 9단계 저장점
- `src/detect.mjs`에 `at`·`method`·`identity.sub` 기반 10분 내 120건 초과 `GET` 폭주(`burst_read`) 탐지 및 `propose_revocation` 제안 구현
- 확인 순서: `npm install` 후 `npm run detect:test`, `npm run decider:test`, `npm run fixture:7` 실행, 이어서 `npm run build` 및 `npm run bundle` 실행

## 10단계 저장점

### 1) 복원 전 사본 재독 및 무결성 검증 절차
- 복원을 실행하기 전에 반드시 검증된 백업 사본(`backups/verified-policy.v1.json`, `backups/private-notes-backup.json`)을 다시 읽어 SHA-256 해시를 재계산하고 사본 내 기록된 해시(`manifestSha256`, `contentSha256`)와 대조합니다.
- 실행 전에 복원할 정책 버전(`policy-v1-step9`), 대상 메모 ID, 변경 범위(제거될 비인가 경로 또는 복구될 필드)를 먼저 출력하여 확인합니다.
- **중단 조건:** 백업 사본 파일이 없거나, JSON 형식이 손상되었거나, 재계산한 SHA-256 해시가 사본과 일치하지 않으면 복원을 즉시 중단하고 실제 운영 정책과 DB를 건드리지 않습니다.

### 2) 복원 대상 및 단건 복원 경로 (`restoreRoute`)
- **복원 서비스 및 경로:** `notes` 서비스의 `POST /api/notes/restore` (`api/notes/restore.js`, `aleph.config.json`의 `restoreRoute` 설정 유지)
- **복원 대상 시험 계정 B 가상 메모 ID:** `22222222-2222-4222-8222-222222222201` (제목: `B의 공개 시험 메모`)
- **복원 후 결과 대조:** 복원 직후 대상 한 건의 **ID**, **소유자(`owner_id`)**, **내용 SHA-256 해시(`contentSha256`)**가 백업 사본과 일치하는지 대조하며, 그 외 메모와 감사 기록(`xdr/alerts.log`)은 수정하거나 삭제하지 않고 그대로 보존합니다.

### 3) 복구 뒤 1~9단계별 정상 요청 허용 · 금지 요청 거부 재시험 순서
1. **사본 검증 및 정책 복원 시험 (실행 완료):** `node scripts/policy-recovery.mjs`를 실행해 사본 해시 검증, 변경 범위 미리보기, 안전 정책(`policy-v1-step9`) 복원을 확인합니다.
2. **1~5단계 — 인증·소유자 분리·서버 단일 창구 재시험 (실행 완료 / 일부 미실행):**
   - **금지 요청 거부 (실행 완료):** `npm run bundle` 내 `src/attack-check.mjs`로 로그인 토큰 없는 `GET /api/notes` 및 `POST /api/notes/restore` 호출 시 `401 Unauthorized` 거부를 확인합니다.
   - **정상 요청 허용 (실행 완료):** 시험 계정 A(`test_std@example.com`) 및 B(`test_b@example.com`) 로그인 후 본인 소유 메모 조회·추가·수정·삭제 허용을 확인합니다.
   - **원본 DB 직접 접근 차단 (미실행):** Supabase SQL Editor에서 회수한 `public.notes` 직접 접근 거부 재실측은 로컬 번들 단계에서 **미실행**으로 둡니다.
3. **6단계 — 등록 기기 판정 재시험 (실행 완료):** `npm run decider:test`를 실행해 등록 기기(`deviceRegistered: true`) 정상 요청은 `allow`, 미등록 기기(`deviceRegistered: false`) 가상 요청은 `deny`(`device_not_registered`)로 거부되는지 확인합니다.
4. **7단계 — 복합 이상 접속 추가 본인 확인 재시험 (실행 완료):** `npm run fixture:7` 및 `npm run decider:test`를 실행해 정상 시각·네트워크 요청은 `allow`, 비정상 시각·네트워크·다량 조회 복합 이상 요청은 `step_up`(`step_up_required`), 재인증 완료(`stepUp.verified: true`) 후 요청은 `allow`로 전환되는지 확인합니다.
   - **실제 운영 엔진 재로그인 시각 연동 (미실행):** 제공 엔진의 실시간 재로그인 시각 검증 계약이 없으므로 실제 자료 차단은 **미실행**으로 남깁니다.
5. **8단계 — 구역 분리 및 권한 이중 검증 재시험 (실행 완료 / 일부 미실행):**
   - **판정기 구역 규칙 (실행 완료):** `src/decider.mjs`의 `zone_access` 규칙으로 메모 단건(`GET/POST/PUT/DELETE /api/notes/:id`)과 반 공지 읽기(`GET /api/notices`, `GET /api/notices/:id`)만 허용하고, 메모 전체 목록(`GET /api/notes`)·반 공지 쓰기·강사 구역(`/api/instructor/:id`)·미정의 경로는 `deny`(`zone_denied`)로 거부됨을 확인합니다.
   - **서버 API 타인 메모·권한 우회 차단 (미실행):** B 계정 토큰으로 A 계정 메모 ID를 직접 호출하는 API 우회 재실측은 로컬 번들 단계에서 **미실행**으로 남깁니다.
6. **9단계 — 10분 내 대량 조회 탐지 재시험 (실행 완료 / 일부 미실행):**
   - **탐지 규칙 시험 (실행 완료):** `npm run detect:test`를 실행해 10분 내 120건 이하·분산·다중 사용자 조회는 `observe`, 동일 `identity.sub`의 10분 내 121건 이상 `GET` 폭주는 `propose_revocation`(`burst_read`)로 탐지됨을 확인합니다.
   - **운영 반 엔진 자동 회수 집행 연동 (미실행):** 실제 반 엔진 회수 API 자동 연결은 **미실행**으로 남깁니다.

## 11단계 저장점
- 설치형 웹앱 설정(`public/manifest.webmanifest`) 및 오프라인 안내 추가 (앱 설치 표시만으로 기기 신뢰 처리하지 않음)
- 서버 기반 기기 승인 흐름(`POST /api/device-approval`, `src/app-signature.mjs`) 구현: 기기 키와 토큰을 브라우저 저장소에 저장하지 않고 메모리 세션으로만 동작하며, 승인 전에는 보호 자료를 차단하고 서명·경로·본문 무결성을 검증
- `aleph.config.json`의 `step`을 `11`로 갱신하고 `npm run decider:test`, `npm run detect:test`, `npm run bundle` 검증 완료

## 12단계 저장점

### 1) 출처 구분 (제공 엔진 vs 학생 구현 몫)
- **제공 엔진 출처:** **ALEPH SDP 엔진** (`student-kit/sdp-core` 계약 `docs/DECIDER_REQUEST.md`, `docs/DETECT_EVENTS.md` 및 로컬 검증 스크립트 `scripts/decider-test.mjs`, `scripts/detect-test.mjs`, `scripts/fixture-7.mjs`, `scripts/bundle.mjs`)
- **학생 구현 몫:**
  - 판정기 규칙: `src/decider.mjs` (`device_registered`, `step_up_required`, `zone_access`)
  - 탐지 규칙: `src/detect.mjs` (`burst_read` 10분 120건 초과 조회 탐지)
  - 앱 요청 무결성 서명 및 기기 승인: `src/app-signature.mjs`, `api/device-approval.js`
  - 탈환 작전실 요약 및 접속 웹앱: `api/ops-summary.js`, `public/index.html`, `public/manifest.webmanifest`
  - 정책 백업·복원 및 통합 실측 검증: `scripts/policy-recovery.mjs`, `api/notes/restore.js`, `scripts/verify-all-steps.mjs`

### 2) 설치 · 실행 · 중지 · 복구 재현 순서
1. **설치:** 저장소를 클론한 뒤 `npm install`을 실행해 `@supabase/supabase-js`와 `jose` 의존성을 설치합니다. (비밀값은 코드나 Git에 넣지 않고 Vercel 환경 변수 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`에만 설정합니다.)
2. **실행 및 검증:**
   - `npm run build`로 정적 배포 파일을 준비합니다.
   - `npm run decider:test`, `npm run fixture:7`, `npm run detect:test`로 판정기와 탐지기를 검증합니다.
   - `node scripts/verify-all-steps.mjs`로 1~11단계 정상 허용·금지 거부 실측 결과 표(`artifacts/verification-matrix.md`)를 생성합니다. (41종 총공세 시험은 심판 서버 주관으로 로컬에서는 **미실행**으로 유지합니다.)
   - `npm run bundle`로 제출 묶음(`artifacts/submission.json`)을 생성합니다.
3. **중지:** 로컬 점검 스크립트는 단발성 실행 후 즉시 종료되며, 배포 서비스의 긴급 차단이 필요한 경우 Vercel 대시보드에서 배포를 비활성화하거나 `src/decider.mjs`의 기본 거부(`starter.deny`)로 전환합니다.
4. **복구:** `node scripts/policy-recovery.mjs`로 검증된 안전 정책 사본(`backups/verified-policy.v1.json`)의 SHA-256 해시를 검증한 뒤 복원하며, 특정 메모 1건 복구는 인증·서명된 `POST /api/notes/restore` 경로를 통해 ID·소유자·내용 해시 대조 후 수행합니다.
