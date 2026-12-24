# 케셰브(KESHEV) 최종 인수인계 및 재현 기록 (HANDOVER & RELEASE)

이 문서는 ALEPH 4차 방어전 보안 Agent **케셰브(KESHEV)**의 22단계(재현 가능한 최종 인수인계) 제출을 위해 작성한 학생 실행 결과·버전 기록 문서입니다.

- **버전 상태:** 검증 중인 버전 (`0.x` 학습 제출본 — 실제 운영 인증이나 `v1.0` 자동 인증이 아님)
- **저장소 URL:** `https://github.com/doaram123/choi-bujang-secret-vault`
- **브랜치:** `main`
- **배포 주소(참고):** `https://choi-bujang-secret-vault-two-smoky.vercel.app`
- **최종 제출 커밋 해시(40자리):** 포털 제출 시 `git rev-parse HEAD`로 출력된 40자리 커밋 해시 기준 *(문서 작성 시점에 자체 커밋 해시를 지어내지 않음)*

---

## 1. 이동 가능한 구성 및 새 폴더 재현 절차

다른 환경으로 옮길 때 기존 폴더의 인증 파일이나 로컬 절대경로(`C:\Users\...`), 비밀값(`.env`, API 키, 토큰, 비밀번호)에 의존하지 않고 아래 절차로 동일 커밋을 재현할 수 있습니다.

1. **원본 폴더 보존:** 기존 작업 폴더(`choi-bujang-secret-vault`)와 Git 기록을 그대로 유지합니다.
2. **새 빈 폴더에 동일 커밋 복제:**
   ```powershell
   git clone [https://github.com/doaram123/choi-bujang-secret-vault.git](https://github.com/doaram123/choi-bujang-secret-vault.git) keshev-repro
   Set-Location keshev-repro
   git checkout <제출할-40자리-커밋-해시>
   ```
3. **런타임 확인:**
   ```powershell
   node -v
   git status
   ```
4. **실행·종료·재실행 절차:** `docs/STUDENT_RUNBOOK.md`의 3장 절차를 따릅니다.
   - 권장 실행 도구는 `start-alekov.ps1`입니다(`npm start` 실행 시 `NATIVE_HOST_DISABLED` 발생).
   - 기존 작업 폴더의 `.env`·인증 파일·토큰을 무작정 복사하지 않습니다.
   - 종료는 PowerShell에서 `Ctrl + C`, 재실행은 동일 폴더에서 `start-alekov.ps1`을 다시 실행합니다.
5. **현재 환경 재현 관찰 결과 (학생 진술):**
   - 로컬 Node.js 버전은 `v26.14.0`이며, `start-alekov.ps1` 실행 시 버전 경고로 앱이 종료될 수 있는 제약이 있어 **실제 브라우저 런타임 구동·종료·재실행 검증은 미확인** 상태로 남깁니다.
   - 본 제출은 원문 검토 기준의 수료 확인이며, 서버가 새 환경에서 코드를 실행했음을 뜻하지 않습니다.

---

## 2. 13~21단계 누적 일관성 및 결과 정리

> **구분 기준:**
> - **원문 확인(포털 통과):** 제출한 커밋의 코드를 포털 AI가 읽고 필수 항목 통과 판정한 결과
> - **실제 실행 검증:** Node.js 권장 환경에서 `start-alekov.ps1`로 구동해 브라우저·외부 연동 시스템으로 확인한 결과 (현재 환경 제약 및 운영 연동 대기로 미확인)
> - **시연 / 모의 데이터:** 실제 연동 시스템이 아닌 시험 입력 기준 확인

| 단계 | 대상 파일 / 함수 | 핵심 기능 | 원문 확인 결과 | 실제 실행 검증 / 미확인 원인 |
| --- | --- | --- | --- | --- |
| 13단계 | `on-client/student/extension.mjs` → `renderIdentity` | 보호 현황 계정·신원 상태 표시 | 통과 (포털 판정) | 미확인 (Node.js `v26.14.0` 런타임 제약) |
| 14단계 | `on-client/student/extension.mjs` → `renderDecision` | 업무 앱 판정 결과 표시 | 통과 (포털 판정) | 미확인 (Node.js `v26.14.0` 런타임 제약) |
| 15단계 | `on-client/student/extension.mjs` → `renderEvents` | 보안 기록 목록 및 상세 영역 표시 | 통과 (포털 판정) | 미확인 (Node.js `v26.14.0` 런타임 제약) |
| 16단계 | `on-client/student/extension.mjs` → `renderStatus`, `renderEvents` 상세 | 기기·세션·알림·진단 6개 필드 복사, 미지원 조치 비활성 버튼 | 통과 (포털 판정) | 미확인 (실제 클립보드·브라우저 화면 미실행) |
| 17단계 | `on-client/student/extension.mjs` → `renderAiConnection`, `renderExplanation` 기초 | AI 연결 점검 `idle`/`loading`/`ok`/`error`(`WB_CLCO_SESSION_CLOSED` 포함), 수동 재점검 안내 | 통과 (포털 판정) | 미확인 (운영 측 계정·AI 권한 및 런타임 미실행) |
| 18단계 | `on-client/student/extension.mjs` → `renderExplanation` | 근거·규칙·`unknown` 상태·제안 표시, `executed:true` 및 빈·불일치 `evidenceIds` 거부 | 통과 (포털 판정) | 미확인 (실제 유료 AI 설명 요청 미실행) |
| 19단계 | `on-client/student/extension.mjs` → `renderAction` | 조치 상태 11종 구분, `effectApplied === true`일 때만 효과 확인 | 통과 (포털 판정) | 미확인 (`supportedActions` 빈 배열, 실제 SDP 집행 미준비) |
| 20단계 | `on-client/student/extension.mjs` → `renderVulnerabilities` | OSV 조회 상태 5종, `lockfileVersion`·`lockfileHash`·`checkedAt`, 정확한 패키지 버전·취약점 표시 | 통과 (포털 판정) | 미확인 (실제 `package-lock.json` 런타임 대조 미실행) |
| 21단계 | `docs/STUDENT_RUNBOOK.md` | 학생용 실행 설명서, Mermaid·텍스트 구성도, 오류 복구 및 미확인 구분 | 통과 (포털 판정) | 문서 원문 기준 확인 완료 |

