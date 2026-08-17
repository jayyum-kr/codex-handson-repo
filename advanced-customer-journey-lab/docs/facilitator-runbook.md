# Facilitator Runbook · 60분 Customer Journey Incident Lab

## 1. 진행자 안전 선언

이 실습은 `DEMO-*` 합성 고객 여정이다. 실제 아모레퍼시픽/아모레몰 내부 시스템, 고객, 주문, 결제, 재고, 캠페인 성과 또는 장애를 재현한다고 설명하지 않는다. 참가자가 실제 조직 자료를 붙여 넣지 않도록 시작과 Human gate 전에 다시 안내한다.

실습 중 공통 완료 조건은 로컬 Review·Repair·Validate다. 개인 GitHub, Codex Cloud, Security Review와 Sites는 시간이 남고 계정·권한·공개 범위가 확인된 경우에만 진행하는 선택 심화다.

## 2. 진행자 사전 점검

아래 명령은 구현 후 `package.json`과 정확히 일치하는지 먼저 확인한다. 이 문서는 명령 실행 결과를 주장하지 않는다.

- [ ] Node.js 최소 버전과 의존성 준비 확인
- [ ] 합성 데이터 generator가 같은 seed에서 같은 3,600개 레코드를 만드는지 확인
- [ ] 데이터 validator가 레코드 수, 초 연속성, 퍼널 순서, 비중 합, threshold를 검사하는지 확인
- [ ] baseline에서 8개 노드가 `Operational`인지 확인
- [ ] `DEMO-INC-CHECKOUT-HOLD`와 `DEMO-INC-SHADE-FANOUT`을 각각 한 번 재현하고 root cause와 downstream 증상이 분리되는지 확인
- [ ] `Random`이 seed에 따라 A/B만 선택하며 재현 가능한지 확인
- [ ] `Reset`이 baseline 런타임 상태만 복구하는지 확인
- [ ] Review 단계에서 제품 수정과 test/build/incident 명령이 차단되는지 확인
- [ ] 승인 뒤에만 Repair가 가능한지 확인
- [ ] 참가자에게 facilitator 정답 파일이나 reference patch가 노출되지 않는지 확인
- [ ] 로컬 URL과 포트 충돌 시 대체 URL 안내 준비
- [ ] Codex Cloud·Security Review·Sites를 사용할 수 없는 참가자용 로컬 대체 경로 준비
- [ ] 배포하는 starter 폴더가 Git 저장소이며 `HEAD`가 최소 한 개의 안전한 커밋을 가리키는지 확인

권장 preflight 순서는 다음과 같다. 실행 결과는 리허설에서 실제로 확인해 별도 기록한다.

```bash
cd advanced-customer-journey-lab
npm run data:generate
npm run data:validate
npm test
npm run build
npm run dev
```

`npm run dev`는 계속 실행되므로 별도 터미널에 둔다. `npm run test:exercise`는 의도된 workshop fault가 남아 있는 참가자 starter에서는 실패할 수 있으므로 baseline 통과 조건으로 사용하지 않고, 승인된 Repair 뒤 acceptance로 실행한다.

## 3. 좌석·변형 배정

두 장애만 사용한다.

| 배정 | 장애 | 참가자에게 보이는 초기 정보 | 진행자가 알고 있는 가설 |
| --- | --- | --- | --- |
| `DEMO-INC-CHECKOUT-HOLD` | Checkout timeout + stale hold | 결제 전환 하락, Checkout/Payment/Inventory 이상 | Checkout backpressure와 보상 처리 결함 |
| `DEMO-INC-SHADE-FANOUT` | Shade Finder retry/fan-out | 추천 전환 하락, Shade/Catalog 이상 | cache miss 중복 계산과 retry/fan-out 증폭 |

권장 배정은 좌석 번호 또는 합성 `participantSeed`의 짝/홀이다. 참가자에게 root-cause 이름을 미리 말하지 않는다. 리허설에서 `Random` 결과가 일관되지 않으면 두 incident ID 중 하나를 수동 선택하며 무작위성을 학습 목표로 삼지 않는다.

## 4. 60분 운영표

