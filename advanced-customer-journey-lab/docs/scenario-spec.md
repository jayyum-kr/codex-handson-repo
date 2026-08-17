# Advanced Customer Journey Health Lab · Scenario Specification

## 1. 문서 목적과 합성 데이터 경계

이 문서는 기존 Service Health Dashboard를 고객 여정 중심의 고급 실습으로 확장하기 위한 구현 계약이다. 모든 서비스, 세션, 캠페인, 지표, 주문, 결제, 재고 값은 `DEMO-*` 교육용 합성 데이터다.

이 시나리오는 공개 쇼핑몰에서 일반적으로 이해할 수 있는 고객 여정을 교육 목적으로 모델링한 것이며, 아모레퍼시픽 또는 아모레몰의 실제 내부 아키텍처·운영 수치·장애 이력을 나타내지 않는다. 실제 고객 식별자, 직원 정보, 내부 URL, API key, token, 사내 코드와 실제 결제·재고 데이터를 사용하지 않는다.

## 2. 학습 목표

참가자는 하나의 빨간 서비스 카드를 맞히는 대신 다음 흐름을 증거로 추적한다.

1. 캠페인 유입이 어느 채널과 캠페인 코드에서 증가했는지 확인한다.
2. 고객 여정의 어느 노드에서 지연·오류·적체가 처음 발생했는지 찾는다.
3. 선행 원인과 하류 증상을 구분한다.
4. Codex로 파일을 수정하지 않는 Review를 수행한다.
5. 사람이 finding과 최소 수정 계획을 승인한다.
6. 승인된 범위만 Repair하고 실제 test/build/UI/Diff로 Validate한다.
7. 선택적으로 개인 저장소의 Draft PR과 Codex Code Review·Security Review를 경험한다.

## 3. 합성 고객 여정

```text
Campaign CMS
  → Web Traffic
  → Storefront Web
  → Product Catalog / Catalog DB
  → Shade Finder
  → Cart / Checkout API
      ├─→ Inventory Reservation: reserve
      └─→ Payment API: authorize/reconcile
             └─→ Inventory Reservation: commit 또는 release
```

대시보드는 Campaign부터 Checkout까지를 주 흐름으로, Payment API와 Inventory Reservation을 Checkout의 형제 downstream 의존성으로 표시한다. 화면 폭이 좁으면 8개 카드를 순서대로 놓을 수 있지만, Payment가 Inventory를 직접 호출하는 것으로 오해하지 않도록 `reserve → payment result → commit/release` 보조선을 함께 표시한다. 화살표는 실제 운영 의존 관계가 아니라 이 고급 실습이 정의하는 합성 계약이다.

| 순서 | `JourneyServices` key | 노드 | 역할 | 핵심 입력 | 핵심 출력·지표 |
| --- | --- | --- | --- | --- | --- |
| 1 | `campaignCMS` | Campaign CMS | 캠페인 콘텐츠와 유입 태그를 제공 | `campaign.code`, `channel`, tags | active campaigns, publish queue |
| 2 | `webTraffic` | Web Traffic | 캠페인별 합성 접속을 생성·집계 | `campaign.code`, `channel` | sessions/s, requests/s |
| 3 | `storefront` | Storefront Web | 고객 요청을 받아 상품 탐색으로 연결 | 합성 campaign context | page views/s, active sessions |
| 4 | `productCatalog` | Product Catalog / DB | 상품·SKU·가격·판매 가능 수량을 조회 | 합성 browse traffic | query p95, DB pool, cache hit, false sold-out SKU |
| 5 | `shadeFinder` | Shade Finder | 선호·톤을 구매 가능한 shade SKU로 변환 | 합성 추천 요청 | 추천 p95, retry, fan-out, queue |
| 6 | `checkoutAPI` | Cart / Checkout API | 가격·캠페인·장바구니를 검증하고 주문 의도를 생성 | 합성 cart/checkout 요청 | checkout p95, timeout, pending orders |
| 7 | `paymentAPI` | Payment API | 합성 결제 승인 결과를 반환 | 합성 authorization 요청 | auth p95, timeout, unknown outcomes |
| 8 | `inventoryReservation` | Inventory Reservation | 주문 확정 전 짧은 TTL로 합성 재고를 홀드하고 commit/release | 합성 reservation 요청 | active/stale holds, available units, release failures |

