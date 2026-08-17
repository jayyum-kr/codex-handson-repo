# 진행자 시연 스크립트

## 0. 이 문서의 사용 범위

이 문서는 `advanced-customer-journey-lab`을 시연하고 60분 실습을 운영하기 위한 진행자용 대본이다. 실제 실행 결과 보고서가 아니다.

- 모든 서비스, 고객 여정, 캠페인, 세션, SKU, 주문, 결제, 재고와 지표는 `DEMO-*` 교육용 합성 값이다.
- 실제 아모레퍼시픽·아모레몰 내부 아키텍처, 고객 행동, 장애 또는 성능 수치를 재현한다고 설명하지 않는다.
- 공통 실습은 localhost에서 끝난다.
- GitHub Push, Draft PR, Codex Cloud Code Review·Security Review, Sites는 계정·권한·시간이 있을 때만 수행하는 선택 심화다.
- 직접 확인하지 않은 test, build, UI, PR, review, deployment 결과를 완료로 표시하지 않는다.

## 1. 진행자 리허설

### 1.1 터미널 분리

개발 서버는 계속 실행되므로 최소 두 터미널을 사용한다.

- 터미널 A: 개발 서버 전용
- 터미널 B: 데이터 검증, test, build, 파일 확인 전용

두 터미널 모두 다음 하위 폴더를 기준으로 한다.

```bash
cd advanced-customer-journey-lab
```

### 1.2 기준선 점검 명령

리허설 때만 아래 순서로 실행한다. 실행 전 `package.json`의 실제 script가 이 문서와 일치하는지 확인한다.

```bash
npm run data:generate
npm run data:validate
npm test
npm run build
```

기록할 증거:

- generator 종료 결과와 생성 record 수
- validator가 확인한 3,600개 연속 second, schema, 합성 ID, 퍼널 제약
- 전체 테스트 수와 통과·실패 수
- build 종료 결과
- 생성 파일 및 product code Diff 범위

성공하지 않은 명령은 통과로 표시하지 않는다. generator가 이미 검증된 데이터를 덮어쓰는 구조라면 먼저 Changes 범위를 확인하고, 리허설 정책에 맞지 않으면 생성 대신 validate만 사용한다.

### 1.3 개발 서버

터미널 A에서 실행한다.

```bash
npm run dev
```

Vite가 출력한 실제 localhost URL을 참가자에게 알려 준다. `5173`을 고정 가정하지 않는다. 기존 서버가 포트를 사용 중이면 출력된 대체 포트를 그대로 기록한다.

확인할 화면:

- `EDUCATION · SYNTHETIC` 표기
- 60분 timeline과 1초 tick
- Campaign CMS에서 Inventory Reservation까지 8개 노드
- Play/Pause, 속도, Scenario, Trigger, Reset
- campaignCode와 channelTag
- Journey Map, Time Series, Evidence 또는 상세 지표 영역
- baseline에서 Incident 배너가 없는지 여부

### 1.4 시연 전 Reset

1. `Reset`을 누른다.
2. simulation second가 초기화되는지 확인한다.
3. Incident 배너가 사라지는지 확인한다.
4. 8개 노드가 baseline 상태인지 확인한다.
5. 데이터 소스 파일이 아니라 런타임 상태만 Reset되는지 확인한다.

Reset은 Repair 성공이나 Validate 완료를 의미하지 않는다.

## 2. 12~15분 사전 시연 대본

### 00:00–01:00 · 문제를 고객 언어로 소개

> DEMO 캠페인으로 고객 유입이 늘었습니다. 고객은 상품을 보고 shade 추천도 받지만 결제가 느려집니다. 일부 SKU는 주문 완료가 늘지 않았는데도 판매 가능 수량이 줄어드는 것처럼 보입니다. 오늘은 빨간 카드 하나를 찾는 대신, 고객 여정의 최초 병목과 증상 전파를 증거로 찾습니다.

즉시 이어서 말한다.

