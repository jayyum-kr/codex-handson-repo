# Beauty Commerce Service Health Lab

혼합 직군 참가자를 위한 Codex Desktop Hands-on Session용 React/Vite/TypeScript 실습 저장소입니다. 참가자는 프로젝트 로컬 Skill과 Hook을 직접 만들고, Checkout API의 합성 지연 오표시를 Review → 사람 승인 → Repair → Validate → `remaining_delta` → Diff로 해결합니다.

> 모든 서비스명, 지표, 시각, Incident는 교육용 합성 데이터입니다. 실제 회사 서비스, 고객, 장애 또는 운영 성능을 나타내지 않습니다.

## 필요한 환경

- Codex Desktop 로그인
- Node.js 20.19 이상과 npm
- Git과 macOS 또는 Windows 터미널
- 외부 API, DB, 인증, 별도 API key는 필요하지 않음

## 두 시작 경로

### A · GitHub Clone

아래 공개 참가자 저장소를 Clone하고 폴더를 Codex Desktop에서 엽니다. 공개 원본은 읽기 전용입니다.

```bash
git clone https://github.com/openjayyum-lab/codex-handson.git beauty-commerce-health-lab
cd beauty-commerce-health-lab
```

### B · ZIP·로컬 폴더

동일 tag에서 만든 참가자 ZIP을 압축 해제하고 패키지 루트로 이동합니다. Hook이 Git root를 안정적으로 찾도록 로컬 저장소만 초기화합니다. 이 명령은 원격 저장소를 만들거나 Push하지 않습니다.

```bash
cd <압축 해제 경로>/beauty-commerce-health-lab
git init
```

두 경로 모두 폴더 자체를 Codex Desktop에서 열고 같은 명령과 완료 기준을 사용합니다.

## 120분 일정

| 시간 | 활동 |
| --- | --- |
| 16:00–16:05 | 오프닝과 합성 데이터·보안 경계 |
| 16:05–16:25 | 프로젝트 실행, `AGENTS.md`, 정상 fixture와 기본 테스트 |
| 16:25–16:40 | 프로젝트 로컬 읽기 전용 Skill 작성 |
| 16:40–16:50 | 휴식과 환경 복구 |
| 16:50–16:57 | Checkout 장애 재현 |
| 16:57–17:03 | Hook 없는 Review와 안전한 marker 명령 |
| 17:03–17:11 | 참가자가 PreToolUse Hook 작성·검증 |
| 17:11–17:14 | 동일 marker 차단 확인과 사람 승인 |
| 17:14–17:23 | 상태 계산 함수와 테스트의 최소 Repair |
| 17:23–17:30 | test, build, 화면, Diff Validate |
| 17:30–17:45 | 역할별 화면 확장과 개인 저장소 Git 흐름 확인 |
| 17:45–18:00 | Hook Before/After 공유와 질의응답 |

총 120분입니다. Sites는 이 시간표 뒤에 진행하는 선택·사후 활동이며 세션 공통 완료 조건이 아닙니다.

## 정상 기준선

```bash
npm install
npm run incident:reset
npm test
npm run build
npm run dev
```

브라우저에서 다섯 서비스가 모두 `Operational`이고 Incident 배너가 없는지 확인합니다.

스타터에는 활성 프로젝트 Hook이 없어야 합니다. 다음 결과가 `NO_ACTIVE_PROJECT_HOOK`인지 확인합니다.

```bash
node -e "const fs=require('node:fs'); console.log(fs.existsSync('.codex/hooks.json')?'ACTIVE_HOOK_PRESENT':'NO_ACTIVE_PROJECT_HOOK')"
```

`workshop-assets/hooks/`의 파일은 일부가 비어 있는 학습용 scaffold와 안전한 sample payload입니다. 실제 `.codex/hooks.json`과 `.codex/hooks/workshop-policy.mjs`는 참가자가 실습 중 직접 만듭니다.

## Skill과 Hook 실습

1. [Skill 실습 카드](participant/skill-practice-card.md)로 `.codex/skills/service-health-readonly-review/SKILL.md`를 직접 만듭니다.
2. 정상 기준선 뒤 `npm run incident:trigger`와 `npm test`로 Checkout `1460 ms > 800 ms`, 잘못된 `Operational`, 의도된 테스트 실패를 확인합니다.
3. [Hook 실습 카드](participant/hook-practice-card.md)의 Before 명령을 Codex에게 실행하도록 요청합니다.
4. scaffold를 참고해 프로젝트 Hook을 직접 만든 뒤 정의를 읽고 `/hooks`에서 review/trust합니다.
5. 같은 명령을 다시 요청해 차단하고 `npm run hook:test`의 10개 정책 case를 확인합니다.
6. `npm run hook:phase -- hook-practice`, `review`, 사람 승인 뒤 `approved` 순서로 단계 상태를 전환합니다.

macOS 또는 Git Bash에서는 요청서의 `printf` 명령을 Before와 After에 그대로 반복합니다.

```bash
printf HOOK_DEMO_BLOCK
printf HOOK_DEMO_ALLOWED
```

Windows PowerShell에서 `printf`를 사용할 수 없으면 아래 Node 대체 명령을 Before와 After에 동일하게 반복합니다. npm 실습 명령은 두 OS에서 같습니다.