### 3.1 Shade Finder의 역할

Shade Finder는 결제 서비스가 아니다. 합성 피부 톤·선호 제형·마감과 현재 판매 가능한 SKU를 받아 `recommendedShadeId`와 `selectedSkuId`를 반환하는 개인화 추천 계층이다. 추천이 실패하면 고객은 일반 상품 옵션 선택으로 돌아갈 수 있어야 하며, fallback 비율은 별도 지표로 보인다.

각 `JourneyRecord.events`에는 1개, 일부 장애 초에는 2개의 대표 합성 trace event가 들어간다. 같은 `correlationId`를 가진 12초 lifecycle은 접속부터 주문 확정·취소 또는 재고 release까지 이어진다. 모든 식별자는 deterministic `DEMO-*` 값이며 개인정보가 아니다.

```json
{
  "eventType": "PAYMENT_AUTH_TIMEOUT",
  "observedAt": "2026-08-17T00:15:09.000Z",
  "sessionId": "DEMO-SESSION-0075",
  "correlationId": "DEMO-CORR-0075",
  "productId": "DEMO-PRODUCT-FOUNDATION-001",
  "shadeId": "DEMO-SHADE-21N1",
  "cartId": "DEMO-CART-0075",
  "orderIntentId": "DEMO-ORDERINTENT-0075",
  "paymentIntentId": "DEMO-PAYMENTINTENT-0075",
  "reservationId": "DEMO-RESERVATION-0075"
}
```

정상 lifecycle은 `SESSION_STARTED → CAMPAIGN_ATTRIBUTED → PRODUCT_CATALOG_VIEWED → SHADE_PERSONALIZATION_REQUESTED → SHADE_RECOMMENDATION_RETURNED → CART_ITEM_ADDED → ORDER_INTENT_CREATED → INVENTORY_RESERVED → PAYMENT_AUTH_REQUESTED → PAYMENT_AUTH_SUCCEEDED → ORDER_CONFIRMED → INVENTORY_COMMITTED` 순서를 가진다. Checkout 장애에서는 success/confirm 대신 `PAYMENT_AUTH_TIMEOUT → INVENTORY_RESERVATION_STALE` 또는 recovery의 release/cancel이, Shade 장애에서는 `SHADE_PERSONALIZATION_RETRY → PRODUCT_CATALOG_FANOUT_LOOKUP → SHADE_FALLBACK_SELECTED`가 나타난다.

### 3.2 주문·결제·재고 상태 모델

결제 timeout은 결제 실패와 같지 않다. 응답을 받지 못한 `unknown` 상태를 사후 조회로 확정해야 한다.

```text
ORDER_INTENT_CREATED
  → INVENTORY_RESERVED
  → PAYMENT_AUTH_PENDING
  → PAYMENT_UNKNOWN (timeout)
      ├─ 승인 확인 → ORDER_CONFIRMED → INVENTORY_COMMITTED
      └─ 미승인 확인 → ORDER_CANCELLED → INVENTORY_RELEASED
```

## 4. 60분 합성 시계열 데이터 계약

### 4.1 레코드 수와 시간

- 한 번 재생하는 기준 또는 incident dataset은 정확히 3,600개의 `JourneyRecord` 레코드를 가진다.
- 1개 레코드는 1초의 합성 시스템 상태를 나타낸다.
- 각 레코드 안에 8개 노드의 요약 지표와 퍼널 카운터를 중첩한다. 8개 노드를 각각 행으로 펼쳐 28,800개로 세지 않는다.
- 기준 시각은 고정된 합성 시간이며 현재 시각이나 실제 운영 시간으로 해석하지 않는다.
- 브라우저는 기본 `1×`에서 1초마다 다음 레코드를 표시한다. 진행자 리허설용 `10×` 재생은 선택 기능이고 데이터 의미를 바꾸지 않는다.
- 재생 종료 후 자동으로 처음으로 순환하지 않는다. `Reset`을 눌러야 기준선으로 돌아간다.
- 구현 패키지는 동일한 60분 축의 healthy·Checkout·Shade variant를 각각 보관할 수 있다. 세 파일의 물리적 합계는 10,800행이지만 UI는 한 번에 한 3,600행 dataset만 재생하며, 참가자 세션의 시간축은 3,600초다.
- 런타임 Trigger는 variant의 900초 incident profile을 현재 cursor에 time-shift한다. 현재 `second`·`observedAt`을 유지하면서 profile의 상대 `elapsedSeconds`를 진행하므로 15분을 기다리지 않고도 어떤 cursor에서든 같은 장애를 재현할 수 있다.