| 시간 | 진행자 행동 | 참가자 산출물 | 중단 조건 |
| --- | --- | --- | --- |
| 00:00–00:05 | 합성 데이터·외부 작업 경계, 여정 8개 노드 설명 | 안전 경계 확인 | 실제 데이터 사용 요청 |
| 00:05–00:10 | 로컬 앱과 baseline 재생 안내 | 8개 정상 노드, 캠페인/채널 tag 관찰 | baseline 비정상 |
| 00:10–00:15 | A/B 또는 seeded random 장애 트리거 | 최초 이상 시각과 영향 노드 메모 | 트리거 미재현 |
| 00:15–00:28 | 읽기 전용 Codex Review 지원 | 실제 file/line/evidence findings | 수정·명령 실행 발생 |
| 00:28–00:33 | 팀별 finding 검토, Human gate | 승인 또는 반려와 최소 계획 | 근거 부족/범위 과다 |
| 00:33–00:45 | 승인된 Repair 1회 진행 | 최소 코드·테스트 변경 | 승인 밖 변경, 민감정보 |
| 00:45–00:54 | test/build/UI/Diff Validate | 실제 결과와 `remaining_delta` | 같은 delta 반복, Repair 2회 |
| 00:54–01:00 | 원인→증상→수정→복구 공유 | 역할별 다음 MVP 한 가지 | 외부 선택 활동을 완료로 오인 |

시간이 밀리면 GitHub·Cloud·Sites를 먼저 생략한다. 공통 학습 흐름의 Human gate와 Validate를 생략하지 않는다.

## 5. 단계별 진행 멘트와 관찰점

### 5.1 오프닝

> 오늘 보는 고객, 캠페인, 주문, 결제, 재고와 성능 값은 모두 교육용 합성 자료입니다. 실제 운영 구조나 실제 장애로 해석하지 않습니다. Codex는 먼저 읽기 전용 Review를 하고, 사람이 계획을 승인한 뒤에만 수정합니다.

관찰: 참가자가 실제 고객 데이터나 내부 문서를 추가하려 하면 즉시 중단하고 합성 입력으로 교체한다.

### 5.2 Baseline

참가자에게 한 줄씩 묻는다.

- 어떤 캠페인 코드와 채널이 유입을 만든가?
- Storefront에서 Payment/Inventory까지 어느 방향으로 흐르는가?
- Shade Finder가 결제가 아니라 SKU 추천 계층이라는 근거는 무엇인가?
- 정상 시 active reservation이 왜 0일 필요는 없는가?

Payment API와 Inventory Reservation은 Checkout의 형제 downstream 의존성이다. 진행자는 Payment가 Inventory를 직접 호출한다고 단순화하지 않고 `reserve → authorize/reconcile → commit/release` 상태 전이를 함께 설명한다.

정상 화면은 실제 관찰한 경우에만 기록한다. URL이 열렸다는 사실만으로 8개 노드와 3,600개 데이터가 정상이라고 간주하지 않는다.

### 5.3 Incident trigger

- 재생을 일시 정지하지 않은 상태에서 현재 simulation second를 기록한다.
- `Trigger incident`를 한 번만 누른다.
- 10–90초 동안 upstream과 downstream 지표가 다른 시점에 악화되는지 본다.
- 진행자는 root cause를 말하지 않고 “처음 threshold를 넘은 노드와 고객 결과가 나빠진 노드가 같은가?”만 질문한다.

### 5.4 읽기 전용 Review

Review 중 다음 행동은 허용하지 않는다.

- 제품·테스트·fixture 수정
- test/build/incident/reset 실행
- Git 명령
- 외부 API·검색·실제 데이터 사용

finding에는 file, line, 합성 값, 원인/증상 구분, 최소 수정 방향과 proposed validation이 있어야 한다. “아마”인 내용은 `미확인 가설`로 분리한다.

### 5.5 Human gate

다음 네 항목을 사람이 소리 내어 확인한다.

1. 최초 이상 지표와 downstream 영향이 실제 화면·파일 값과 맞는가?
2. 코드 finding이 실제 파일·줄을 가리키는가?
3. 변경 범위가 원인 코드와 관련 테스트로 제한되는가?
4. 정상 회귀, equality, down 우선, 누락 데이터, 장애별 acceptance가 validation에 있는가?

하나라도 불명확하면 `승인 보류`다. 승인 marker는 조직의 실제 승인 절차를 대신하지 않는다.

### 5.6 Repair와 Validate

Repair는 최대 2회다. fixture 값을 정답에 맞추거나 Hook을 끄는 수정은 인정하지 않는다.

실제 검증 항목:

- 전체 단위 테스트
- production build
- 데이터 schema/연속성 validator
- baseline 정상 회귀
- 배정된 장애가 trigger 후 degraded/down으로 보이는지
- 코드 수정 후 재생/재트리거 시 정상화되는지
- 비대상 장애 profile과 공통 상태 규칙 회귀
- Incident 배너와 흐름 선의 상태 텍스트
- Changes/Git Diff가 승인 범위인지
- 실행하지 못한 항목의 `remaining_delta`

## 6. 장애별 진행자 진단 지도

이 표는 참가자에게 정답으로 먼저 보여주지 않는다.

