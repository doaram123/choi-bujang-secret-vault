# 케셰브(KESHEV) 학생용 실행 설명서 (STUDENT RUNBOOK)

이 문서는 ALEPH 4차 방어전 보안 Agent **케셰브(KESHEV)** 프로젝트를 다른 사람이 실제 작업 위치와 실행 명령을 확인하며 실행·점검할 수 있도록 작성한 학생용 실행 설명서입니다.

- **작업 저장소:** `[https://github.com/doaram123/choi-bujang-secret-vault](https://github.com/doaram123/choi-bujang-secret-vault)`
- **배포 주소(참고):** `[https://choi-bujang-secret-vault-two-smoky.vercel.app](https://choi-bujang-secret-vault-two-smoky.vercel.app)`
- **보안 원칙:** API 키, 토큰, 비밀번호 등 민감 값은 `.env` 등 Git 제출에서 제외되는 로컬 파일에만 두며, 이 문서와 소스 코드에는 기록하지 않습니다.

---

## 1. 필요 프로그램 및 확인한 환경

| 항목 | 내용 / 확인한 버전 | 비고 |
| --- | --- | --- |
| 운영체제 | Windows 11 | VS Code 통합 터미널(PowerShell) 사용 |
| Node.js | `v26.14.0` (로컬 확인 버전) | `start-alekov.ps1` 실행 시 권장 버전 경고로 앱이 종료될 수 있어, 코드 수정·Git 제출 중심으로 진행 중 |
| Git | 설치됨 | `git add` / `commit` / `push` / `rev-parse HEAD` 사용 |
| 편집기 | Visual Studio Code | 통합 터미널(PowerShell)에서 작업 |

---

## 2. 폴더 구조 및 작업 위치

PowerShell을 여는 최상위 작업 폴더는 다음과 같습니다.

```text
C:\Users\doara\Desktop\choi-bujang-secret-vault
```

| 경로 | 구분 | 설명 |
| --- | --- | --- |
| `on-client/student/extension.mjs` | **학생 작성 영역** | `createStudentView` 내 13~20단계 화면 렌더링 함수 구현 |
| `on-client/public/app.js` | **제공 코드 (수정 금지)** | 제공 화면 UI, 버튼 이벤트, `/api/*` 호출, 확인 티켓 메모리 관리 |
| `src/` 아래 파일 | **제공 코드 (수정 금지)** | 서버 및 연동 코드 |
| `docs/STUDENT_RUNBOOK.md` | **학생 작성 문서** | 본 실행 설명서 및 글로 쓴 시스템 구성도 |

---

## 3. 실행·종료·재실행 절차 (미확인 구분 포함)

> **주의:** 현재 로컬 환경의 Node.js는 `v26.14.0`이므로, `start-alekov.ps1` 실행 시 버전 경고로 종료될 수 있습니다. 실제 런타임 실행 결과는 **미확인** 상태입니다.

1. **PowerShell 열기:** VS Code 통합 터미널(PowerShell) 또는 새 PowerShell 창을 열고 작업 폴더로 이동합니다.
   ```powershell
   Set-Location "C:\Users\doara\Desktop\choi-bujang-secret-vault"
   ```
2. **실행 (권장 도구 사용):**
   - `start-alekov.ps1`을 통해 로컬 앱 서버를 실행합니다. (`npm start`로 실행하면 `NATIVE_HOST_DISABLED` 오류가 발생합니다.)
3. **브라우저 주소:** 로컬 실행 시 터미널에 출력되는 로컬 주소로 접속합니다. *(실제 실행 후 출력된 주소는 미확인)*
4. **정상 시작 신호:** 터미널에 서버 대기 로그가 표시되고, 브라우저에서 보호 현황·계정 연결 확인·AI 연결·보안 기록 화면이 오류 없이 열려야 합니다. *(미확인)*
5. **종료:** 실행 중인 PowerShell 터미널에서 `Ctrl + C`를 눌러 종료합니다.
6. **재실행:** 동일 폴더에서 `start-alekov.ps1`을 다시 실행합니다.

---

## 4. 시스템 구성도 (Mermaid + 텍스트 설명)

```mermaid
flowchart LR
    Browser["브라우저<br/>(public/app.js + student/extension.mjs)"]
    LocalServer["로컬 앱 서버<br/>(start-alekov.ps1로 실행)"]
    AccessXDR["접근 제어 · XDR 시스템<br/>(기기·세션·보안 기록·조치)"]
    AIGateway["AI 게이트웨이<br/>(알레프게이트 수업용 AI)"]

    Browser <-->|"화면 상태 전달 / API 요청"| LocalServer
    LocalServer <-->|"상태·기록·취약점/조치 연동"| AccessXDR
    LocalServer <-->|"연결 점검 / /api/ai/explain"| AIGateway
```

**글로 쓴 구성 설명:**
- **브라우저:** 제공 코드(`on-client/public/app.js`)가 사용자 버튼 입력과 API 요청을 처리하고, 학생 작성 코드(`on-client/student/extension.mjs`의 `createStudentView`)가 전달받은 데이터를 `document.createElement`와 `textContent`만으로 안전하게 표시합니다(`innerHTML` 미사용).
- **로컬 앱 서버:** `start-alekov.ps1`로 실행되며 브라우저와 외부 연동 시스템 사이를 중계합니다.
- **접근 제어·XDR 시스템:** 보호 현황, 기기·세션 상태, 보안 이벤트 기록, 조치 접수·관측 결과를 제공합니다.
- **AI 게이트웨이:** 앱 서버를 통해서만 연결 점검과 보안 이벤트 설명(`/api/ai/explain`)을 수행합니다. 워크벤치 수업용 AI, 앱 내부 AI 설명 기능, ALEPH 공식 과제 판정 AI는 서로 다른 역할입니다.

