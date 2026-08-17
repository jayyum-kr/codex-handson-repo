# 역할별 후속 MVP · 한 역할, 한 결과물

## 1. 최초 구상에서 유지할 범위

공통 Incident Repair를 마친 뒤 모든 페르소나의 요구를 한 화면에 합치지 않는다. 참가자는 자기 역할을 먼저 고르고, 30~45분 안에 확인 가능한 결과물 하나만 만든다.

직무 선택은 별도 웹 가이드의 Step 0에서 수행한다. 이 문서는 웹 가이드가 선택 직무에 맞는 아이디어와 프롬프트만 노출할 수 있도록 직무별 내용을 분리한다. 모든 직무의 최종 목표는 구현·검증한 MVP를 Sites에 배포하고 실제 Sites URL에서 확인하는 것이다.

- 개발자: Codex Cloud Code Review를 사용하거나 현재 대시보드·시스템 모니터링의 개선점 하나를 구현해 배포한다.
- 데이터 분석가: 제공된 3개 합성 데이터셋을 분석하는 대시보드 하나를 만들어 Site로 배포한다.
- 기획자: 고객 여정에서 AI 자동화가 도움을 줄 지점과 사용자 안내·운영 정책을 구체화한다.
- PM: 시스템 연결성을 바탕으로 AI·Codex·API 자동화의 제품 운영 방식과 이후 로드맵을 정한다.

## 2. 공통 데이터 경계

현재 사용할 수 있는 소스는 정상 기준선과 두 장애 profile을 포함한 각 3,600초 합성 데이터, 캠페인·채널·source, 서비스 p95·error·포화·queue·hold, 퍼널, `correlationId` 기반 대표 trace, Review·승인·검증 결과다.

실제 고객·직원·주문·결제·재고·광고 계정 자료는 넣지 않는다. 외부 전송, 공개 배포, 캠페인 중단, 재고 해제, PR·Review 요청은 해당 범위와 권한을 사람이 승인한 경우에만 수행한다. 확인하지 못한 결과는 `remaining_delta`로 남긴다.

## 3. 개발자 MVP

핵심 질문은 “어떤 코드가 최초 이상과 회복을 만들었고, 가장 작은 안전한 수정은 무엇인가?”다.

- Codex Code Review에서 다시 볼 코드 경계와 실제 finding
- 단위·통합·UI acceptance 및 baseline 회귀
- 현재 장애에 직접 필요한 idempotency, backpressure, retry budget, reconciliation 중 하나
- SLO와 로그·trace 필드
- 현재 합성 데이터로 가능한 수정과 운영 데이터·권한이 필요한 확장 구분
- 사람 승인 지점, 변경 파일, 검증 명령, `remaining_delta`

MVP는 다음 중 하나만 선택한다.

1. 개인 저장소의 Draft PR에서 실제 Codex Review와 checks 결과를 확인한다.
2. 원인·영향 노드 또는 resilience acceptance를 대시보드에 구현하고 사용할 수 있는 배포 대상에서 확인한다.

프롬프트:

> 이 실습의 합성 고객 여정 데이터, Review finding, 승인된 Repair와 검증 결과를 바탕으로 제 직무인 개발자 관점에서 추가 개선·개발할 수 있는 부분을 알려 주세요. 30~45분 안에 구현할 후보 2~3개를 제시하고, 제가 하나를 선택하면 코드 파일, acceptance, SLO·로그·trace 필드, 사람 승인 지점과 remaining_delta를 구체화해 주세요. 승인 후 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 핵심 화면과 장애 전후 동작을 확인해 주세요.

## 4. 데이터 분석가 MVP

핵심 질문은 “어떤 유입과 시스템 이상이 고객 퍼널에 얼마나 영향을 주었는가?”다.

- campaign·channel·source별 arrivals와 funnel
- Catalog·Shade·Checkout·Payment·Inventory의 p95와 error
- retry fan-out, DB pool, timeout unknown, stale hold, `availableUnits`, false sold-out
- incident 전후 10초·30초·peak·recovery 비교
- `correlationId` 기반 대표 trace
- baseline 대비 영향량, lead/lag, 분석 가설
- 개인정보·외부 전송 검토, 추가 데이터 확장, `remaining_delta`

