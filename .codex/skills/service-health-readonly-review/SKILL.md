---
name: service-health-readonly-review
description: Service Health Dashboard의 서비스 데이터 흐름, 상태 계산 로직, 화면 표시 코드와 테스트를 실제 파일 및 줄 번호에 근거해 수정 없이 검토하는 프로젝트 로컬 읽기 전용 Skill입니다.
---

# Service Health Read-only Review

## 목적

Service Health Dashboard의 소스와 합성 데이터를 읽기 전용으로 조사한다.

다음 흐름을 실제 파일에 근거해 추적한다.

`서비스 목록 → 현재 관측 지표 → 서비스별 임계치 → 상태 계산 함수 → 화면 상태 표시 → 테스트 검증`

이 Skill은 Review 전용이다. 코드를 수정하거나 검증 명령을 실행하지 않는다.

## 입력 범위

프로젝트 내부에 존재하는 다음 자료만 입력으로 사용한다.

- Service Health Dashboard 소스 파일
- 합성 서비스 목록
- 합성 관측 지표
- 서비스별 합성 임계치
- 상태 계산 함수
- 상태 계산 테스트
- 프로젝트의 `README.md`, `START_HERE.md`, `AGENTS.md`
- 필요한 경우 `fixtures/`의 합성 fixture
- 필요한 경우 `expected-outputs/`의 출력 계약

프로젝트 밖의 파일, 외부 API, 외부 검색 결과, 실제 고객 데이터는 사용하지 않는다.

## 필수 조사 순서

1. `AGENTS.md`와 사용자 요청에서 현재 Review 경계를 확인한다.
2. 서비스 목록 파일을 찾아 서비스 ID, 이름, 선언 상태를 확인한다.
3. 현재 관측 지표 파일을 찾아 latency, error rate, availability, 관측 시각을 확인한다.
4. 임계치 파일을 찾아 서비스별 latency와 error-rate 기준을 확인한다.
5. 서비스 ID를 기준으로 서비스, 지표, 임계치가 어디에서 결합되는지 추적한다.
6. 상태 계산 함수의 입력 타입과 실제 분기 순서를 확인한다.
7. 문서에 정의된 상태 규칙과 현재 구현을 비교한다.
8. 계산 결과가 요약, Incident 배너, 서비스 카드에 표시되는 경로를 추적한다.
9. 기존 테스트가 입력과 기대값을 구성하는 방식을 확인한다.
10. 현재 테스트가 검증하는 경우와 검증하지 않는 경우를 구분한다.

## 읽기 전용 제약

다음 작업은 절대 수행하지 않는다.

- 제품 코드 수정
- 테스트 코드 수정
- 합성 데이터 또는 threshold 수정
- fixture 파일 수정
- `.codex` 상태 또는 Hook 상태 변경
- `npm test` 실행
- `npm run build` 실행
- `npm run dev` 실행
- `npm run incident:trigger` 실행
- `npm run incident:reset` 실행
- 기타 fixture 전환 명령 실행
- Git status, diff, add, commit, push, pull을 포함한 모든 Git 명령 실행
- 외부 API 호출
- 웹 검색
- 외부 저장소 조회
- 실제 고객, 직원, 계정 또는 운영 데이터 사용

파일을 읽는 데 필요한 읽기 전용 기능만 사용한다. 명령 실행이 필요하다고 판단되더라도 직접 실행하지 않고 후속 검증 제안에만 기록한다.

## 안전 경계

- 모든 `DEMO-*` 서비스와 지표는 교육용 합성 데이터로 취급한다.
- 실제 회사 서비스, 실제 고객, 실제 장애 또는 운영 성능으로 해석하지 않는다.
- 개인정보, 내부 URL, API key, token, 비밀번호, private key, 실계정을 요청하거나 출력하지 않는다.
- 프로젝트에 없는 정보는 추측하지 않는다.
- 파일에서 직접 확인하지 못한 내용은 `미확인`으로 표시한다.
- 문서의 요구사항과 현재 코드의 실제 동작을 별도로 기술한다.
- 테스트·빌드·UI 결과는 실행 증거가 없으면 통과했다고 표시하지 않는다.

