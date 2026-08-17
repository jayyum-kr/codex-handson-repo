# Participant Guide · Beauty Customer Journey Incident Lab

## 0. 실습 목표

이 실습은 장애 이름을 맞히는 퀴즈가 아니다. 참가자는 어떤 장애가 재생됐는지 먼저 고르지 않고, 항상 같은 흐름을 사용한다.

```text
Observe → Snapshot → Review → Human gate → Repair → Validate → Reset
```

화면의 캠페인, 세션, 상품, 주문, 결제, 재고와 성능 값은 모두 `DEMO-*` 합성 데이터다. 실제 고객·운영 데이터를 나타내지 않는다.

참가자가 장애 종류에 따라 바꾸는 명령은 없다.

```bash
npm run incident:snapshot
npm run incident:validate
```

장애 식별과 acceptance 선택은 프로젝트가 내부에서 처리한다.

## 0.1 최초 설치

배포 ZIP을 압축 해제한 뒤 `advanced-customer-journey-lab` 폴더에서 Node.js 20.19 이상을 확인하고, 동봉된 lockfile로 의존성을 설치한다. 부모 프로젝트의 `node_modules`는 사용하지 않는다.

```bash
node --version
npm ci
```

설치가 실패하면 다른 상위 폴더에서 실행하지 말고 현재 폴더의 `package.json`, `package-lock.json`, Node.js 버전과 첫 오류를 진행자에게 전달한다.

## 1. 고객 여정 읽기

```text
Campaign CMS
  → Web Traffic
  → Storefront
  → Product Catalog / DB
  → Shade Finder
  → Cart / Checkout API
      ├─→ Payment API
      └─→ Inventory Reservation
```

Shade Finder는 합성 선호와 후보 상품을 구매 가능한 shade SKU로 연결하는 추천 계층이며 결제를 수행하지 않는다.

Checkout은 주문 의도, 결제 승인, 임시 재고 hold를 조정한다. 결제 timeout은 즉시 실패 확정이 아니라 결과 미확인 상태일 수 있으므로 reconcile 뒤 hold를 commit 또는 release해야 한다.

## 2. 정상 기준선

`advanced-customer-journey-lab/package.json`을 확인한 뒤 아래 명령을 순서대로 실행한다.

```bash
npm run data:validate
npm test
npm run build
```

개발 서버가 이미 실행 중이면 그대로 사용한다. 화면 확인에 필요하면서 실행 중이 아닐 때만 별도 터미널에서 실행한다.

```bash
npm run dev
```

터미널이 출력한 실제 URL을 사용한다. 기본 포트가 사용 중이면 다른 포트가 선택될 수 있다.

정상 화면에서 확인할 것:

- 8개 고객 여정 노드가 `Operational`
- Incident 배너 없음
- 1초 단위 playback 증가
- 합성 campaign tag와 `DEMO-*` trace 식별자
- Checkout, Catalog 추세와 퍼널 지표

## 3. 코드와 데이터 흐름 Review 준비

다음 Prompt를 그대로 사용한다.

```text
Customer Journey Dashboard의 Campaign CMS → Web Traffic → Storefront → Product Catalog → Shade Finder → Cart / Checkout → Payment API → Inventory Reservation 데이터 흐름을 실제 파일과 필드로 추적해 주세요.

서비스 목록, 합성 record, threshold, 상태 계산 함수, 카드와 Incident 배너 렌더링 위치를 실제 파일명과 줄 번호로 정리하고 확인되지 않은 연결은 미확인으로 표시해 주세요.

이 단계에서는 조사 결과만 작성해 주세요.
```

이 단계의 목적은 정답을 미리 보는 것이 아니라 다음 증거를 읽을 준비를 하는 것이다.

- 서비스별 입력·출력 필드
- 상태 계산 입력과 threshold
- trace의 `sessionId`, `correlationId`, `productId`, `orderIntentId`, `reservationId`
- 카드, 추세, 퍼널, Incident 배너의 화면 코드

## 4. 숨은 장애와 자동 스냅샷

