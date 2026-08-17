# 사전 설명 슬라이드 초안

## 제작 계약

- 덱 제목: **DEMO Beauty Customer Journey Incident Lab**
- 권장 분량: 12장 / 설명 12~15분
- 청중: 개발자, 데이터 분석가, 기획자, PM
- 핵심 질문: **캠페인 유입이 늘어난 뒤 고객 여정의 어디에서 병목이 시작되고, 어떤 증상으로 전파되는가?**
- 데이터 경계: 모든 회사명·고객·캠페인·세션·상품·주문·결제·재고·지표는 교육용 `DEMO-*` 합성 값이다.
- 표현 경계: 실제 운영 구조, 실제 장애, 실제 성능 수치 또는 실제 고객 영향을 설명한다고 주장하지 않는다.
- 외부 작업 경계: GitHub Push, PR, Codex Cloud Review, Security Review, Sites 배포는 선택 심화이며 이 덱에서 완료되었다고 표시하지 않는다.
- 공통 단계: `Understand → Observe → Review → Human gate → Repair → Validate → Reset → Extend`
- 디자인 토큰:
  - AMORE Blue `#1F5795`
  - PACIFIC Blue `#001C58`
  - Black `#000000`
  - Gray `#7D7D7D`
  - White `#FFFFFF`
- 모든 장의 하단에 `EDUCATION · SYNTHETIC · NO REAL CUSTOMER DATA`를 작게 표시한다.

## 01 · 캠페인은 성공했는데, 고객은 왜 결제하지 못했을까?

**목적**

비개발 직군도 고객 여정을 먼저 이해한 뒤 서비스 상태를 읽도록 실습의 문제를 한 문장으로 제시한다.

**화면 문구**

- DEMO 캠페인 공개
- 고객 유입 급증
- 상품과 shade는 보이지만 결제가 느려짐
- 일부 SKU는 주문 완료 없이 재고만 줄어드는 것처럼 보임
- 참가자의 미션: 최초 병목과 증폭 경로를 증거로 찾기

**권장 시각화**

화면 중앙에 `Campaign → Browse → Personalize → Cart → Pay → Reserve` 여정선을 놓고, 원인은 가린 채 Checkout 이후에 물음표를 둔다.

**발표자 메모**

“이 장애는 실제 아모레몰 장애가 아닙니다. 뷰티 커머스의 일반적인 고객 여정을 본뜬 교육용 합성 시스템입니다. 답을 맞히는 것보다 증상과 원인을 분리하는 과정이 핵심입니다.”

---

## 02 · 모니터링 단위는 서버 목록이 아니라 Customer Journey

**목적**

서비스 카드 모음을 고객 행동 순서로 다시 배치한 이유를 설명한다.

**화면 문구**

1. Campaign CMS — `campaignCode`, `channelTag`
2. Web Traffic — `activeSessions`, `requestsPerSecond`
3. Web Service — `request p95`, `error rate`
4. Product Catalog / Catalog DB — `productId`, `skuId`, `query latency`
5. Shade Finder — `shadeId`, `recommendation p95`, `retry count`
6. Cart / Checkout API — `cartId`, `orderIntentId`, `timeout rate`
7. Payment API — `paymentAttemptId`, `known/unknown result`
8. Inventory Reservation — `reservationId`, `active/stale hold`

**권장 시각화**

8개 노드를 한 줄로 배치하고, 연결선 위에는 전달되는 합성 식별자와 이벤트를 표시한다. `correlationId`를 전체 여정을 관통하는 공통 실로 표현한다.

**발표자 메모**

“화살표는 단순 장식이 아닙니다. 참가자는 같은 `correlationId` 또는 도메인 식별자가 다음 단계로 전달되는지 확인하게 됩니다.”

---

## 03 · 60분을 1초씩 재생하는 합성 데이터

**목적**

정적 fixture 한 장이 아니라 시간에 따라 변하는 시스템을 관찰한다는 점을 설명한다.

**화면 문구**

- 기본 구간: 60분 × 1초 = 3,600 tick
- 각 dataset: 3,600 records, nested events 3,600~3,712개
- 전체 범위: 3,600~4,000 records
- 상태: healthy → rising load → incident → recovery
- 재생 제어: Play / Pause / 1×·가속 / Seek / Trigger / Reset
- 캠페인 채널 예시: `DEMO-SNS-INSTA`, `DEMO-SNS-YOUTUBE`, `DEMO-DIRECT`

**권장 시각화**

가로 60분 타임라인 위에 정상 구간, 트래픽 상승, 트리거, 장애 전파, 정상화 구간을 색으로 나눈다. `trigger` 지점만 AMORE Blue가 아닌 경고색 outline으로 표시하되 팔레트 내 명암으로 처리한다.

**발표자 메모**

“한 tick에 모든 고객 원문을 담는 것이 아니라 집계 지표와 합성 이벤트를 담습니다. 실제 개인정보나 운영 로그는 없습니다.”

---

## 04 · 먼저 healthy 기준선을 읽는다

