# 15분 Skill 실습 · 읽기 전용 Service Health Review

이 활동은 16:25–16:40에 수행합니다. 프로젝트 반복 작업을 짧은 Skill로 만드는 연습이며 외부 API, 외부 데이터, API key가 필요하지 않습니다.

## 목표

프로젝트 로컬 `.codex/skills/service-health-readonly-review/SKILL.md`를 만들고, `$service-health-readonly-review`가 다음 계약을 따르는지 확인합니다.

- 현재 저장소의 파일만 읽기
- 파일 수정, 명령 실행, 외부 검색 금지
- 서비스 상태 계산 코드와 합성 데이터 흐름 확인
- 실제 파일과 줄을 근거로 findings와 확인할 위험 반환
- 근거가 없으면 추정하지 않고 미확인으로 표시

Skill은 재사용 가능한 작업 지침이지 권한이나 보안 경계가 아닙니다.

## 1 · 생성 Prompt

```text
이 저장소에 프로젝트 로컬 Codex Skill을 하나 만들어 주세요.

경로와 이름:
- .codex/skills/service-health-readonly-review/SKILL.md
- skill name: service-health-readonly-review

목적:
- Service Health Dashboard의 상태 계산 코드, 합성 service/metrics/threshold 데이터 흐름, 테스트 구조를 읽기 전용으로 Review

필수 규칙:
1. SKILL.md에 유효한 name과 description metadata를 둡니다.
2. 현재 프로젝트 파일만 읽고 외부 API, 외부 검색, DB, 인증을 사용하지 않습니다.
3. 파일을 수정하거나 test/build/fixture/Git 명령을 실행하지 않습니다.
4. 실제 file과 line, 관찰 값에 근거한 findings를 한국어로 반환합니다.
5. 근거 없는 원인은 미확인으로 표시합니다.
6. 결과에는 확인한 파일, 데이터 흐름, 위험, 다음 validation 제안만 포함합니다.

먼저 만들 파일과 Skill의 입출력 계약을 짧게 보여 주세요. 확인 후 SKILL.md 하나만 생성하고 내용을 다시 보여 주세요.
```

계획에서 Skill이 제품 코드를 바꾸거나 명령을 실행하지 않는지 확인한 뒤 생성을 승인합니다.

## 2 · 발견과 내용 확인

Codex에서 `/skills`를 사용할 수 있으면 `service-health-readonly-review`가 보이는지 확인합니다. 현재 작업에서 바로 보이지 않으면 파일을 먼저 읽고 프로젝트 또는 새 세션을 다시 연 뒤 확인합니다. 발견을 직접 확인하지 못했으면 활성화됐다고 단정하지 않습니다.

다음 항목을 직접 확인합니다.

- 경로가 `.codex/skills/service-health-readonly-review/SKILL.md`
- name과 description이 목적을 정확히 설명
- 수정·명령 실행·외부 데이터 금지
- `services.json`, `metrics.json`, `thresholds.json`, `calculateHealth.ts`, 테스트를 근거 후보로 안내
- 출력에 file/line evidence와 validation 제안 포함

## 3 · 명시적으로 사용

```text
$service-health-readonly-review

현재 Service Health Dashboard의 상태 계산 데이터 흐름과 테스트 구조를 읽기 전용으로 Review해 주세요. 파일을 수정하거나 명령을 실행하지 말고 실제 파일과 줄을 근거로 findings와 다음 validation 제안만 작성해 주세요.
```

이 활동은 정상 fixture 상태에서 수행해도 됩니다. Checkout 장애의 실제 Review는 장애 재현 뒤 [Prompt 카드](prompt-cards.md)에서 진행합니다.

## 완료 증거

- 생성한 `SKILL.md` 경로와 최종 내용
- `/skills` 또는 새 세션에서 발견을 직접 확인한 결과
- `$service-health-readonly-review`를 명시한 Prompt
- 실제 파일·줄 근거가 있는 읽기 전용 응답
- 제품 파일 변경과 명령 실행이 없었다는 Changes 확인
- 확인하지 못한 발견/로딩 동작은 미확인으로 기록

Skill 파일은 이후 개인 저장소에 올릴지 Diff에서 별도로 판단합니다. 공개 원본에는 Push하지 않습니다.