> 이 값은 실제 고객이나 실제 운영 데이터가 아닙니다. 뷰티 커머스의 일반적인 여정을 교육용 합성 데이터로 모델링했습니다.

### 01:00–03:00 · Journey Map 읽기

화면을 왼쪽에서 오른쪽으로 가리킨다.

1. Campaign CMS: `campaignCode`, `channelTag`
2. Web Traffic: `requestsPerSecond`, `concurrentSessions`
3. Storefront Web: page view와 active session
4. Product Catalog / DB: cache hit, query, DB pool
5. Shade Finder: 추천 request, retry, fan-out
6. Cart / Checkout API: timeout, pending order
7. Payment API: authorization, unknown outcome
8. Inventory Reservation: active hold, stale hold, release failure

> Shade Finder는 결제 서비스가 아닙니다. 합성 선호와 후보 SKU를 받아 구매 가능한 shade SKU를 추천하는 개인화 계층입니다. 추천이 실패하면 일반 옵션 선택으로 돌아가는 fallback도 관찰 대상입니다.

### 03:00–04:30 · 60분/1초 데이터 설명

> 이 화면은 60분의 합성 상태를 1초씩 재생합니다. 기본 데이터는 3,600개의 snapshot이고, 한 snapshot 안에 8개 서비스와 퍼널 집계가 함께 있습니다. customer event와 trigger annotation도 합성 값이며 개인정보는 없습니다.

Play를 누르고 5~10초 동안 다음을 보여 준다.

- timestamp 변화
- channel mix 변화
- requests per second의 작은 변동
- 노드 지표와 흐름선 업데이트

가속 기능은 시연 시간을 줄이는 용도이며 데이터 의미를 바꾸지 않는다고 설명한다.

### 04:30–06:00 · Healthy 기준선

> 장애를 보기 전에 정상 범위를 먼저 봅니다. active reservation이 0이 아니어도 정상일 수 있습니다. 중요한 것은 hold가 commit 또는 release되고, stale hold가 누적되지 않는가입니다.

질문:

- 어떤 노드의 threshold가 가장 낮거나 headroom이 작은가?
- customer journey의 뒤 단계 값이 앞 단계보다 커지는 비정상 퍼널은 없는가?
- 상태 카드와 흐름선이 같은 상태를 말하는가?

### 06:00–08:00 · Scenario를 숨긴 채 Trigger

진행자 시연에서는 `DEMO-INC-CHECKOUT-HOLD`를 선택하되, 참가자에게 root-cause 문구는 아직 설명하지 않는다. UI가 root-cause를 직접 노출하면 generic label 또는 blind mode를 사용한다.

1. 현재 simulation second를 소리 내어 읽는다.
2. `Trigger incident`를 한 번 누른다.
3. trigger 직전 10초와 직후 30초를 비교한다.
4. 최초 threshold 초과 노드와 downstream 영향 노드를 따로 지목한다.

질문:

> Inventory의 stale hold가 늘었다고 Inventory가 최초 원인일까요? Checkout p95가 먼저 올랐다면 두 변화 사이에는 어떤 상태 전이가 있을까요?

정답을 말하지 않는다.

### 08:00–10:00 · Codex 읽기 전용 Review

다음 Prompt를 사용한다.

```text
현재 단계는 읽기 전용 Review입니다.
방금 관찰한 trigger 직전 10초와 이후 30초의 합성 지표를 기준으로
최초 병목, 증폭 경로, 고객 영향을 실제 파일과 줄 번호로 조사해 주세요.

확정 사실과 가설을 분리하고 findings에는
issue_type, severity, file, line, evidence, description,
suggested_fix_direction, proposed_validation을 포함해 주세요.

코드·테스트·데이터·fixture를 수정하지 말고
test, build, trigger, reset, Git 명령을 실행하지 마세요.
human_review_required는 true로 표시해 주세요.
```

보여줄 포인트:

- Codex가 symptom과 root cause 후보를 구분하는가?
- `src/lib/workshopFaults.ts`와 관련 테스트의 실제 줄을 찾는가?
- 아직 실행하지 않은 test/build를 통과했다고 쓰지 않는가?