### 4.2 `JourneyRecord` 최소 스키마

```ts
type JourneyRecord = {
  second: number                      // 0..3599
  observedAt: string                  // 고정 합성 ISO 시각
  campaign: {
    code: string
    name: string
    channel: string
    source: string
    tags: string[]
  }
  services: JourneyServices           // 위 8개 key의 지표 객체
  funnel: {
    arrivalsPerSecond: number
    catalogViewsPerSecond: number
    shadeSessionsPerSecond: number
    addToCartPerSecond: number
    checkoutStartsPerSecond: number
    paymentSuccessPerSecond: number
    ordersConfirmedPerSecond: number
    inventoryReservationsPerSecond: number
  }
  events: Array<{
    eventType: string
    observedAt: string
    sessionId: `DEMO-${string}`
    correlationId: `DEMO-${string}`
    productId: `DEMO-${string}`
    shadeId?: `DEMO-${string}`
    cartId?: `DEMO-${string}`
    orderIntentId?: `DEMO-${string}`
    paymentIntentId?: `DEMO-${string}`
    reservationId?: `DEMO-${string}`
  }>
  scenario: {
    id: "DEMO-SCENARIO-HEALTHY" | "DEMO-INC-CHECKOUT-HOLD" | "DEMO-INC-SHADE-FANOUT"
    phase: "baseline" | "ramp" | "impact" | "recovery" | "recovered"
    active: boolean
    elapsedSeconds: number | null
  }
}
```

실제 타입의 원인 분석 지표 예시는 Catalog `dbPoolUtilizationPct`·`falseSoldOutSkuCount`, Shade Finder `retryRatePct`·`fanoutPerRequest`·`queueDepth`, Checkout `timeoutRatePct`·`pendingOrders`, Payment `unknownOutcomeCount`, Inventory `staleHolds`·`availableUnits`·`releaseFailureRatePct`다.

### 4.3 기준선 생성 원칙

- 모든 난수는 고정 seed를 사용해 다시 생성해도 같은 값이 나오게 한다.
- 추세는 완전히 평평하지 않게 작은 주기·잡음을 포함하되 threshold를 넘지 않는다.
- 고객 전환 퍼널 `arrivals → catalog → shade/cart → checkout → payment success → orders confirmed`는 합리적인 범위에서 앞 단계보다 뒤 단계가 커지지 않는다.
- `inventoryReservationsPerSecond`는 Checkout가 Payment 전에 생성하는 운영 분기이므로 `paymentSuccessPerSecond`보다 클 수 있다. 대신 Checkout 시작과 무관하게 증가하거나 음수가 되지 않아야 한다.
- 채널·캠페인 비중의 합은 허용 오차 내 1이다.
- 재고 active hold는 주문 의도와 무관하게 음수가 되거나 무한 증가하지 않는다.
- baseline에서 모든 노드는 `operational`이고 Incident 배너가 없다.
- 실제 사람·계정·기기·위치로 오해할 필드는 만들지 않는다.

## 5. 장애 장치

참가자별 변형은 두 유형만 제공한다. UI에서 진행자가 `Checkout pressure` 또는 `Shade stampede`를 고를 수 있고, `Random`은 고정 seed로 둘 중 하나를 결정한다. 같은 seed와 같은 시작 초를 사용하면 같은 결과가 재현된다. 참가자 화면에는 root-cause 이름 대신 `DEMO-INCIDENT-ACTIVE`와 관측 지표만 보인다.

