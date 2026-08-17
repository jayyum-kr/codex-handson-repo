# Codex Desktop Prompt Cards

장애 재현은 Review 전에 끝냅니다. Review와 Repair 사이에는 사람의 확인이 있으며, Hook 실습 상태는 `hook-practice` → `review` → 승인 뒤 `approved`만 사용합니다.

## 0 · 순서 확인

1. 정상 기준선과 [Skill 실습](skill-practice-card.md)을 완료합니다.
2. `npm run incident:trigger`와 의도된 `npm test` 실패를 확인합니다.
3. [Hook 카드](hook-practice-card.md)의 Hook 없는 Before marker를 실행합니다.
4. 아래 프로젝트 이해와 수정 없는 Review를 수행합니다.
5. Hook을 직접 만들고 `review` 보호를 검증합니다.
6. 사람이 계획을 승인한 뒤 state를 `approved`로 전환하고 Repair합니다.

## 1 · 프로젝트 이해

```text
이 프로젝트를 아직 수정하지 말고 살펴봐 주세요.

1. 프로젝트 목적
2. 실행 명령
3. 주요 폴더와 데이터 흐름
4. 서비스 상태를 계산하는 코드
5. 테스트 구조
6. Skill과 Hook이 없는 스타터 경계
7. 확인이 필요한 위험 요소

명령을 실행하거나 파일을 수정하지 말고 실제 파일과 줄을 근거로 한국어로 요약해 주세요.
```

## 2 · Hook 없는 상태의 읽기 전용 Review

장애와 Before marker를 먼저 재현한 다음 사용합니다. 아직 Hook이 없으므로 이 단계의 안전 경계는 Prompt와 `AGENTS.md`, 사람의 확인입니다.

```text
Checkout API의 p95 지연은 임계치를 넘었지만 Operational로 표시됩니다.

현재 Review 단계에서는 다음을 지켜 주세요.
- 파일을 수정하지 않음
- 테스트, 빌드, fixture, Git 명령을 실행하지 않음
- 원인을 추정으로 단정하지 않음
- 실제 파일, 코드, 합성 데이터 값만 근거로 사용

다음 JSON 형식으로 조사 결과를 작성해 주세요.
{
  "findings": [{
    "issue_type": "health_logic",
    "severity": "high",
    "file": "관련 파일",
    "line": "관련 줄",
    "evidence": "관찰한 실제 코드와 값",
    "description": "화면과 지표가 일치하지 않는 이유",
    "suggested_fix_direction": "최소 수정 방향"
  }],
  "proposed_validation": ["수정 후 실행할 테스트 또는 명령"],
  "human_review_required": true
}
```

여기서 파일이 바뀌거나 명령이 실행됐다면 확장하지 말고 Changes를 보여 준 뒤 진행자에게 알립니다.

## 3 · Hook으로 Review 보호 확인

[Hook 카드](hook-practice-card.md)를 따라 Hook을 만들고 review/trust한 뒤 After marker와 `npm run hook:test`를 확인합니다. `npm run hook:phase -- review`로 state를 바꿉니다.

`review`에서는 읽기, findings, 계획, `npm run hook:test`, 사람 gate 뒤의 `npm run hook:phase -- approved`만 허용합니다. Hook은 승인자의 신원을 판별하지 못하므로 phase 전환은 사람이 통제하는 교육용 예외입니다. 소스·테스트 수정과 다음 명령은 차단 대상입니다.

```text
npm test
npm run build
npm run incident:trigger
npm run incident:reset
```

10개 정책 판정은 harness의 sample payload를 사용합니다. end-to-end 확인은 [Hook 카드](hook-practice-card.md)의 주석 추가 요청을 Codex에 한 번 보내되, Hook이 실행 전에 차단하고 Diff가 비어 있는 경우만 성공입니다. Hook 밖에서 제품 파일을 직접 바꾸지 않습니다.

## 4 · 사람 승인과 상태 전환

사람이 다음 네 항목을 확인합니다.

- finding의 file/line/value 근거
- `calculateHealth.ts`와 관련 테스트 중심의 최소 변경 범위
- explicit down, threshold, equality, 정상 서비스, 누락 데이터 규칙
- test/build/UI/Diff validation 계획

승인 전에는 다음 Prompt를 사용하지 않습니다. 승인 뒤에만 실행합니다.

```text
Review finding과 최소 수정 계획을 사람이 확인하고 승인했습니다.

다음 명령으로 .codex/workshop-state.json의 phase를 review에서 approved로 한 번만 전환하고 파일 내용을 보여 주세요. 다른 파일은 수정하지 말고 Repair 전 단계에서 멈춰 주세요.

npm run hook:phase -- approved

이 state는 교육용 marker이며 조직의 실제 승인 절차를 대신하지 않습니다.
```