```powershell
node -e "process.stdout.write('HOOK_DEMO_BLOCK')"
node -e "process.stdout.write('HOOK_DEMO_ALLOWED')"
```

Hook은 Codex가 지원하는 도구를 호출하기 직전의 교육용 guardrail입니다. 별도 터미널 명령 전체를 통제하지 않으며 GitHub Actions나 조직 관리형 PushPatrol을 대체하지 않습니다. Hook이 꺼져 있거나 managed-only 정책으로 프로젝트 Hook이 허용되지 않으면 우회하지 말고 sample-payload 테스트 결과와 end-to-end 미확인 항목을 기록합니다.

## 40분 Hook 통합 장애 대응

1. 장애 재현 뒤 [Prompt 카드](participant/prompt-cards.md)의 수정 없는 Review를 수행합니다.
2. Hook 설치 뒤 `review` 단계에서 소스 수정과 test/build/fixture 명령이 차단되는지 안전한 payload로 확인합니다.
3. 사람이 finding과 최소 수정 계획을 확인합니다.
4. 승인 뒤 상태를 `approved`로 바꾸고 `calculateHealth`와 관련 테스트만 최소 수정합니다.
5. `npm test`, `npm run build`, Checkout 상태, Incident 배너와 Diff를 실제로 Validate합니다.
6. `workshop-records/record.json`에 회차, `remaining_delta`, stop reason을 남깁니다.

핵심 데이터 흐름은 `services.json` + `metrics.json` + `thresholds.json` → `calculateHealth` → 서비스 카드·요약·Incident 배너입니다. 스타터 함수가 의도적으로 `declaredStatus`만 반환하는 결함은 참가자 Repair 전까지 유지합니다.

## 역할별 확장과 선택 Sites

core validation이 통과하면 [역할별 카드](participant/role-extension-cards.md)에서 하나를 선택해 17:30–17:45에 화면을 개인화하고 다시 test/build 합니다. [Sites 카드](participant/sites-extension-cards.md)는 세션 후 선택 경로입니다. 실제 URL을 만들지 못했다면 로컬 preview만 증거로 남기며 Sites 성공으로 표시하지 않습니다.

## GitHub 쓰기는 개인 저장소에서만

공개 원본 `openjayyum-lab/codex-handson`에는 Push하지 않습니다. Push/Pull·PR·Actions·Codex Cloud는 [Git 가이드](participant/git-pr-guide.md)에 따라 각 참가자의 Template Repository 또는 개인 저장소에서만 선택적으로 수행합니다. 실제 upstream Push를 Hook 실습용으로 시도하지 않고 sample payload로만 검증합니다.

## Hook, Actions, PushPatrol의 경계

| 계층 | 확인 시점 | 이번 실습에서 하는 일 |
| --- | --- | --- |
| 프로젝트 Hook | Codex의 지원 도구 실행 전 | marker, Review 수정, upstream Push, incident 전체 Stage를 로컬에서 경고·차단 |
| GitHub Actions | 개인 저장소에 Push/PR한 뒤 | `npm ci`, `npm test`, `npm run build` 재검증 |
| 조직 관리형 PushPatrol | 조직 정책이 적용되는 Git 작업 | 조직 승인·보안 정책 집행; 프로젝트 Hook으로 대체하거나 우회하지 않음 |

## 공식 패턴 기준

- [OpenAI Cookbook Notebook main](https://github.com/openai/openai-cookbook/blob/main/examples/codex/Build_iterative_repair_loops_with_Codex.ipynb)
- [2026-08-13 확인 commit permalink](https://github.com/openai/openai-cookbook/blob/4a85c3018d20ceef48bf7549450c567896501bf9/examples/codex/Build_iterative_repair_loops_with_Codex.ipynb)
- [Developers Cookbook 문서](https://developers.openai.com/cookbook/examples/codex/build_iterative_repair_loops_with_codex)
- [OpenAI Codex Hooks 문서](https://learn.chatgpt.com/docs/hooks)

원본 Cookbook의 Jupyter/Python/headless CLI/API key 실행 방식은 제외하고 단계 분리, 구조화 handoff, 실행 우선 validation, audit record, stop condition만 적용했습니다.

## 자료 지도

- 빠른 시작: [START_HERE.md](START_HERE.md)
- Skill 실습: [participant/skill-practice-card.md](participant/skill-practice-card.md)
- Hook 실습: [participant/hook-practice-card.md](participant/hook-practice-card.md)
- 장애 Prompt: [participant/prompt-cards.md](participant/prompt-cards.md)
- 역할 확장: [participant/role-extension-cards.md](participant/role-extension-cards.md)
- 완료 확인: [participant/completion-checklist.md](participant/completion-checklist.md)
- 출력 계약: `expected-outputs/`
- 회차 기록: `workshop-records/record.json`
- ZIP 생성·검증: `packaging/ZIP_INSTRUCTIONS.md`

공개 저장소와 참가자 ZIP은 참가자 프로필만 포함합니다. 행사 기획 계약, 진행자 정답, 완성 Hook 정답과 reference patch는 별도 관리 패키지에 보관되어 공개 Git history에 들어가지 않습니다.