- 모든 학생 DOM 렌더링은 `innerHTML` 없이 `document.createElement`와 `textContent`만 사용합니다.
- 제공 코드(`on-client/public/app.js`, `src/` 아래 파일)는 수정하지 않았습니다.
- 서로 다른 커밋의 통과 결과를 합쳐 최종 버전 전체의 실제 운영 성공으로 표시하지 않습니다.

---

## 3. 데이터 보존·백업·복원 계획 및 제한

| 항목 | 보존 / 백업 / 복원 방법 | 제한 사항 |
| --- | --- | --- |
| 소스 코드 및 문서 | Git 커밋·GitHub 원격 저장소(`origin/main`)에 푸시해 이력 보존 | 미커밋 작업물은 원격 백업에 포함되지 않음 |
| 로컬 환경 설정·비밀값 | `.env` 등 로컬 전용 파일에 보관하며 Git 커밋에서 제외 | 저장소 복제 시 자동 복원되지 않으며 담당자 안내에 따라 새 환경에서 수동 설정 필요 |
| 서버 SQLite DB (조치 `intent`·상태·감사 기록) | 서버 설정이 전달되면 기존 SQLite DB에 조치 `intent`, 진행 상태, 감사 기록이 저장됨. **백업:** 앱 서버를 종료(`Ctrl + C`)한 뒤 SQLite DB 파일과 WAL/SHM 보조 파일(`-wal`, `-shm`)을 프로젝트 밖의 안전한 백업 폴더로 함께 복사. **복원:** 서버 종료 상태에서 백업한 DB 파일 세트를 원래 설정 경로에 되돌리고 재시작 | **외부 시스템 기록과의 차이:** 로컬 SQLite DB의 기록은 요청 `intent`·감사 기록이며, 실제 외부 연동 시스템(SDP 등)의 집행 상태나 효과를 자동으로 대변하지 않음. **설정 없음 제한:** DB 설정이 전달되지 않으면 영구 저장 경로가 동작하지 않고 조회·표시만 가능 |
| 보안 이벤트·외부 시스템 기록 | 연동 시스템 및 로컬 앱 서버의 응답 데이터로 조회(학생 화면 코드는 읽기·표시 전용) | 학생 화면(`on-client/student/extension.mjs`) 자체에는 영구 저장소가 없으며, `unknown` 상태는 결과 재조회로만 확인 |
| 코드 백업 복원 | `git clone` 후 특정 40자리 커밋 해시로 `git checkout` | 실제 외부 시스템 상태나 이미 전달된 서버 측 조치는 Git 복원으로 되돌려지지 않음 |

---

## 4. 지원 범위 및 미해결 사항

- **지원 범위:** ALEPH 4차 방어전 케셰브 학생 화면 확장(`on-client/student/extension.mjs`) 및 실행·인수인계 문서(`docs/STUDENT_RUNBOOK.md`, `docs/HANDOVER_RELEASE.md`).
- **미해결·미완료 사항:**
  1. 로컬 Node.js `v26.14.0` 환경에서 권장 실행 도구(`start-alekov.ps1`) 구동 및 브라우저 화면 확인 미완료.
  2. 실제 연동 시스템의 보안 조치 집행기(19단계 실집행) 미연결 상태로 `supportedActions`는 빈 배열이 정상.
  3. 운영 측 AI 권한·실제 사건 설명 호출 및 실제 OSV 조회 결과는 런타임 미확인 상태.
- **최종 고지:** 22단계 통과는 제출된 커밋 원문 검토 기준의 수료이며, 실제 운영 인증이나 `v1.0` 자동 인증이 아닙니다.