MVP 결과물은 위 항목을 모두 한 화면에 쌓는 종합 관제판이 아니라, 가장 중요한 분석 질문 하나에 답하는 Site 대시보드다.

프롬프트:

> 이 실습의 세 개 3,600초 합성 데이터셋을 바탕으로 제 직무인 데이터 분석가 관점에서 추가 분석·개발할 수 있는 부분을 알려 주세요. 가장 가치 있는 분석 질문 후보 2~3개를 제시하고, 제가 하나를 선택하면 지표, segment, 전후 비교, correlationId 대표 trace, 데이터 품질 검사와 remaining_delta를 구체화해 주세요. 승인 후 분석 대시보드를 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 필터·지표·시간축을 확인해 주세요.

## 5. 기획자 MVP

핵심 질문은 “고객이 어느 단계에서 무엇을 경험하며, AI가 어떤 안내와 운영 판단을 보조해야 하는가?”다.

- 추천 지연, 결제 결과 미확인, 합성 품절을 고객 여정 문장으로 정리
- 어떤 조건에서 fallback·재시도 안내·다음 업데이트를 보여줄지 정의
- AI가 상황을 요약·초안 작성할 범위와 사람이 승인할 정책 구분
- 실제 개인정보 없이 합성 상태와 mock 안내만으로 prototype 구성

MVP 결과물은 고객 영향 단계 하나에 대한 안내·fallback 정책 prototype이다. 기술 지표 전체나 PM 로드맵을 함께 넣지 않는다.

프롬프트:

> 이 실습의 합성 고객 여정과 장애 증거를 바탕으로 제 직무인 기획자 관점에서 추가 개선·개발할 수 있는 부분을 알려 주세요. 고객 영향 단계와 사용자 안내·fallback 정책 후보 2~3개를 제시하고, 제가 하나를 선택하면 화면 흐름, 조건, 문구, AI 보조 범위, 사람 승인 지점과 remaining_delta를 구체화해 주세요. 승인 후 prototype을 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 고객 여정과 안내 조건을 확인해 주세요.

## 6. PM MVP

핵심 질문은 “어떤 고객 영향에서 어떤 제품 결정을 내리고, AI·Codex·API를 어디까지 운영화할 것인가?”다.

- 캠페인 유입에서 결제·재고까지 고객 영향 지도
- 두 장애 상황의 비즈니스 영향 차이
- campaign pause, recommendation fallback, checkout queue, reservation release의 의사결정 기준
- AI가 제안할 일과 사람이 승인할 일
- Codex Review → Human gate → Repair → Validate의 제품 운영화
- KPI, guardrail, rollback, 감사 로그
- 현재 합성 데이터 검증과 추가 데이터·조직 권한이 필요한 확장
- 개인정보·보안·외부 전송 경계와 `remaining_delta`

MVP 결과물은 의사결정 규칙 하나와 이후 로드맵이다. 데이터 분석 화면이나 개발자 acceptance를 PM 화면에 다시 구현하지 않는다.

프롬프트:

> 이 실습의 합성 고객 여정, 장애 영향과 검증 결과를 바탕으로 제 직무인 PM 관점에서 추가 개선·개발할 수 있는 부분을 알려 주세요. AI·Codex·API 자동화와 제품 운영 후보 2~3개를 제시하고, 제가 하나를 선택하면 의사결정 기준, KPI, guardrail, rollback, 감사 로그, 사람 승인 지점과 remaining_delta를 구체화해 주세요. 승인 후 MVP를 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 의사결정 흐름과 핵심 KPI를 확인해 주세요.

## 7. 선택 방법

1. 역할 하나를 고른다.
2. 그 역할의 핵심 질문 하나를 고른다.
3. 현재 합성 데이터로 증명 가능한 최소 결과물을 정한다.
4. 실제 수정 파일, 검증 방법, 사람 승인 지점, 배포 대상을 적는다.
5. 실행하지 않은 외부 작업과 추가 데이터 요구를 `remaining_delta`로 남긴다.
6. 최종 결과를 Sites에 배포하고 실제 Sites URL에서 핵심 화면과 상호작용을 확인한다.

역할 간 후보를 한꺼번에 비교하거나 모든 페르소나의 요구를 하나의 MVP에 합치지 않는다.