### 5.1 `DEMO-INC-CHECKOUT-HOLD` · Checkout timeout과 stale inventory hold

**합성 원인:** 캠페인 유입 급증을 처리하지 못해 Checkout의 동시 요청 큐가 커진다. 재고 hold 이후 Payment 응답이 timeout되며, 결제 사후 확인에서 미승인으로 판정된 요청의 `inventory.release` 보상 처리가 누락된다. 고객 재시도에 idempotency key도 재사용되지 않아 중복 hold가 발생한다.

**증상 전파:**

```text
campaign RPS 증가
  → Checkout queue/p95/timeout 증가
  → Payment unknown 증가
  → Inventory stale hold/release failure 증가
  → Inventory availableUnits 감소
  → Catalog falseSoldOutSkuCount 증가
  → 인기 shade의 합성 false sold-out
```

| 트리거 후 | 관측 변화 |
| --- | --- |
| `T+0..14s` | Instagram 캠페인 유입과 Storefront RPS 상승 |
| `T+15..44s` | Checkout queue와 p95 상승, latency threshold 초과 |
| `T+30..89s` | Payment timeout·unknown 증가 |
| `T+45s` 이후 | stale reservation 누적, Catalog available 수량과 전환 감소 |

Review에서 찾을 코드 후보는 동시성 제한·backpressure, idempotency, timeout 후 reconciliation, reservation TTL과 release 보상 경로다. 실제 정답 파일은 구현 후 facilitator 전용 자료에만 기록한다.

### 5.2 `DEMO-INC-SHADE-FANOUT` · Shade Finder retry/fan-out과 Catalog DB 압박

**합성 원인:** 캠페인이 추천 결과 캐시에 존재하지 않는 새 shade 조합을 집중 노출한다. 동시 miss를 하나의 요청으로 합치지 않고 각 요청이 같은 Catalog DB 조회와 추천 계산을 수행한다. 제한된 fallback도 없어 Shade Finder retry/fan-out이 원 요청을 증폭한다.

**증상 전파:**

```text
새 캠페인 shade 조합 유입
  → Shade Finder cache miss/retry 증가
  → Catalog DB pool과 query p95 증가
  → Shade recommendation latency/error 증가
  → fallback 부족
  → 장바구니 진입률 감소
```

| 트리거 후 | 관측 변화 |
| --- | --- |
| `T+0..14s` | 특정 캠페인·채널의 새 shade 요청 급증 |
| `T+10..39s` | cache hit 급락, retry amplification 증가 |
| `T+20..69s` | Catalog DB pool과 Shade Finder p95 threshold 초과 |
| `T+45s` 이후 | 추천 fallback·장바구니 전환 악화 |

Review에서 찾을 코드 후보는 single-flight 요청 병합, bounded concurrency, negative/short-lived cache, retry budget, 일반 SKU 선택 fallback이다.

### 5.3 트리거·복구 상태

```text
baseline → incident-active → review → approved → repaired → validated → recovered
```

- `Trigger incident`는 현재 재생 초부터 선택된 변환을 적용한다.
- 트리거는 소스 fixture를 덮어쓰지 않고 런타임 상태에 incident profile을 합성한다.
- `Reset`은 런타임을 baseline으로 되돌리며 승인이나 Repair 성공을 의미하지 않는다.
- 코드 수정 전 `Recover` 버튼으로 성공을 연출하지 않는다.
- `validated`는 실제 테스트·빌드·UI acceptance 결과가 있을 때만 기록한다.

## 6. Customer Journey Health Dashboard 정보 구조

### 6.1 상단 컨트롤

- 합성 데이터 배지와 “실제 아모레몰 운영 구조·수치가 아님” 문구
- 재생/일시정지, `1×`/진행자용 `10×`, simulation second
- `Trigger incident`, 시나리오 선택 또는 seeded random, `Reset`
- 활성 `campaignCode`와 채널 tag

### 6.2 여정 흐름 선

- 8개 노드를 좌→우로 연결하고 모바일에서는 세로 흐름으로 전환한다.
- 각 노드에 상태 텍스트·아이콘, p95, error rate, 대표 선택 지표를 표시한다.
- 색상만으로 상태를 구분하지 않는다.
- 흐름 선 위의 애니메이션은 합성 요청 이동을 표현하되 motion-reduced 환경에서는 정적 화살표를 제공한다.
- upstream 원인과 downstream 영향은 서로 다른 표식과 설명으로 구분한다.