참가자에게는 함수 이름을 먼저 알려주지 않는다. 시연자가 결과를 설명할 때도 실제 Review가 찾은 경우에만 다음 anchor를 공개한다.

- Scenario A anchor: `shouldReleaseReservation`
- Scenario B anchor: `shouldRetryShadeLookup`

### 10:00–11:30 · Human gate

> Codex finding은 제안이지 승인 자체가 아닙니다. 사람이 실제 증상, 파일과 줄, 최소 변경 범위, 테스트를 확인합니다.

화면 또는 체크리스트에 다음을 적는다.

- scenarioId
- 승인할 파일
- 변경하지 않을 파일
- 기대 규칙
- 정상 회귀 테스트
- 동일 trigger 재현 방법
- 중단 조건

승인 전에는 수정하지 않는다.

### 11:30–13:00 · Repair와 Validate의 차이

> Repair는 승인된 최소 변경입니다. Validate는 그 변경이 실제로 효과가 있었는지 test, build, 같은 trigger, 화면과 Diff로 확인하는 별도 단계입니다.

실행 예정 명령을 보여주되 사전 시연 시간이 부족하면 실행 완료를 주장하지 않는다.

```bash
npm test
npm run build
npm run data:validate
```

UI acceptance:

- 동일 scenarioId를 다시 트리거
- 최초 병목 지표가 threshold 또는 허용 정책에 맞게 제어되는지 확인
- downstream symptom이 정상화되는지 확인
- non-target scenario와 baseline이 회귀하지 않는지 확인
- Reset 후 healthy 상태 확인

### 13:00–15:00 · 역할별 확장과 선택 심화

> 외부 웹 가이드의 Step 0에서 선택한 직무에 따라 같은 합성 데이터를 개발자는 코드 안전장치로, 데이터 분석가는 funnel·시계열로, 기획자는 고객 안내·fallback 정책으로, PM은 제품 의사결정과 AI·Codex·API 운영 흐름으로 바꿉니다. 최종 결과는 Sites에 배포하고 실제 URL에서 확인합니다.

GitHub/Codex Cloud를 소개할 때는 다음처럼 말한다.

> 개인 저장소, healthy fixture, 실제 test/build 통과, 비밀정보 확인까지 끝난 경우에만 Draft PR과 Codex Review를 선택적으로 진행합니다. 오늘 계정에서 기능이나 권한이 없으면 로컬 Diff와 PR 초안으로 충분합니다. 자동 Merge는 하지 않습니다.

## 3. 60분 참가자 운영 큐시트

| 시간 | 화면/활동 | 진행자 질문 | 필수 산출물 |
| --- | --- | --- | --- |
| 00:00–00:05 | 안전 경계와 배정 scenario 확인 | “어떤 결과가 미확인인가?” | scenarioId, 금지 작업 |
| 00:05–00:12 | Reset, healthy 1× 재생 | “정상 active hold와 stale hold의 차이는?” | baseline 메모 |
| 00:12–00:20 | 한 고객 trace와 데이터 계약 | “어떤 ID가 다음 노드를 연결하는가?” | 필드·파일·줄 |
| 00:20–00:28 | 한 scenario Trigger | “최초 이상과 고객 영향이 같은 노드인가?” | trigger 전후 증거 |
| 00:28–00:38 | Codex 읽기 전용 Review | “사실과 가설이 분리됐는가?” | findings, validation 계획 |
| 00:38–00:45 | 팀 Human gate | “왜 이 파일만 승인하는가?” | 승인/반려와 최소 계획 |
| 00:45–00:53 | Repair와 실제 validation | “어떤 증거가 pass를 지지하는가?” | test/build/UI/Diff |
| 00:53–01:00 | Reset, 역할별 MVP | “다음 1일 MVP의 판단 질문은?” | healthy handoff, MVP, delta |

이 큐시트는 [guide-steps.json](guide-steps.json)의 8단계와 같은 순서를 사용한다.

## 4. 두 장애의 진행자 전용 진단 카드