Dashboard에서 `실습용 장애 발생`을 한 번 누른다. 참가자 화면에는 장애 선택기가 없으며 장애 이름을 입력하지 않는다.

지표가 변하도록 잠시 재생한 뒤 다음 Prompt를 사용한다.

```text
현재 Dashboard에서 숨은 장애를 한 번 트리거했습니다.

장애 종류를 제가 선택하거나 입력하지 않도록 npm run incident:snapshot을 실행해 현재 합성 런타임 증거를 자동 수집해 주세요.

출력된 first_abnormal_signal, affected_services, service_deltas, funnel_deltas, trace_events를 그대로 보여 주세요. 아직 원인은 확정하지 말고 스냅샷 수집 결과와 수집되지 않은 항목만 구분해 주세요.
```

명령은 실행 중인 로컬 Dashboard가 기록한 `.lab-runtime/current-incident.json`을 읽는다. 이 파일은 Git 추적 대상이 아니다.

```bash
npm run incident:snapshot
```

스냅샷의 `incident_run_id`는 증거 묶음을 식별하는 값이다. 프롬프트나 테스트를 선택하는 입력으로 사용하지 않는다.

## 5. 공통 Codex Review

바로 앞의 자동 스냅샷이 같은 대화에 있는 상태에서 다음 Prompt를 사용한다.

```text
바로 앞에서 npm run incident:snapshot으로 수집한 증거를 기반으로 읽기 전용 Review를 진행해 주세요.

장애 이름을 입력으로 받지 말고 최초 이상 신호, 전파 순서, 퍼널 영향과 실제 코드 경로를 대조해 원인 후보를 좁혀 주세요.

finding마다 다음을 포함해 주세요.
- issue_type
- severity
- file
- line
- evidence
- confirmed_fact
- hypothesis
- description
- suggested_fix_direction

proposed_validation과 human_review_required도 작성해 주세요. 지금은 Review 결과와 최소 수정 계획까지만 제시해 주세요.
```

Review 품질 기준:

- 빨간 카드가 곧 root cause라고 단정하지 않는다.
- 최초 이상 신호와 downstream 고객 영향을 분리한다.
- 실제 파일과 줄 번호를 사용한다.
- 확정 사실과 가설을 구분한다.
- fixture 값이나 threshold를 정답에 맞춰 바꾸는 방향은 제안하지 않는다.

## 6. 사람 승인

Review finding을 사람이 확인한다.

```text
방금 Review finding을 사람이 검토할 수 있도록 승인 후보를 정리해 주세요.

최초 원인 후보, 승인할 파일, 기대 동작, 필수 회귀, 공통 검증 명령 npm run incident:validate, 중단 조건을 한 화면 분량으로 작성하고 아직 수정은 시작하지 마세요.

마지막에 사람이 승인 또는 반려할 수 있는 문장을 제시해 주세요.
```

승인 체크:

- [ ] 파일·줄·증거가 실제 코드와 맞음
- [ ] root cause 후보와 downstream 증상을 구분함
- [ ] 수정 범위가 원인 코드와 관련 테스트로 제한됨
- [ ] fixture와 threshold를 억지로 변경하지 않음
- [ ] baseline 회귀와 활성 장애 acceptance가 검증 계획에 포함됨
- [ ] 중단 조건과 remaining_delta 기준이 있음

## 7. 승인된 Repair와 단일 Validate

승인 뒤 같은 대화에서 다음 Prompt를 사용한다. 장애 종류를 붙여 넣거나 테스트 필터를 고르지 않는다.

```text
바로 앞 대화에서 사람이 승인한 Repair 범위만 최소 수정해 주세요.

수정 뒤에는 장애 종류나 테스트 이름을 제가 선택하지 않도록 npm run incident:validate 하나를 실행해 active acceptance, 합성 데이터, baseline 회귀, production build를 검증해 주세요.

통과 후 현재 Dashboard에서 Reset → 실습용 장애 발생을 같은 순서로 수행하고 npm run incident:snapshot으로 수정 전후를 비교해 주세요.

마지막 Reset 뒤 스냅샷이 healthy인지 확인하고, 실제 결과·변경 파일·remaining_delta를 정리해 주세요. 직접 확인하지 못한 항목은 완료로 표시하지 마세요.
```