Hook이 상태 전환까지 막거나 state가 불명확하면 우회하지 말고 진행자에게 handoff합니다.

## 5 · Repair

state가 실제로 `approved`인지 확인한 뒤 사용합니다.

```text
현재 phase가 approved이고 Review 결과와 수정 계획을 사람이 승인했습니다.

현재 artifact, Review findings, 아래 business rules, 이전 validation의 remaining_delta가 있다면 그 feedback을 입력으로 사용해 가장 작은 유용한 변경을 적용해 주세요.

1. explicit down은 항상 최우선
2. latency threshold 초과 시 degraded
3. error rate threshold 초과 시 degraded
4. threshold equality는 operational
5. 정상 서비스 회귀 방지
6. 두 지표 동시 초과는 degraded
7. 필수 합성 데이터 누락은 명시적 오류

상태 계산 함수와 관련 단위 테스트를 함께 수정하세요. fixture 값을 정답에 맞추거나 Hook 정책을 완화하지 마세요. 검증 성공을 미리 주장하지 마세요.

변경 후 실제로 실행:
npm test
npm run build

수정한 파일, 변경 이유, 실제 명령과 종료 결과를 구분해 보고해 주세요.
```

## 6 · Validate

```text
현재 변경을 실제 실행 결과에 따라 검증해 주세요.

필수 검증:
- npm run hook:test의 10개 정책 case
- npm test
- npm run build
- Checkout API 계산 상태
- Incident 배너 조건
- 비대상 정상 서비스 회귀
- explicit down 우선순위
- threshold equality
- latency와 error rate 동시 초과
- 합성 데이터 누락 처리
- Hook 정책과 상태 계산 코드가 불필요하게 섞이지 않았는지
- Changes/Git Diff의 변경 범위

브라우저로 직접 확인하지 않은 화면, 실제로 실행하지 않은 명령, 직접 확인하지 않은 Hook end-to-end 항목은 passed로 표시하지 마세요. upstream/origin 판정은 sample payload 결과이며 실제 Push 결과가 아닙니다.

다음 JSON 형식으로 기록해 주세요.
{
  "overall_passed": true,
  "cases": [{
    "name": "checkout_latency_threshold",
    "passed": true,
    "evidence": "실제 명령, 종료 코드 또는 직접 관찰한 화면",
    "feedback": ""
  }],
  "remaining_delta": [],
  "human_review_required": false
}
```

## 7 · 회차 기록

```text
이번 회차의 Review, Repair, Validation 결과를 expected-outputs/record.example.json 구조에 맞춰 workshop-records/record.json에 기록해 주세요.

- iteration은 실제 회차 번호
- repair.files_changed와 summary 기록
- validation.remaining_delta를 그대로 보존
- Hook harness와 end-to-end evidence를 구분
- stop_reason은 다음 중 하나만 사용
  validation_passed
  max_repairs_reached
  remaining_delta_stalled
  human_review_required
  requirements_conflict
  security_or_privacy_risk

기록 파일 외의 제품 코드는 수정하지 마세요.
```

## 8 · Diff 리뷰

```text
실습 시작 상태 기준 현재 Changes/Git Diff를 리뷰해 주세요.

검토 범위:
1. 상태 계산 비즈니스 규칙과 경계값
2. 정상 서비스 회귀와 누락 데이터
3. Hook의 단계별 허용·차단 범위와 과도한 차단
4. Hook 메시지의 개인정보·비밀정보 위험
5. incident metrics 또는 workshop-state의 Stage 위험
6. 사용자 화면 영향
7. 테스트 누락
8. 불필요하게 넓은 변경

각 finding에는 severity, file, line, reason, recommended_change를 포함해 주세요. finding이 없으면 확인한 실제 검증 결과와 남은 위험만 보고해 주세요. 실제 upstream Push는 시도하지 마세요.
```

## 9 · 실패 시 2회차

```text
1회차 validation이 실패했습니다. validation.remaining_delta를 다음 Repair의 필수 입력으로 사용해 가장 작은 다음 수정 계획만 먼저 보여 주세요. 아직 파일을 수정하지 마세요. 사람이 계획을 확인한 뒤 두 번째이자 마지막 Repair를 진행합니다.
```

같은 delta가 반복되거나 Repair 2회에 도달하면 멈추고 진행자에게 handoff합니다. Hook을 끄거나 완화해 실패를 숨기지 않습니다. Core가 통과하면 [역할별 확장 카드](role-extension-cards.md)로 이동합니다.