### 4.1 `DEMO-INC-CHECKOUT-HOLD`

**보여줘야 할 순서**

```text
campaign RPS 증가
→ Checkout queue / p95 / timeout 증가
→ Payment unknown 증가
→ Inventory stale hold와 release failure 증가
→ Catalog available quantity와 결제 전환 감소
```

**코드 Review anchor**

`src/lib/workshopFaults.ts`의 `shouldReleaseReservation`이 다음 질문을 만족하는지 확인한다.

- `FAILED`는 즉시 release하는가?
- `TIMEOUT`을 확정 실패와 같은 것으로 오인하거나 영구 hold로 남기지 않는가?
- reconciliation이 실패를 확정하면 TTL 전에도 release할 수 있는가?
- TTL equality의 정책이 테스트와 일치하는가?
- `AUTHORIZED` reservation을 임의로 release하지 않는가?

**오답 유도 방지**

- threshold를 크게 만들어 Incident 배너만 숨기는 수정
- fixture의 stale hold 값을 0으로 고정
- 모든 timeout을 결제 실패로 단정
- Reset 버튼으로 복구 성공을 연출

### 4.2 `DEMO-INC-SHADE-FANOUT`

**보여줘야 할 순서**

```text
new shade campaign traffic
→ Shade Finder cache miss / retry / fan-out 증가
→ Catalog DB pool과 query p95 증가
→ Shade latency / error 증가
→ add-to-cart와 Checkout ingress 감소
```

**코드 Review anchor**

`src/lib/workshopFaults.ts`의 `shouldRetryShadeLookup`이 다음 질문을 만족하는지 확인한다.

- retry budget과 Catalog queue headroom을 모두 만족해야 retry하는가?
- maxAttempts equality 정책이 테스트와 일치하는가?
- queueLimit equality에서 backpressure가 적용되는가?
- retry 제한이 정상 시 첫 시도와 fallback을 깨뜨리지 않는가?

**오답 유도 방지**

- DB pool limit 또는 threshold만 크게 조정
- retry count를 화면에서 숨김
- cache hit 값을 fixture에서 강제로 높임
- 모든 추천 실패를 Checkout 장애로 분류

## 5. Human gate 대본

Review가 끝나면 다음 문장을 그대로 읽고 참가자의 답을 기다린다.

> 지금부터는 사람 승인 단계입니다. 관찰한 최초 이상, 코드 finding, 최소 수정 파일, 기대 규칙, 검증 계획을 확인합니다. 승인되지 않은 파일은 변경하지 않고, fixture 숫자를 고쳐서 정상처럼 보이게 하지 않습니다. 이 범위를 승인합니까?

승인 응답에는 최소한 다음이 있어야 한다.

```text
승인 scenarioId:
확인한 root cause:
수정 허용 파일:
수정 금지 파일:
기대 규칙:
필수 테스트:
UI acceptance:
중단 조건:
```

“고쳐 주세요”처럼 범위가 없는 응답은 승인으로 처리하지 않는다.

## 6. Validation 기록 템플릿

```json
{
  "scenario_id": "DEMO-INC-...",
  "overall_passed": false,
  "human_approval": {
    "granted": false,
    "approved_files": []
  },
  "cases": [
    {
      "name": "data_validation",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    },
    {
      "name": "unit_and_regression_tests",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    },
    {
      "name": "production_build",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    },
    {
      "name": "same_incident_replay",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    },
    {
      "name": "baseline_and_non_target_regression",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    },
    {
      "name": "customer_journey_ui",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    },
    {
      "name": "approved_change_scope",
      "passed": false,
      "evidence": "미확인",
      "feedback": ""
    }
  ],
  "remaining_delta": [],
  "external_work": {
    "git_push": "not_performed",
    "draft_pr": "not_performed",
    "codex_code_review": "not_performed",
    "codex_security_review": "not_performed",
    "sites_deploy": "not_performed"
  }
}
```

직접 확인하지 못한 case는 `passed: true`로 바꾸지 않는다.

