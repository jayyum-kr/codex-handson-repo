# 합성 Customer Journey 데이터 계약

이 폴더의 데이터는 교육용 `DEMO-*` 합성 값입니다. 실제 고객, 주문, 결제, 재고 또는 아모레퍼시픽 운영 수치를 포함하지 않습니다.

## 파일

- `journey-60m.json`: 정상 기준선, 1초 간격 3,600 records
- `journey-60m.checkout-hold.json`: `DEMO-INC-CHECKOUT-HOLD`가 적용된 동일 길이 variant
- `journey-60m.shade-fanout.json`: `DEMO-INC-SHADE-FANOUT`이 적용된 동일 길이 variant
- `scenarios.json`: 서비스 순서, health 임계치, 장애 구간과 설명

세 variant는 같은 seed와 timestamp를 사용합니다. 장애 시작 전의 `campaign`, `services`, `funnel` 값은 서로 동일합니다. 런타임 트리거는 variant의 900초 profile을 현재 cursor에 상대적으로 time-shift하고, 화면의 `second`와 `observedAt`은 현재 기준선 cursor를 유지합니다.

## 1초 record

```json
{
  "second": 900,
  "observedAt": "2026-08-17T00:15:00.000Z",
  "campaign": {
    "code": "DEMO-CAMPAIGN-MOONLIGHT",
    "name": "Moonlight Beauty Week",
    "channel": "paid-social",
    "source": "instagram",
    "tags": ["DEMO-SNS-INSTAGRAM", "DEMO-SEASONAL"]
  },
  "services": {
    "campaignCMS": {},
    "webTraffic": {},
    "storefront": {},
    "productCatalog": {
      "falseSoldOutSkuCount": 0
    },
    "shadeFinder": {},
    "checkoutAPI": {},
    "paymentAPI": {},
    "inventoryReservation": {
      "availableUnits": 5000
    }
  },
  "funnel": {
    "arrivalsPerSecond": 0,
    "catalogViewsPerSecond": 0,
    "shadeSessionsPerSecond": 0,
    "addToCartPerSecond": 0,
    "checkoutStartsPerSecond": 0,
    "paymentSuccessPerSecond": 0,
    "ordersConfirmedPerSecond": 0,
    "inventoryReservationsPerSecond": 0
  },
  "events": [
    {
      "eventType": "PAYMENT_AUTH_TIMEOUT",
      "sessionId": "DEMO-SESSION-0075",
      "correlationId": "DEMO-CORR-0075",
      "productId": "DEMO-PRODUCT-FOUNDATION-001",
      "shadeId": "DEMO-SHADE-21N1",
      "cartId": "DEMO-CART-0075",
      "orderIntentId": "DEMO-ORDERINTENT-0075",
      "paymentIntentId": "DEMO-PAYMENTINTENT-0075",
      "reservationId": "DEMO-RESERVATION-0075"
    }
  ],
  "scenario": {
    "id": "DEMO-INC-CHECKOUT-HOLD",
    "phase": "ramp",
    "active": true,
    "elapsedSeconds": 0
  }
}
```

`status`는 `p95LatencyMs` 또는 `errorRatePct`가 `scenarios.json`의 해당 임계치를 **초과**하면 `degraded`, 그 밖에는 `operational`입니다. 임계치와 같은 값은 `operational`입니다.

`inventoryReservation.availableUnits`는 합성 판매 가능 수량이며 `productCatalog.falseSoldOutSkuCount`는 실제 주문 확정 없이 stale hold 때문에 화면에서 품절로 보이는 합성 SKU 수입니다. Checkout hold 장애에서는 `staleHolds` 증가와 반대로 `availableUnits`가 감소하고, `falseSoldOutSkuCount`가 증가한 뒤 recovery에서 기준선으로 복귀합니다.

`scenario.phase`는 `baseline`, `ramp`, `impact`, `recovery`, `recovered` 중 하나입니다. 정상 dataset은 전체 구간이 `baseline`입니다.

`events`는 매초 1개 또는 일부 장애 구간에서 2개의 representative trace event를 담습니다. 동일한 `correlationId`의 12초 lifecycle은 유입, 상품 조회, shade 추천, 장바구니, order intent, inventory reservation, payment authorization, 주문 확정/취소 순서로 이어집니다. 모든 식별자는 deterministic `DEMO-*` 값이며 개인정보가 아닙니다.

## 재생 규칙

1. 화면은 `journey-60m.json`을 1초씩 재생합니다.
2. 장애 버튼에서 두 장애 중 하나를 선택하거나 seed 기반으로 선택합니다.
3. 선택된 variant의 `startSecond` profile을 trigger 순간부터 상대 시간 `elapsedSeconds=0`으로 적용합니다. 예를 들어 cursor 10초에서 trigger하면 profile 900초의 지표가 화면 10초에 적용되며 화면·event timestamp는 10초로 정렬됩니다.
4. 이 time-shift는 어떤 시점에서도 즉시 재현하기 위한 UI overlay 계약이며 원본 JSON을 바꾸지 않습니다.
5. profile recovery 이후 정상 임계치 복귀를 확인하고 기준선으로 reset합니다.