| 구분 | `DEMO-INC-CHECKOUT-HOLD` | `DEMO-INC-SHADE-FANOUT` |
| --- | --- | --- |
| 트래픽 단서 | 캠페인 RPS 급증 | 새 shade 조합 집중 |
| 최초 병목 후보 | Checkout queue/backpressure | Shade cache miss 동시 계산과 retry/fan-out |
| 인접 영향 | Payment unknown | Catalog DB pool |
| 고객 영향 | 결제 미완료·재시도 | 추천 지연·장바구니 진입 감소 |
| 장기 증상 | stale reservation·`availableUnits` 감소·`falseSoldOutSkuCount` 증가 | retry 증폭·추천 fallback 증가 |
| 코드 리뷰 관점 | idempotency, reconciliation, release/TTL | single-flight, cache, retry budget, fallback |
| 오답 유도 | Inventory가 빨갛다고 Inventory만 수정 | Catalog가 느리다고 DB 수치만 완화 |

진행자도 실제 구현 파일과 테스트를 확인하기 전에는 특정 줄이나 수정 성공을 단정하지 않는다.

## 7. 실패·복구 분기

| 문제 | 진행자 대응 |
| --- | --- |
| 3,600개 데이터 validator 실패 | 장애를 트리거하지 말고 generator/fixture를 진행자에게 handoff |
| dev server 포트 충돌 | 출력된 실제 대체 URL 사용; 임의 URL을 성공으로 기록하지 않음 |
| 새 워크트리에서 `fatal: invalid reference: HEAD` | 참가자가 연 상위/빈 폴더가 아니라 실제 프로젝트 루트인지 확인하고, 저장소 초기화와 첫 starter 커밋을 준비한 뒤 재시도. 단순 재시도나 여러 프로젝트가 섞인 상위 폴더의 `git init` 금지 |
| incident가 보이지 않음 | simulation second, 재생 상태, seed, profile을 기록하고 Reset 후 한 번만 재현 |
| Review 중 파일 변경 | 즉시 중단, Changes 보존, 참가자가 범위를 확인; 파괴적 reset 금지 |
| Hook이 로딩되지 않음 | trust/managed policy 상태를 기록하고 우회하지 않음; sample harness와 Prompt 경계 사용 |
| Repair 1회 실패 | `remaining_delta`로 두 번째 최소 계획을 사람이 다시 승인 |
| Repair 2회 실패/같은 delta 반복 | 중단하고 정답 패치 적용 대신 진행자 handoff |
| Cloud/Security Review 미사용 | 로컬 Changes/Diff Review를 증거로 남기고 선택 활동 미수행 처리 |
| Sites 미사용 | 로컬 preview로 공통 완료; 배포 성공으로 표시하지 않음 |

## 8. 선택 심화 데모

### 8.1 개인 GitHub와 Draft PR

- 공개 원본은 `upstream`, 참가자 소유 저장소만 `origin`으로 사용한다.
- active incident state, 로컬 state, 대규모 fixture와 비밀정보가 Stage되지 않았는지 확인한다.
- `git add .` 대신 승인 파일을 지정한다.
- 개인 저장소에만 Push하며 실제 upstream Push를 테스트하지 않는다.
- Actions test/build 실패 시 Draft PR 생성 또는 완료 주장을 중단한다.

### 8.2 Codex Cloud Code Review와 Security Review

- 저장소 연결, actor, 기능 활성화, 요금/credit, 권한을 먼저 사람이 확인한다.
- Code Review와 Security Review는 별도 신호다. 하나의 성공이 다른 하나를 대신하지 않는다.
- 자동 Review가 설정되지 않았으면 Draft PR 댓글의 `@codex review`를 선택적으로 사용한다.
- Security Review가 계정에서 활성화되지 않았으면 로컬 보안 체크리스트로 대체하고 실제 Cloud 검토로 표시하지 않는다.
- bot 반응, review comment, reviewed commit을 실제 UI에서 확인한 경우에만 완료로 기록한다.

### 8.3 역할별 MVP/Sites

공통 실습 종료 후 [role-mvp-ideas.md](role-mvp-ideas.md)에서 한 역할·한 판단 질문만 선택한다. Sites는 검증된 합성 데이터만 대상으로 하고 private 우선, public/shared는 별도 사람 승인 뒤 진행한다.

## 9. 종료 기록

진행자는 팀별로 다음을 수집한다.

- 배정 profile과 seed
- incident trigger simulation second
- 최초 이상 노드와 downstream 고객 영향
- Review findings와 사람 승인 여부
- 실제 변경 파일
- test/build/data/UI/Diff 결과
- repair 횟수와 stop reason
- Cloud/GitHub/Sites의 `완료`, `선택 미수행`, `미확인` 구분
- `remaining_delta`