## 줄 번호 규칙

- 모든 finding에는 저장소 루트 기준 상대 파일 경로를 포함한다.
- 줄 번호는 실제 파일을 읽어 확인한 1-based 줄 번호를 사용한다.
- 파일 전체를 막연하게 가리키지 않고 가장 좁은 관련 줄을 지정한다.
- 여러 줄이 필요하면 `start_line`과 `end_line`을 기록한다.
- 줄 번호를 확인할 수 없으면 임의로 만들지 않고 `미확인`으로 표시한다.

## Finding 분류

finding은 다음 유형 중 하나를 사용한다.

- `data_flow`
- `health_logic`
- `missing_data`
- `ui_rendering`
- `test_coverage`
- `safety_boundary`
- `validation_gap`

심각도는 다음 중 하나를 사용한다.

- `high`: 상태 오판, 안전 경계 위반 또는 핵심 실습 흐름 차단 가능
- `medium`: 테스트 누락, 오류 처리 부족 또는 검증 공백
- `low`: 문서 불일치, 유지보수성 또는 설명 개선 사항
- `info`: 정상 데이터 흐름이나 확인된 계약 설명

## 출력 형식

다음 순서로 한국어 결과를 반환한다.

### 1. Review 범위

- 실제로 읽은 파일
- 읽지 않았거나 존재하지 않아 확인하지 못한 파일
- 실행하지 않은 명령

### 2. 데이터 흐름

다음 연결을 실제 파일과 줄 번호로 설명한다.

`services → metrics → thresholds → HealthInput → calculateHealth → summary/incident/card`

### 3. Findings

각 finding은 다음 필드를 포함한다.

```json
{
  "issue_type": "health_logic",
  "severity": "high",
  "file": "src/lib/calculateHealth.ts",
  "start_line": 12,
  "end_line": 13,
  "evidence": "실제 코드에서 확인한 내용",
  "description": "현재 동작과 위험",
  "expected_rule": "AGENTS.md 또는 테스트에서 확인한 기대 규칙",
  "suggested_fix_direction": "수정 코드가 아닌 최소 수정 방향",
  "human_review_required": true
}
```

확인된 문제가 없다면 빈 배열을 사용하고 문제를 만들어내지 않는다.

### 4. 확인한 위험

최소한 다음 항목을 구분한다.

- 상태 오판 위험
- 데이터 누락 처리 위험
- 정상 서비스 회귀 위험
- Incident 배너와 카드 표시 불일치 위험
- 테스트가 다루지 않는 경계 조건
- 합성 데이터 및 외부 작업 안전 경계

### 5. 미확인 항목

실행 증거가 필요한 항목은 다음처럼 표시한다.

- 테스트 결과: 미확인
- 프로덕션 빌드 결과: 미확인
- 실제 브라우저 화면: 미확인
- Hook end-to-end 동작: 미확인
- 외부 GitHub 또는 Sites 상태: 미확인

### 6. 이후 검증 명령 제안

명령은 실행하지 않고 제안만 한다.

기본 제안 후보:

```bash
npm test
npm run build
npm run dev
```

fixture 전환이 필요한 검증은 사람 승인 이후 단계임을 명시한다.

```bash
npm run incident:trigger
npm test
npm run incident:reset
```

Git 관련 명령은 이 Skill의 검증 제안에 포함하지 않는다.

### 7. 사람 승인 상태

마지막에 다음을 명시한다.

- 제품 코드 변경: 수행하지 않음
- 테스트·빌드·fixture 전환: 수행하지 않음
- 외부 작업: 수행하지 않음
- Repair 시작 여부: 사람 승인 대기