**목적**

장애 직후 수치만 보지 않고 정상 범위를 먼저 학습하도록 한다.

**화면 문구**

- Campaign이 시작되어도 각 노드는 threshold 이하
- 고객 세션은 Catalog → Shade → Cart → Checkout으로 정상 이동
- Payment 결과는 확인 가능한 상태로 닫힘
- Inventory hold는 주문 확정 또는 TTL 만료 뒤 commit/release
- Incident 배너 없음

**권장 시각화**

정상 여정선을 연결된 초록 대신 AMORE Blue 실선으로 표시하고, 각 노드 아래에 `p95 / threshold` 두 값을 나란히 둔다. 구체 숫자는 생성된 DEMO 데이터에서 읽어 넣는다.

**발표자 메모**

“정상 기준선을 기록하지 않으면 장애가 어떤 변화인지 설명할 수 없습니다. 이 장의 값은 슬라이드 제작 시 실제 생성된 합성 데이터의 baseline을 사용합니다.”

---

## 05 · Scenario A — Checkout timeout과 stale inventory hold

**scenarioId**

`DEMO-INC-CHECKOUT-HOLD`

**참가자가 먼저 볼 증상**

- 캠페인 이후 Checkout p95와 timeout rate 상승
- Payment 응답을 받지 못한 `unknown` 결과 증가
- Order confirmed는 늘지 않음
- Inventory active hold와 stale hold 증가
- Catalog의 일부 SKU available quantity 감소

**Review 후 공개할 가설**

Checkout의 부하 제어 또는 timeout 보상 경로에서 inventory reservation release가 보장되지 않는다. timeout은 결제 실패 확정이 아니라 결과 미확인이므로 reconciliation이 필요하다.

**권장 시각화**

Checkout을 최초 병목으로 강조하고 `Payment unknown → Release 누락 → Stale hold → false sold-out 위험`을 점선으로 연결한다. 원인 코드는 처음에는 블러 또는 물음표 처리한다.

**발표자 메모**

“Trigger 직후에는 이 가설을 말하지 않습니다. 참가자가 화면과 코드에서 직접 근거를 찾은 뒤 공개합니다.”

---

## 06 · Scenario B — Shade Finder fan-out과 Catalog DB 병목

**scenarioId**

`DEMO-INC-SHADE-FANOUT`

**참가자가 먼저 볼 증상**

- 개인화 캠페인 채널의 유입 집중
- Shade Finder retry count와 p95 상승
- Catalog DB query latency와 active connection 상승
- Catalog와 Shade Finder가 연쇄 degraded
- Checkout ingress는 줄고 Inventory Reservation은 정상 범위

**Review 후 공개할 가설**

추천 후보별 Catalog 조회 fan-out과 제한 없는 retry가 동일한 DB 병목을 증폭한다. batch/cache, retry limit, backoff, circuit breaker가 검토 대상이다.

**권장 시각화**

Shade Finder에서 Catalog DB로 여러 번 왕복하는 화살표를 fan-out으로 보여주고, downstream Checkout 요청 감소는 얇아진 선으로 표현한다.

**발표자 메모**

“두 장애를 한 참가자에게 동시에 주지 않습니다. 서로 다른 참가자 또는 팀이 서로 다른 symptom path를 경험하게 합니다.”

---

## 07 · 대시보드에서 무엇을, 어떤 순서로 볼 것인가

**목적**

화면을 여정 지도, 시간 흐름, 상세 증거의 3층으로 읽도록 안내한다.

**화면 문구**

- 1층 — Journey Map: 최초 degraded 노드와 downstream 전파
- 2층 — Time Series: trigger 전 10초와 후 30초 비교
- 3층 — Evidence Drawer: 지표, threshold, 합성 이벤트, correlation trace
- 상단 필터: scenarioId, campaignCode, channelTag, customerSegment
- 운영 제어: Play / Pause / Trigger / Reset

**권장 시각화**

실제 대시보드 와이어프레임을 사용한다. 연결선의 굵기는 처리량, 색 또는 선 스타일은 상태, 노드 내부 숫자는 최신 tick을 나타낸다.

**발표자 메모**

“빨간 카드 하나를 보고 원인을 단정하지 않습니다. 최초 변화, 전파 순서, 고객 영향의 세 가지를 함께 봅니다.”

---

## 08 · Observe와 Review를 섞지 않는다

**목적**

증상 수집, 코드 분석, 수정의 경계를 명확히 한다.

**화면 문구**

1. Observe — trigger timestamp, 최초 이상, 전파 순서
2. Review — 실제 파일·줄·값, 확정 사실과 가설
3. Proposed validation — 아직 실행하지 않은 test/build/UI 계획
4. Human gate — 승인 파일·규칙·중단 조건
5. Repair — 승인된 최소 변경만 수행

**권장 시각화**

좌측에는 “관찰 증거”, 우측에는 “코드 finding”을 두고 중앙의 Human gate 전에는 연필 아이콘을 잠근다.

**발표자 메모**

