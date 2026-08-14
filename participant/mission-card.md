# Mission Card

## 상황

합성 Checkout API의 p95 latency는 프로모션 시작 뒤 1460ms로 임계치 800ms를 초과했습니다. 그러나 대시보드는 `Operational`로 표시합니다. 여러분의 목표는 Codex가 만든 변경을 믿을 수 있도록 Skill, Hook, 사람 승인, 실행 검증을 한 흐름으로 사용하는 것입니다.

## 120분 임무

| 시간 | 임무 | 남길 증거 |
| --- | --- | --- |
| 16:00–16:25 | 안전 경계, 프로젝트 이해, 정상 기준선 | 5 Operational, test/build, 비활성 Hook |
| 16:25–16:40 | 프로젝트 로컬 읽기 전용 Skill 작성 | `SKILL.md`, 실제 파일·줄 근거 응답 |
| 16:40–16:50 | 휴식과 환경 복구 | baseline 복귀 여부 |
| 16:50–17:03 | 장애 재현, Hook 없는 Review와 marker | 1460/800, 의도된 실패, Before 출력 |
| 17:03–17:14 | PreToolUse Hook 작성·신뢰·검증, 사람 승인 | After 차단, `hook:test` 10개 case |
| 17:14–17:30 | 최소 Repair와 Validate | test/build/UI/Diff, `remaining_delta` |
| 17:30–17:45 | 역할별 화면 개인화와 개인 Git 경계 | 계획, 재검증, 최소 Diff |
| 17:45–18:00 | Before/After 공유와 Q&A | 차단 이유와 남은 제약 설명 |

## 40분 Hook 통합 핵심 임무

1. 장애와 Hook 없는 Before 동작을 재현합니다.
2. 수정이나 test/build 없이 Review findings를 작성합니다.
3. 불완전 scaffold를 참고해 활성 Hook을 직접 만듭니다.
4. `/hooks`에서 정의를 검토·신뢰하고 Before와 같은 marker가 차단되는지 확인합니다.
5. `npm run hook:phase -- <phase>`로 `hook-practice` → `review` → 사람 승인 뒤 `approved`의 세 단계만 사용합니다.
6. 사람 승인 전에는 코드와 테스트를 바꾸지 않습니다.
7. 승인 뒤 상태 계산 함수와 관련 테스트만 최소 Repair합니다.
8. 실제 test/build/UI/Diff로 Validate하고 `workshop-records/record.json`에 delta와 stop reason을 남깁니다.

## 성공 기준

- 스타터에는 활성 `.codex/hooks.json`이 없었음
- 일반 marker는 Hook 전후 모두 허용되고 `HOOK_DEMO_BLOCK` marker만 After에서 차단됨
- `npm run hook:test`의 허용, 차단, malformed input, Review, approved, upstream/origin, fixture Stage, 메시지 안전성 10개 case 통과
- Checkout API가 텍스트·아이콘과 함께 `Degraded`
- Incident 배너 표시와 정상 서비스 회귀 없음
- explicit down, latency, error rate, equality, 동시 초과, 누락 데이터 규칙 확인
- `npm test`, `npm run build` 통과
- 원인·Hook·코드·테스트를 설명할 수 있는 최소 Diff
- 선택 역할이 30초 안에 판단할 수 있는 합성 화면과 재검증 결과

프로젝트 Hook은 교육용 guardrail이며 외부 터미널, GitHub Actions, 조직 관리형 PushPatrol을 대체하지 않습니다. 공개 원본 Push, 실제 upstream Push 실험, 실제 위험 명령은 금지합니다. 개인 GitHub와 사후 Sites 활동은 선택이며 공통 임무가 아닙니다.

다음 카드 순서로 진행하세요: [Skill](skill-practice-card.md) → [Hook](hook-practice-card.md) → [Review/Repair/Validate](prompt-cards.md) → [역할 확장](role-extension-cards.md) → [완료 확인](completion-checklist.md).