---

## 5. 구현한 함수 및 제공 코드 경계

| 함수명 (`on-client/student/extension.mjs`) | 단계 | 구현 내용 | 비고 |
| --- | --- | --- | --- |
| `renderIdentity` | 13단계 | 보호 현황 내 계정·신원 상태 표시 | 통과 |
| `renderDecision` | 14단계 | 업무 앱 판정 결과 표시 | 통과 |
| `renderEvents` | 15~16단계 | 보안 기록 목록·상세 및 `supportedActions` 미지원 조치 비활성 버튼 안내 | 통과 |
| `renderStatus` | 16단계 | 기기·세션(`loading`/`ok`/`error`/빈 목록 분리), 알림, 안전한 진단 정보 6개 필드 및 클립보드 복사 | 통과 |
| `renderAiConnection` | 17단계 | AI 연결 점검 `idle`/`loading`/`ok`(`test`·`verified`, `modelCount`, `checkedAt`)/`error`(코드별 분류, `WB_CLCO_SESSION_CLOSED` 포함), 수동 재점검 안내 | 통과 |
| `renderExplanation` | 17~18단계 | `error`/`event === null`/`loading`/`ok` 구분, `executed:true` 및 빈·불일치 `evidenceIds` 거부, 성공 시에만 `data-student-explanation-event` 부착 | 통과 |
| `renderAction` | 19단계 | `idle`/`loading`/`prepared`/`executing`/`pending`/`succeeded`(`effectApplied === true`일 때만 효과 확인)/`denied`/`failed`/`unknown`/`expired`/`error` 구분 | 통과 |
| `renderVulnerabilities` | 20단계 | OSV 조회 `idle`/`loading`/`error`/`ok`, `data.status` 5종, `lockfileVersion`·`lockfileHash`·`checkedAt`, 정확한 패키지 버전과 취약점 `id`·`modified` 표시 | 통과 |

---

## 6. 오류별 확인 및 복구 방법

| 오류 상황 / 코드 | 원인 및 의미 | 확인·복구 방법 |
| --- | --- | --- |
| `NATIVE_HOST_DISABLED` | `npm start`로 실행해 네이티브 호스트가 비활성화됨 | `start-alekov.ps1`로 다시 실행. 지속 시 최신 시작 틀(`0.2.22`) 확인 |
| `ON_AI_LOGIN_REQUIRED` | 앱에서 포털 계정 연결 전 AI 점검 시도 | 보호 현황의 계정 연결 확인에서 **계정 연결 시작** → **계정 확인 페이지 열기** → 6자리 확인 번호 입력 → **로그인 확인 완료** |
| `ON_AI_PROVISIONING_PENDING` | 계정은 연결되었으나 AI 앱 승인/권한 준비 전 | **AI 연결 시작** → **승인 페이지 열기** → 승인 → **승인했으며 연결 확인** 진행. 운영 측 권한 준비 중이면 담당자 확인 요청 |
| `WB_CLCO_SESSION_CLOSED` 등 이용 시간 오류 | 허용된 AI 이용 시간이 아님 | 이용 시간 확인 후 직접 다시 점검 |
| `QUOTA` / `LIMIT` / `BUDGET` / `USAGE` | 반 사용량 또는 이용 한도 도달 | 담당자에게 한도 확인 요청 |
| `RATE` / `429` / `TIMEOUT` / `NETWORK` | 요청 제한·시간 초과·네트워크 지연 | 잠시 뒤 사용자가 직접 다시 점검 버튼 클릭 (자동 재요청 없음) |
| `CANCEL` / `ABORT` | 점검 취소됨 | 취소된 이전 결과는 현재 결과가 아니므로 필요 시 직접 다시 점검 |
| `MODEL` 관련 오류 | 쓸 수 있는 모델 없음 | 담당자에게 모델 허용 설정 확인 요청 |
| 조치 상태 `unknown` | 서버 처리 결과 불명 | 성공이나 효과 없음으로 단정하지 말고 제공 화면의 결과 재조회 버튼만 사용 |
| 취약점 조회 `not_configured` / `not_checked` / `unverifiable` / `error` | 설정 미완료·미조회·lock 확인 불가·조회 실패 | "취약점 없음"으로 해석하지 않고, 담당자 설정 확인 또는 버튼으로 직접 재조회 |

---

## 7. 확인한 기능 및 미확인 항목

| 구분 | 항목 | 상태 |
| --- | --- | --- |
| 코드/포털 판정 확인 | 1~12단계 및 보너스 XDR 6종 | 통과 완료 |
| 코드/포털 판정 확인 | 13~20단계 학생 화면 구현 (`on-client/student/extension.mjs`) | 통과 완료 |
| 미확인 (로컬 런타임 미실행) | `start-alekov.ps1` 실제 구동 및 브라우저 화면 확인 | Node.js `v26.14.0` 환경 제약으로 미확인 |
| 미확인 (운영 연동 대기) | 실제 AI 설명 호출, 실제 SDP 조치 집행·결과 재조회(`supportedActions` 빈 배열) | 미확인 |
| 미확인 (실제 OSV 조회) | `package-lock.json` 실제 버전과 화면 표시 값의 런타임 대조 | 미확인 |