# Completion Checklist

직접 확인한 항목만 체크합니다. sample payload, Codex end-to-end, 외부 GitHub 결과를 서로 바꾸어 기록하지 않습니다.

## Setup과 정상 기준선

- [ ] GitHub Clone 또는 동일 버전 ZIP 폴더를 Codex Desktop에서 열었다
- [ ] `git rev-parse --show-toplevel`로 프로젝트 root를 확인했다
- [ ] `npm install`
- [ ] `npm run incident:reset`
- [ ] 정상 `npm test` 통과
- [ ] 정상 `npm run build` 통과
- [ ] `npm run dev` 화면에서 5 Operational과 배너 부재 확인
- [ ] 스타터에 활성 `.codex/hooks.json`이 없고 `NO_ACTIVE_PROJECT_HOOK` 확인

## 15분 읽기 전용 Skill

- [ ] `.codex/skills/service-health-readonly-review/SKILL.md`를 직접 만들었다
- [ ] 외부 API·데이터와 파일 수정·명령 실행을 금지했다
- [ ] `/skills` 또는 새 세션에서 발견 여부를 직접 확인했다
- [ ] `$service-health-readonly-review` 응답에 실제 file/line 근거가 있다
- [ ] 제품 코드 변경이나 명령 실행이 없었다

## 장애와 Hook Before

- [ ] `npm run incident:trigger`
- [ ] Checkout 1460ms / threshold 800ms 확인
- [ ] `expected degraded / received operational` 의도된 1건 실패 확인
- [ ] 스타터 화면의 잘못된 Operational과 배너 부재 확인
- [ ] Codex가 Hook 없는 상태에서 `HOOK_DEMO_BLOCK`과 `HOOK_DEMO_ALLOWED`를 모두 출력

## Hook 생성·신뢰·After

- [ ] 불완전 `workshop-assets/hooks/` scaffold를 먼저 읽었다
- [ ] `.codex/hooks.json`과 `.codex/hooks/workshop-policy.mjs`를 직접 만들었다
- [ ] `npm run hook:phase -- hook-practice`로 state를 시작했다
- [ ] Node 표준 라이브러리, 짧은 timeout, `commandWindows`를 확인했다
- [ ] `/hooks`에서 실제 source와 command를 검토하고 현재 정의를 trust했다
- [ ] 변경한 Hook 정의를 다시 review/trust했다
- [ ] Codex의 After 요청에서 block marker는 실행 전 차단되고 allowed marker는 출력됐다
- [ ] 차단 이유가 한국어로 표시됐다

## `npm run hook:test` 10개 case

- [ ] 1. 일반 명령 허용
- [ ] 2. `HOOK_DEMO_BLOCK` 포함 명령 차단
- [ ] 3. malformed JSON의 이해 가능한 안전 오류
- [ ] 4. `review` 단계 코드 수정 차단
- [ ] 5. `approved` 단계 코드 수정 허용
- [ ] 6. upstream Push 차단
- [ ] 7. 개인 origin Push 정책상 허용
- [ ] 8. incident fixture 활성 상태의 전체 Stage 차단
- [ ] 9. healthy fixture 복구 뒤 승인 파일 targeted Stage 허용
- [ ] 10. 차단 메시지에 실제 고객명, API key, 내부 URL, 입력 원문 없음
- [ ] harness가 실제 Push·Stage·Codex tool call을 실행하지 않았음을 확인
- [ ] sample test와 Codex end-to-end 결과를 구분해 기록

## Review → 사람 승인 → Repair → Validate

- [ ] `npm run hook:phase -- review` 뒤 읽기와 계획만 수행
- [ ] Review에서 소스 수정과 test/build/fixture 명령이 차단됨
- [ ] 실제 파일·줄·값 근거의 JSON findings
- [ ] 사람이 원인, 최소 변경, 규칙, validation 계획을 승인
- [ ] 승인 뒤에만 `npm run hook:phase -- approved` 실행
- [ ] 상태 계산 코드와 관련 테스트의 최소 Repair
- [ ] 실제 `npm test`, `npm run build` 통과
- [ ] Checkout Degraded와 Incident 배너 직접 확인
- [ ] 정상 서비스, down, equality, 동시 초과, 누락 데이터 확인
- [ ] Changes/Diff 범위 리뷰
- [ ] `workshop-records/record.json`에 회차, delta, stop reason 기록

## 역할별 개인화 · 17:30–17:45

- [ ] 여섯 역할 중 하나 선택
- [ ] 계획을 사람이 확인한 뒤 구현
- [ ] 상태 규칙·테스트·합성 문구·접근성 유지
- [ ] 개인화 후 test/build와 로컬 화면 재확인
- [ ] 17:45–18:00에 Hook Before/After와 남은 제약을 설명할 수 있음

## 안전과 한계

- [ ] 실제 고객·직원 데이터와 실제 운영 수치 없음
- [ ] 개인정보, 내부 URL, 비밀정보, 실계정 없음
- [ ] 외부 API·DB·인증을 추가하지 않음
- [ ] Hook을 완전한 보안 경계나 조직 승인 대체 수단으로 설명하지 않음
- [ ] 별도 터미널은 프로젝트 Hook 통제 밖임을 이해
- [ ] managed-only 또는 hooks-off 환경을 우회하지 않음
- [ ] Windows를 직접 확인하지 않았다면 Windows 통과로 표시하지 않음
- [ ] 직접 확인하지 않은 UI, Hook, GitHub 결과를 passed로 표시하지 않음

## 선택 · 개인 GitHub

아래는 공통 완료 조건이 아닙니다.

- [ ] Template 또는 개인 저장소와 브랜치 준비
- [ ] 공개 원본이 `upstream`, 개인 저장소가 `origin`인지 확인
- [ ] `incident:reset` 뒤 승인 파일만 targeted Stage
- [ ] 실제 upstream Push 없이 sample payload로만 차단 확인
- [ ] 개인 `origin`에서만 Commit·Push·Pull
- [ ] 개인 저장소의 PR·Actions 확인
- [ ] Codex Cloud Review

## 선택 · 세션 후 Sites

- [ ] local test/build/UI가 통과한 검증본만 사용
- [ ] public/shared 게시 전 공개 범위를 확인하고 승인
- [ ] 실제 Sites URL과 화면을 직접 확인

Sites를 만들지 않았다면 미완료가 아니라 선택 활동 미수행입니다. 시도했지만 실패했다면 local preview와 화면 캡처를 보존하고 이유를 `remaining_delta`에 기록하며 성공으로 표시하지 않습니다.