### 6.3 하단 분석 패널

1. 60분 p95·threshold 시계열
2. 채널·캠페인 유입 구성
3. 퍼널: 방문 → 상품 조회 → 추천 → 장바구니 → 주문 의도 → 결제 확정
4. Checkout/Payment/Inventory 상태 전이와 stale hold
5. 이벤트 타임라인: trigger, human approval, repair, validation

## 7. 상태 계산과 Incident 배너 계약

- 명시적 `down`이 최우선이다.
- `p95LatencyMs > latencyThresholdMs` 또는 `errorRatePct > errorRateThresholdPct`이면 `degraded`다.
- threshold와 정확히 같으면 `operational`이다.
- 필수 합성 지표 또는 threshold가 없으면 조용히 정상으로 처리하지 않고 화면과 테스트에서 명시적 data error를 낸다.
- Journey Incident 배너는 하나 이상의 노드가 `degraded`/`down`이거나 data error가 있을 때 표시한다.
- 원인 미확정 단계에서는 배너에 root cause를 단정하지 않고 `영향을 조사 중`으로 표시한다.

## 8. Codex Iterative Repair 흐름

1. **Understand:** 실행 명령, 데이터 계약, 상태 계산, 장애 profile, 테스트를 읽는다.
2. **Review:** 수정·test/build·fixture/Git 없이 실제 파일과 줄 근거의 findings를 만든다.
3. **Human gate:** 사람이 원인, 최소 수정 범위, validation을 명시적으로 승인한다.
4. **Repair:** 승인된 코드와 테스트만 최소 수정한다. 최대 2회다.
5. **Validate:** 실제 test, build, 로컬 화면, Diff, 정상 서비스 회귀, 장애별 acceptance를 확인한다.
6. **Record:** 실행하지 않은 결과는 `미확인`, 남은 항목은 `remaining_delta`로 기록한다.

### 8.1 하위 프로젝트 명령 계약

실제 명령 정의는 이 하위 프로젝트의 `package.json`이 기준이다.

| 명령 | 용도 | 참가자 실행 시점 |
| --- | --- | --- |
| `npm run data:generate` | 고정 규칙으로 합성 fixture를 다시 생성 | 진행자·제작 검증 전용; 참가자 Repair에 사용하지 않음 |
| `npm run data:validate` | 레코드 수·초 연속성·스키마·불변식 확인 | baseline과 최종 Validate |
| `npm test` | baseline helper 회귀 테스트 | baseline과 최종 Validate |
| `npm run test:exercise` | 두 workshop fault의 승인된 Repair acceptance | Human gate 뒤 Repair/Validate |
| `npm run build` | TypeScript와 production bundle 확인 | baseline과 최종 Validate |
| `npm run dev` | 로컬 Customer Journey Dashboard 실행 | 별도 터미널에서 지속 실행 |

`data:generate`로 장애를 고치거나 fixture 값을 정답에 맞추지 않는다. 개발 서버는 계속 실행되므로 검증 명령은 다른 터미널에서 수행한다.

## 9. 완료 기준

### 공통 핵심 완료

- 합성 데이터 문구와 8개 여정 노드가 보인다.
- 3,600개 레코드가 schema·연속 초·합계·범위를 통과한다.
- baseline이 정상이고 두 장애 중 하나가 재현된다.
- 참가자가 upstream 원인과 downstream 영향을 구분한다.
- Review → Human gate → Repair → Validate 순서를 지킨다.
- 실제 test/build/UI/Diff 증거와 `remaining_delta`가 기록된다.

### 공통 완료가 아닌 선택 심화

- 개인 저장소 Commit/Push와 Draft PR
- Codex Cloud Code Review
- Codex Security Review
- Sites 배포

위 항목은 계정·조직·기능 활성화와 별도 사람 승인에 따라 달라진다. 실행하거나 직접 확인하지 않았다면 완료로 표시하지 않는다.
