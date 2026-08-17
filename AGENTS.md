# Beauty Commerce Health Lab 작업 지침

이 저장소는 혼합 직군 참가자의 Codex Desktop Hands-on Session을 위해 제작하는 교육용 실습 패키지입니다. 실행 화면과 fixture에는 실제 회사·고객·운영 정보를 사용하지 않고 `DEMO-*` 합성 데이터만 사용합니다.

## 기준 자료 순서

제작 관리 source checkout에서는 작업 전 다음 파일을 순서대로 확인합니다. 참가자 배포본에서는 planning-only 파일이 보안 경계상 제외될 수 있으므로, 존재하는 파일만 확인하고 이 `AGENTS.md`의 runtime 계약을 따릅니다.

1. `workshop-brief.json`
2. `workshop-design/workshop-brief.md`
3. `workshop-design/session-runbook.md`
4. `workshop-design/scenario-matrix.md`
5. `workshop-design/data-contract.md`
6. `workshop-design/production-plan.md`
7. `workshop-design/open-questions.md`

충돌 시 최신 사용자 지시, `workshop-brief.json`, 위 Markdown 순서로 판단합니다. 참가자용 계약 이름과 실제 파일명·명령은 항상 일치시킵니다.

## 필수 Iterative Repair 흐름

1. **Understand**: 파일을 수정하지 않고 목적, 명령, 데이터 흐름, 상태 계산 코드, 테스트, 위험을 실제 파일과 줄로 설명합니다.
2. **Review**: 파일을 수정하거나 테스트·빌드를 실행하지 않습니다. 실제 코드와 값에 근거한 구조화된 findings와 이후 검증 계획만 반환합니다.
3. **Human gate**: 사람이 원인과 최소 수정 계획을 확인하고 명시적으로 승인할 때까지 Repair를 시작하지 않습니다.
4. **Repair**: 현재 artifact, Review findings, 아래 business rules, 이전 `remaining_delta`를 입력으로 사용해 최소 변경합니다. 검증 성공을 미리 주장하지 않습니다.
5. **Validate**: 실제 `npm test`, `npm run build`, 로컬 화면 acceptance, Diff 범위를 확인하고 pass/fail과 `remaining_delta`를 기록합니다.
6. **Record**: 각 회차를 `expected-outputs/record.example.json` 구조로 보존합니다. 1회 완료가 기본이며 실패 시 최대 2회 Repair까지 허용합니다.

## Hook 실습 계약

- `AGENTS.md`는 작업 지침이며 실행 시점의 강제 장치가 아닙니다. Hook 전후 차이는 Codex가 호출하는 도구 앞에서 동작하는 `PreToolUse`로 확인합니다.
- 스타터, 공개 원본, 참가자 ZIP에는 활성 `.codex/hooks.json` 또는 완성 정책 script가 없어야 합니다. 참가자는 `workshop-assets/hooks/`의 미완성 scaffold를 참고해 직접 만듭니다.
- 활성 파일의 표준 경로는 `.codex/hooks.json`, `.codex/hooks/workshop-policy.mjs`, `.codex/workshop-state.json`입니다. 단계 값은 `hook-practice`, `review`, `approved`만 사용합니다.
- Hook 설치와 검토·신뢰가 끝난 뒤 `review` 단계에서 소스·테스트 수정, test/build, incident trigger/reset을 막습니다. 사람의 계획 승인 뒤에만 `approved`로 전환합니다.
- 일반 허용, marker 차단, 잘못된 JSON, Review 수정 차단, 승인 후 수정 허용, upstream Push 차단, 개인 origin Push 허용, incident fixture 광범위 stage 차단, reset 뒤 명시적 stage 허용, 차단 메시지 안전성의 10개 케이스를 `npm run hook:test`로 검증합니다. 이 검증기는 명령이나 Push를 실제 실행하지 않습니다.
- 프로젝트 Hook은 `.codex` 계층과 현재 정의를 검토·신뢰해야 실행됩니다. 정의가 바뀌면 다시 검토하며, 필요하면 새 Codex 세션에서 확인합니다.
- managed-only 정책이나 hooks feature 비활성화 환경에서는 프로젝트 Hook이 건너뛰어질 수 있습니다. Hook은 일부 도구 경로와 사용자가 별도 터미널에서 직접 실행하는 명령을 통제하지 않는 교육용 guardrail이며 완전한 보안 경계가 아닙니다.

## 상태 계산 규칙

- `declaredStatus === "down"`이면 항상 `down`입니다.
- `p95LatencyMs > latencyThresholdMs`이면 `degraded`입니다.
- `errorRatePct > errorRateThresholdPct`이면 `degraded`입니다.
- latency와 error rate가 동시에 초과되어도 `degraded`입니다.
- 임계치와 정확히 같으면 `operational`입니다.
- 그 밖의 경우에만 `operational`입니다.
- 정상 서비스의 표시를 회귀시키지 않습니다.
- 필수 합성 지표 또는 threshold 누락은 조용히 정상 처리하지 않고 명시적 오류로 드러냅니다.

## 중단 조건

- validation 전체 통과
- Repair 2회 도달
- 같은 `remaining_delta` 반복
- 요구사항 충돌
- 보안·개인정보 위험
- 다음 결정에 사람의 UI·정책 판단 필요

## 참가자와 진행자 경계

- 참가자에게 `facilitator/answer-key.md`와 `solutions/reference-repair.patch`를 선행 열람하도록 안내하지 않습니다.
- 참가자에게 `facilitator/hook-answer-key.md`와 `solutions/hooks-reference/`도 선행 열람하거나 공개하도록 안내하지 않습니다.
- 공개 원본 `https://github.com/openjayyum-lab/codex-handson`은 `packaging/PARTICIPANT_FILELIST.txt`의 참가자 프로필만 포함합니다.
- `workshop-brief.json`, `workshop-design/`, `facilitator/`, `solutions/` 및 그 history를 공개 원본에 Push하지 않습니다.
- 공개 원본의 tag와 그 tag에서 만든 ZIP은 동등한 기본 경로입니다.
- 참가자 Push/Pull, Issue, PR, Actions, Codex Cloud는 자신의 Template Repository 또는 개인 저장소에서만 수행하는 선택 심화입니다.
- 역할별 개인화는 로컬 Repair·Validate·Diff 이후에 진행합니다. Sites 생성은 시간표 밖의 선택·사후 경로입니다.

## Sites 경계

- 이 패키지 제작·리허설 중 실제 Sites 생성 또는 배포는 별도 승인 없이 수행하지 않습니다.
- 참가자가 선택·사후 Sites 생성 Prompt를 명시적으로 실행하면 검증된 현재 소스를 보존하고 private 배포를 우선합니다.
- public/shared만 가능하면 게시 전에 사람의 승인을 받습니다.
- API key, 토큰, 외부 DB나 인증을 추가하지 않습니다.
- Sites를 사용할 수 없거나 지연되어도 공통 실습은 로컬 preview와 화면 증빙으로 완료할 수 있습니다. 선택 경로의 미완료만 `remaining_delta`에 기록합니다.

## 안전 경계

- 금지: 실제 고객·직원 데이터, 개인정보, 내부 URL, API key, 토큰, 비밀번호, private key, 실계정, 실제 장애·성능 수치, 사내 전용 코드
- 허용: 이 계약에 명시된 세미나 맥락과 `DEMO-*` 교육용 합성 데이터
- 검증하지 않은 test/build/UI/Sites 결과를 통과 또는 완료로 표시하지 않습니다.
- 사용자의 기존 변경을 보존하며 파괴적 Git 명령을 사용하지 않습니다.
