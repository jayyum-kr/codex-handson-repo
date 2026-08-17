# 합성 Journey 데이터 검증 결과

- 검증일: 2026-08-17
- 명령: `node scripts/validate-journey-data.mjs`
- 결과: **PASS**

## Record와 시간 범위

| 파일 | Scenario | Records | Events | 구간 |
|---|---|---:|---:|---|
| `journey-60m.json` | `DEMO-SCENARIO-HEALTHY` | 3,600 | 3,600 | `00:00:00Z`–`00:59:59Z` |
| `journey-60m.checkout-hold.json` | `DEMO-INC-CHECKOUT-HOLD` | 3,600 | 3,600 | `00:00:00Z`–`00:59:59Z` |
| `journey-60m.shade-fanout.json` | `DEMO-INC-SHADE-FANOUT` | 3,600 | 3,712 | `00:00:00Z`–`00:59:59Z` |

모든 record의 `second`는 0–3,599이고 timestamp 간격은 정확히 1초입니다. Shade fan-out 구간은 한 초에 retry와 catalog fan-out event가 함께 기록되어 event 수가 더 많습니다.

## 장애 신호 범위

| Scenario | 핵심 metric | 확인 범위 | Degraded seconds |
|---|---|---:|---:|
| Healthy | Checkout p95 | 430.4–617.1 ms | 0 |
| Checkout hold | Checkout p95 | 430.4–2,382.8 ms | 688 |
| Checkout hold | Payment p95 | 466.2–1,933.8 ms | 660 |
| Checkout hold | Inventory p95 | 509.7–1,246.7 ms | 540 |
| Shade fan-out | Shade Finder p95 | 316.3–1,485.7 ms | 647 |
| Shade fan-out | Product Catalog p95 | 199.8–1,063.3 ms | 639 |

추가 assertion으로 다음 고객 영향과 증폭 신호를 확인했습니다.

- Checkout hold: Payment timeout 최대 23.34%, stale hold 최대 885건
- Checkout hold: 합성 available units 최소 1,263, false sold-out SKU 최대 33개
- Shade fan-out: retry 최대 46.6%, fan-out 최대 6.22회, Product Catalog DB pool 최대 99.5%
- Healthy: available units 최소 5,254, false sold-out SKU 0개

## 검증한 안전·정합성

- 8개 서비스 및 funnel 필수 필드
- health status와 strict greater-than 임계치 일치
- 장애 시작 전 variant와 baseline의 서비스/funnel 동일성
- 장애 `ramp → impact → recovery → recovered` 전환
- 복구 이후 모든 서비스의 `operational` 복귀
- deterministic `DEMO-*` 식별자와 trace lifecycle 순서
- 이메일 형태, API key, token, password, private key 패턴 없음

## Deterministic SHA-256

동일 seed로 재생성 전후 hash가 같음을 확인했습니다.

```text
29494b30c6590af6fd92cc60ec458f41a9f99c976f6ecfff40f703cf919f1973  data/journey-60m.json
a95199d12aaf421fb63b1302e06010eeec20f77a47948d6e5435f21335c36f6f  data/journey-60m.checkout-hold.json
9a2a991766c2167ff0a9be519fba297a4786e736a440b95ec9c8515ad58efed9  data/journey-60m.shade-fanout.json
```