“Codex가 빠르게 수정안을 만들 수 있어도 Review 단계에서는 수정하지 않습니다. 사람의 판단이 실습의 중요한 산출물입니다.”

---

## 09 · Codex Repair Loop — Review → 승인 → 수정 → 검증 → Reset

**목적**

실습의 공통 완료 루프와 중단 조건을 제시한다.

**화면 문구**

- Review: findings + `human_review_required: true`
- 승인: scenario 하나, 파일 1~3개, 기대 규칙, 테스트
- Repair: 승인 범위 안의 최소 변경
- Validate: 실제 test / build / 동일 trigger / 화면 / Diff
- Reset: healthy 상태로 다음 참가자에게 인계
- Stop: Repair 2회, 같은 remaining_delta 반복, 보안·개인정보 위험

**권장 시각화**

5단계 원형 루프가 아니라 Human gate가 끼어 있는 단방향 pipeline으로 표현한다. 실패 시 Review 또는 승인으로 되돌아가는 선만 둔다.

**발표자 메모**

“검증하지 못한 항목은 passed가 아니라 remaining_delta입니다. Reset까지 완료해야 공용 실습 환경이 다음 사람에게 안전하게 넘어갑니다.”

---

## 10 · 선택 심화 — 개인 GitHub와 Codex Cloud

**목적**

공통 로컬 실습과 외부 계정이 필요한 선택 활동을 분리한다.

**화면 문구**

- 전제: healthy fixture, test/build 통과, 변경 범위와 비밀정보 확인
- 개인 저장소만 사용; 공개 원본 upstream Push 금지
- 선택 흐름: branch → targeted stage → commit → personal origin Push → Draft PR
- Codex code review·security review는 저장소 연결, 권한, 계정 기능이 확인된 경우에만 요청
- 자동 Merge 없음
- 시간이 없으면 PR 본문 초안과 로컬 Diff로 종료

**권장 시각화**

공통 실습 끝에서 점선으로 갈라지는 “Optional” 레인을 둔다. GitHub와 Codex Cloud 아이콘 대신 일반적인 repository/review shield 도형을 사용해 특정 계정 상태를 암시하지 않는다.

**발표자 메모**

“이 장은 실행 완료 보고가 아닙니다. 실제 Push, PR 또는 리뷰 결과는 참가자의 개인 권한과 명시적 실행이 있어야만 확인됩니다.”

---

## 11 · 같은 데이터, 네 가지 역할별 MVP

**목적**

공통 장애 실습이 직무별 개선 아이디어로 이어짐을 보여준다.

**개발자**

- backpressure, idempotency, reconciliation, retry 정책 테스트
- Codex Cloud 기반 추가 코드 리뷰는 선택

**데이터 분석가**

- 3,600~4,000개의 DEMO tick으로 campaign funnel과 지연 전파 분석
- channel·segment별 conversion, false sold-out, stale hold 대시보드
- 검증 후 분석 대시보드를 Sites에 배포하고 실제 URL에서 확인

**기획자**

- 추천 지연·결제 결과 미확인·합성 품절의 고객 안내·fallback 정책
- AI 상황 요약·안내 초안과 사람이 승인할 운영 정책 구분

**PM**

- 캠페인 pause, recommendation fallback, checkout queue, reservation release 의사결정 기준
- AI·Codex·API 자동화가 제안할 일과 사람이 승인할 제품 운영 단계 정의

**직무별 완료 조건**

- Step 0에서 선택한 직무의 아이디어와 프롬프트만 사용
- 후보 2~3개 중 사람이 하나를 선택한 뒤 구현·검증
- 최종 결과를 Sites에 배포하고 실제 Sites URL에서 확인

**권장 시각화**

같은 여정 지도에서 역할별로 주목하는 지표만 다른 색조 또는 outline으로 강조한다.

**발표자 메모**

“Step 0에서 선택한 직무에 따라 같은 합성 증거를 서로 다른 MVP로 확장합니다. 최종 결과는 Sites URL에서 확인합니다.”

---

## 12 · 60분 뒤 남아야 할 것

**목적**

완료 기준과 미완료 처리 원칙을 다시 확인한다.

**화면 문구**

- Customer Journey와 합성 데이터 계약 설명
- 배정된 장애의 trigger 전후 증거
- 실제 파일·줄이 있는 Review findings
- 사람 승인 기록과 최소 Repair
- 실제 test/build/UI/Diff 결과
- Reset 후 healthy 상태
- 역할별 1일 MVP와 `remaining_delta`
- 실제 Push·PR·리뷰·배포는 수행한 경우에만 별도 증거로 기록

**권장 시각화**

8개의 산출물을 체크리스트로 두되, 외부 작업은 체크박스가 아니라 `OPTIONAL / NOT VERIFIED` 배지로 표현한다.

**발표자 메모**

“완료는 모든 것을 외부에 배포했다는 뜻이 아닙니다. 공통 완료는 안전한 로컬 repair loop이고, 외부 작업은 권한과 시간이 있는 경우의 선택 심화입니다.”