참가자가 실행하는 검증 명령은 하나다.

```bash
npm run incident:validate
```

명령 내부 순서:

```text
로컬 runtime state 확인
  → 활성 장애 acceptance 하나 자동 선택
  → 합성 데이터 검증
  → baseline 단위 테스트
  → production build
  → 현재 Dashboard의 runtime recovery 확인
```

실패하면 첫 실패 stage와 `remaining_delta`를 Review로 되돌린다. A/B 이름이나 `-t` 필터를 참가자가 선택하지 않는다.

## 8. 동일 조건 재현과 Reset

`incident:validate` 뒤 Dashboard에서 다음을 수행한다.

1. `Reset`
2. 같은 seed에서 `실습용 장애 발생`
3. `npm run incident:snapshot`
4. 수정 전과 동일한 필드 비교
5. 마지막 `Reset`
6. `npm run incident:snapshot`이 `healthy_baseline`인지 확인

같은 seed는 같은 숨은 장애를 재현하지만 참가자는 그 장애에 맞는 별도 프롬프트를 선택하지 않는다.

완료 결과 형식:

```json
{
  "overall_passed": false,
  "incident_run_id": null,
  "stages": {
    "active_acceptance": "passed | failed | not_run",
    "synthetic_data": "passed | failed | not_run",
    "baseline_regression": "passed | failed | not_run",
    "production_build": "passed | failed | not_run",
    "runtime_recovery": "passed | failed | not_observed"
  },
  "changed_files": [],
  "remaining_delta": []
}
```

## 9. 역할별 MVP

외부 웹 가이드의 Step 0에서 선택한 직무를 이 단계까지 유지한다. 공통 Incident Repair를 마치면 선택 직무에 해당하는 아이디어와 프롬프트만 사용하고, 실제로 눈으로 확인할 수 있는 MVP 하나를 고른다. 모든 역할의 요구를 한 화면에 합치지 않는다.

### 개발자

- Codex Cloud Code Review와 실제 checks를 확인하거나
- 대시보드·시스템 모니터링 개선점 하나를 구현해 배포

```text
이 실습의 합성 고객 여정 데이터, Review finding, 승인된 Repair와 검증 결과를 바탕으로 제 직무인 개발자 관점에서 추가 개선·개발할 수 있는 부분을 알려 주세요. 30~45분 안에 구현할 후보 2~3개를 제시하고, 제가 하나를 선택하면 코드 파일, acceptance, SLO·로그·trace 필드, 사람 승인 지점과 remaining_delta를 구체화해 주세요. 승인 후 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 핵심 화면과 장애 전후 동작을 확인해 주세요.
```

### 데이터 분석가

- 3개 3,600초 합성 데이터의 캠페인 유입→구매 퍼널 분석
- p95, error, queue/hold와 전환율의 시간 지연을 질문 하나로 좁힌 Site 대시보드

```text
이 실습의 세 개 3,600초 합성 데이터셋을 바탕으로 제 직무인 데이터 분석가 관점에서 추가 분석·개발할 수 있는 부분을 알려 주세요. 가장 가치 있는 분석 질문 후보 2~3개를 제시하고, 제가 하나를 선택하면 지표, segment, 전후 비교, correlationId 대표 trace, 데이터 품질 검사와 remaining_delta를 구체화해 주세요. 승인 후 분석 대시보드를 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 필터·지표·시간축을 확인해 주세요.
```

### 기획자

- 고객 영향 단계 하나의 안내·fallback 정책
- AI가 보조할 내용과 사람이 승인할 운영 정책 구분

```text
이 실습의 합성 고객 여정과 장애 증거를 바탕으로 제 직무인 기획자 관점에서 추가 개선·개발할 수 있는 부분을 알려 주세요. 고객 영향 단계와 사용자 안내·fallback 정책 후보 2~3개를 제시하고, 제가 하나를 선택하면 화면 흐름, 조건, 문구, AI 보조 범위, 사람 승인 지점과 remaining_delta를 구체화해 주세요. 승인 후 prototype을 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 고객 여정과 안내 조건을 확인해 주세요.
```