## 7. 실패 시 복구 경로

| 실패 | 즉시 조치 | 계속 진행하는 대체 경로 |
| --- | --- | --- |
| `data:validate` 실패 | Trigger 금지, 오류 record와 validator 출력 보존 | 사전에 검증된 정적 screenshot·sample record로 Review만 진행 |
| localhost 미접속 | 터미널 A 출력과 실제 포트 확인 | 데이터·코드 읽기 전용 Review로 전환 |
| 재생 정지 | Play/Pause 한 번 전환, timestamp 확인 | seek 가능한 정적 timestamp 사용 |
| Trigger 미반영 | scenarioId와 trigger second 기록, Reset 후 한 번만 재시도 | 미리 준비한 incident timestamp로 이동 |
| 두 scenario 동시 활성 | 분석 중단, Reset, healthy 확인 | 진행자가 한 scenario를 명시 선택 |
| Review 중 수정 발생 | 추가 작업 중단, Changes 범위 보존 | 사람에게 변경을 보여주고 승인 전 결과에서 제외 |
| Repair 1회 실패 | delta를 기록하고 두 번째 최소 계획을 다시 승인 | 실패 finding을 학습 산출물로 사용 |
| Repair 2회 또는 같은 delta 반복 | Repair 중단 | facilitator handoff; 성공 연출 금지 |
| Hook 미로딩 | trust·managed policy 상태 기록, 우회 금지 | Prompt 경계와 sample harness 사용 |
| GitHub/Codex Cloud 권한 없음 | 로그인·조직 정책 우회 금지 | PR 본문 초안과 로컬 Diff Review |
| Sites 사용 불가 | 배포 성공 주장 금지 | 로컬 결과만 증빙하고 Sites 배포를 remaining_delta로 남김 |

## 8. 역할별 5분 마무리 질문

### 개발자

- 다음 장애를 더 빨리 찾도록 어떤 test와 telemetry를 추가할 것인가?
- backpressure, idempotency, reconciliation, retry budget 중 첫 개선은 무엇인가?

### 데이터 분석가

- 3,600개의 합성 tick으로 어떤 funnel과 시차 분석을 만들 것인가?
- campaignCode·channelTag별 트래픽 증가와 결제·추천 전환 감소를 어떻게 연결할 것인가?

### 기획자

- 추천 지연·결제 결과 미확인·합성 품절을 사용자에게 언제 어떻게 안내할 것인가?
- AI가 안내 초안을 만들고 사람이 승인해야 하는 정책 경계는 어디인가?

### PM

- 어떤 지표 조합에서 캠페인을 pause하고 누가 승인할 것인가?
- AI가 원인·조치를 제안하되 사람이 반드시 확인해야 하는 단계는 어디인가?

각 직무는 후보 2~3개를 먼저 제안받고 하나를 선택한 뒤 구현한다. 다른 직무 요구를 한 MVP에 섞지 않으며, 구현·검증 후 Sites 배포와 실제 URL 확인까지 완료한다.

## 9. 선택 GitHub/Codex Cloud 데모 체크

공통 60분이 끝나고 다음 조건이 모두 확인된 경우에만 진행한다.

- [ ] healthy 상태와 active incident 해제
- [ ] 실제 test/build/data validation 통과
- [ ] 승인된 파일만 Changes에 존재
- [ ] 실제 고객, 이메일, API key, token, 내부 URL 없음
- [ ] 개인 저장소가 `origin`, 공개 원본은 Push 대상 아님
- [ ] 참가자가 Push와 Draft PR을 명시적으로 선택
- [ ] Codex Cloud repository 연결과 review/security 기능 상태를 사람이 확인

선택 흐름:

```text
targeted stage
→ commit
→ personal origin push
→ Draft PR
→ Codex Code Review 요청
→ 기능이 활성화된 경우 별도 Security Review
→ 사람이 comment와 reviewed commit 확인
→ 자동 Merge 없이 종료
```

이 문서 자체는 위 외부 작업을 실행하거나 완료되었다고 주장하지 않는다.
