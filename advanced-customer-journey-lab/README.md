# Beauty Customer Journey Health Lab

60분 동안 1초 단위로 변하는 교육용 합성 고객 여정을 관찰하고, 두 숨은 장애 중 하나를 Codex 읽기 전용 Review → 사람 승인 → 최소 Repair → 실제 Validate 순서로 해결하는 고급 실습입니다.

> 이 하위 프로젝트의 캠페인, 세션, 상품, shade, 주문, 결제, 재고와 성능 수치는 모두 `DEMO-*` 합성 값입니다. 실제 아모레퍼시픽/아모레몰 시스템 구조, 고객 정보, 운영 수치 또는 실제 장애가 아닙니다.

## 고객 여정

```text
Campaign CMS → Web Traffic → Storefront → Product Catalog / DB
             → Shade Finder → Cart / Checkout
                              ├→ Inventory Reservation (reserve)
                              └→ Payment API (authorize/reconcile)
                                   └→ Inventory Reservation (commit/release)
```

실습에는 추천 재시도와 조회 fan-out이 Catalog DB pool·응답 지연으로 번지는 상황, 결제 결과 미확인과 보상 처리 지연이 stale 재고 hold·합성 품절로 이어지는 상황이 들어 있습니다. 참가자는 상황을 A/B로 먼저 고르지 않고 같은 Snapshot → Review → Human gate → Repair → Validate 흐름으로 원인과 downstream 영향을 구분합니다.

## 가장 빠른 시작

이 폴더는 부모 프로젝트에 의존하지 않는 독립 실행 패키지입니다. Node.js 20.19 이상을 준비한 뒤, 동봉된 `package-lock.json`을 기준으로 의존성을 설치합니다.

```bash
cd advanced-customer-journey-lab
npm ci
npm run data:validate
npm test
npm run build
npm run dev
```

개발 서버는 계속 실행되므로 실제 출력 URL을 열어 두고, 다른 검증은 별도 터미널에서 수행합니다. 기본 포트는 `http://127.0.0.1:5180/`입니다.

진행자용 재현 URL:

- Checkout hold: `http://127.0.0.1:5180/?variant=checkout-hold&seed=DEMO-SEAT-01`
- Shade fan-out: `http://127.0.0.1:5180/?variant=shade-fanout&seed=DEMO-SEAT-02`
- Seed 배정: `variant`를 생략하면 브라우저에 보존되는 합성 seed로 두 장애 중 하나가 결정됩니다.

`npm run test:exercise`는 starter의 두 의도된 결함을 드러내는 acceptance입니다. 사람 승인 전에는 Repair나 정답 확인 목적으로 실행하지 않습니다.

## 실습 자료

- [참가자 가이드](docs/participant-guide.md)
- [전체 시나리오 명세](docs/scenario-spec.md)
- [역할별 MVP 아이디어](docs/role-mvp-ideas.md)
- [데이터 계약](data/DATA_CONTRACT.md)
- [데이터 검증 결과](data/VALIDATION_RESULT.md)
실습 가이드는 대시보드에 내장하거나 참가자 ZIP에 중복 포함하지 않고 별도 웹 도구에서 배포합니다.

진행자 런북과 시연 대본은 제작 원본에만 있으며 참가자 ZIP에는 포함하지 않습니다. 참가자 배포본은 `npm run package:validate`로 범위를 확인하고 `npm run package:zip`으로 생성합니다.

## 데이터와 코드

- `data/journey-60m.json`: 정상 3,600초
- `data/journey-60m.checkout-hold.json`: Checkout hold 3,600초
- `data/journey-60m.shade-fanout.json`: Shade fan-out 3,600초
- `scripts/generate-journey-data.mjs`: 고정 seed generator
- `scripts/validate-journey-data.mjs`: 레코드·시간·임계치·퍼널·trace·안전 경계 validator
- `src/lib/workshopFaults.ts`: 참가자가 Review할 두 최소 결함
- `src/lib/workshopFaults.*.exercise.test.ts`: 사람 승인 뒤 시나리오별 Repair acceptance
- `src/App.tsx`: 대시보드, 고객 여정, 공통 장애 맥락, 증거/trace

## 안전한 완료 기준

공통 Incident Repair 완료는 로컬 데이터 validator, test, build, 대시보드와 변경 범위를 실제로 확인하는 것입니다. Step 0에서 직무별 MVP를 선택한 후속 단계의 최종 목표는 구현·검증한 결과를 Sites에 배포하고 실제 Sites URL에서 확인하는 것입니다. 개인 GitHub Push, Draft PR, Codex Cloud Code Review와 Security Review는 계정·권한·공개 범위를 사람이 확인한 경우에 수행하며, 실행하지 못한 외부 작업은 `미확인` 또는 `remaining_delta`로 남깁니다.

Codex 워크트리를 사용할 폴더에는 먼저 실제 Git 저장소와 최소 한 개의 starter 커밋이 있어야 합니다. 그렇지 않으면 `fatal: invalid reference: HEAD`가 발생합니다. 자세한 안전 절차는 참가자 가이드 10.1을 따릅니다.