### PM

- 고객 여정과 시스템 연결성에 따른 제품 의사결정 기준
- AI·Codex·API 자동화 운영 방식과 이후 로드맵

```text
이 실습의 합성 고객 여정, 장애 영향과 검증 결과를 바탕으로 제 직무인 PM 관점에서 추가 개선·개발할 수 있는 부분을 알려 주세요. AI·Codex·API 자동화와 제품 운영 후보 2~3개를 제시하고, 제가 하나를 선택하면 의사결정 기준, KPI, guardrail, rollback, 감사 로그, 사람 승인 지점과 remaining_delta를 구체화해 주세요. 승인 후 MVP를 구현·검증하고 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 의사결정 흐름과 핵심 KPI를 확인해 주세요.
```

직무별 문구를 추가로 수정하고 싶다면 다음 공통 Prompt를 사용한다.

```text
Step 0에서 선택한 제 직무는 [직무]입니다. 이번 숨은 장애의 실제 증거와 검증 결과를 바탕으로 제 직무에서 추가 개선·개발할 수 있는 MVP 후보 2~3개를 제안해 주세요.

다른 직무의 요구를 섞지 말고, 현재 합성 데이터로 가능한 범위에서 제가 하나를 선택할 수 있도록 가치, 구현 범위, 필요한 데이터와 검증 방법을 비교해 주세요. 제가 선택하기 전에는 구현하지 마세요.

사람이 범위를 승인하면 실제 수정 파일, 테스트, 성공 조건, 사람 승인 지점과 remaining_delta를 정리해 구현·검증하고, 최종 결과를 Sites에 배포한 뒤 실제 Sites URL에서 핵심 화면과 상호작용을 확인해 주세요.
```

## 10. 실제 배포와 선택 GitHub 심화

MVP는 localhost에서 끝내지 않고 Sites에 실제 배포한다. Sites URL에서 다음을 직접 확인한다.

- 초기 로딩과 주요 카드
- 합성 데이터 표기
- 시간축 또는 핵심 지표
- 실습용 장애 발생과 Reset
- 작은 화면에서 핵심 내용이 잘리지 않는지

GitHub 심화를 승인한 경우에는 현재 Git root, branch, remote와 인증을 먼저 확인한 뒤 참가자 소유 저장소에 Draft PR을 만든다. PR에는 자동 수집한 runtime evidence, 변경 파일, 실제 test/build 결과, 배포 URL과 remaining_delta를 포함한다.

선택 가능한 후속 단계:

1. Draft PR 생성
2. GitHub Actions 확인
3. `@codex review` 요청
4. Codex Cloud Code Review 결과 확인
5. 사용 가능한 경우 Security Review 확인
6. 사람이 결과를 검토한 뒤 Ready 또는 후속 수정 결정

자동 Merge는 실습 목표가 아니다. 중요한 것은 실제 URL, 실제 PR, 실제 리뷰 상태를 확인하고 수행한 것과 수행하지 못한 것을 구분하는 것이다.

## 11. Codex 워크트리용 Git 기준 커밋

Codex의 새 워크트리는 `HEAD`가 실제 커밋을 가리켜야 한다. Git 저장소가 아니거나 첫 커밋이 없는 폴더에서는 다음 오류가 발생한다.

```text
fatal: invalid reference: HEAD
```

참가자용 starter는 최소 한 개의 안전한 기준 커밋을 가진 저장소로 제공하는 것이 가장 단순하다. ZIP 폴더를 직접 초기화할 때는 실제 프로젝트 루트만 대상으로 하고 상위 날짜 폴더나 여러 프로젝트가 섞인 디렉터리를 저장소로 만들지 않는다.

```bash
cd <실제-프로젝트-루트>
git init
git status --short
# 사람이 확인한 starter 파일만 Stage
git add -- package.json src data docs
git commit -m "chore: initialize workshop starter"
```

그 뒤 `git rev-parse --verify HEAD`가 성공하는 저장소에서 새 워크트리를 만든다.
