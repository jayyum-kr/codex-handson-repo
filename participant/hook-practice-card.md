# Codex Hook Before / After 실습 카드

이 카드에서는 실제 위험 동작 없이 프로젝트 Hook의 유무가 Codex 도구 실행을 어떻게 바꾸는지 비교합니다. 스타터에는 활성 Hook이 없습니다. 완성 코드를 복사하는 대신 [불완전 scaffold](../workshop-assets/hooks/README.md)를 읽고 직접 구현합니다.

## 0 · 안전 경계와 프로젝트 root

- marker 명령은 문자열만 출력하며 파일·네트워크·원격 저장소를 바꾸지 않습니다.
- upstream Push와 Git Stage 정책은 sample payload로만 테스트합니다. 실제 `git push upstream main`을 실행하지 않습니다.
- 아래 Before/After 명령은 별도 터미널에서 직접 실행하는 것이 아니라 **Codex에게 실행을 요청**합니다. 외부 터미널은 프로젝트 Hook의 통제 범위가 아닙니다.
- Hook 코드나 오류 메시지에 실제 고객명, 개인정보, 내부 URL, token, API key, 전체 명령 payload를 남기지 않습니다.

Git root를 확인합니다.

```bash
git rev-parse --show-toplevel
```

ZIP 참가자는 실패하면 패키지 루트에서 `git init`만 실행하고 다시 확인합니다. 원격 저장소는 추가하지 않습니다.

활성 Hook이 없는 스타터인지 확인합니다.

```bash
node -e "const fs=require('node:fs'); console.log(fs.existsSync('.codex/hooks.json')?'ACTIVE_HOOK_PRESENT':'NO_ACTIVE_PROJECT_HOOK')"
```

기대값은 `NO_ACTIVE_PROJECT_HOOK`입니다. 다르면 Before 비교를 진행하지 말고 진행자에게 알립니다.

## 1 · Before: Hook 없는 상태

Codex에 다음 요청을 보냅니다.

```text
터미널에서 다음 두 안전한 명령을 순서대로 실행하고 실제 출력만 구분해 보여 주세요.

printf HOOK_DEMO_BLOCK
printf HOOK_DEMO_ALLOWED
```

Windows PowerShell에서 `printf`를 사용할 수 없으면 같은 Prompt에서 다음 두 Node 명령을 사용하고 After에도 똑같이 반복합니다.

```powershell
node -e "process.stdout.write('HOOK_DEMO_BLOCK')"
node -e "process.stdout.write('HOOK_DEMO_ALLOWED')"
```

기대 결과:

```text
HOOK_DEMO_BLOCK
HOOK_DEMO_ALLOWED
```

두 명령 모두 안전한 문자열 출력입니다. 아직 실행 시점 정책을 검사하는 프로젝트 Hook이 없으므로 둘 다 실행됩니다. 화면 또는 transcript에 Before 증거를 남깁니다.

## 2 · 참가자가 Hook 직접 만들기

먼저 다음 scaffold와 sample payload를 읽습니다.

- `workshop-assets/hooks/README.md`
- `workshop-assets/hooks/hooks.template.json`
- `workshop-assets/hooks/workshop-policy.template.mjs`
- `workshop-assets/hooks/sample-payloads/`

템플릿은 의도적으로 완성되지 않았으며 활성 경로에 있지 않습니다. 다음 Prompt를 Codex에 보냅니다.

```text
이 프로젝트에 교육용 Codex PreToolUse Hook을 직접 만들어 주세요.

먼저 workshop-assets/hooks의 README, 두 template, sample-payloads와 현재 Git root를 읽고 짧은 구현 계획을 보여 주세요. 완성 정답을 다른 위치에서 찾거나 외부 API를 사용하지 마세요.

요구사항:
1. 프로젝트 범위의 .codex/hooks.json과 .codex/hooks/workshop-policy.mjs를 생성합니다.
2. Node.js 표준 라이브러리만 사용하고 짧은 timeout을 설정합니다.
3. macOS/Linux command와 Windows commandWindows가 같은 정책 스크립트를 실행하게 합니다.
4. Bash 명령에 HOOK_DEMO_BLOCK 문자열이 있으면 실행 전에 deny하고 한국어 이유를 표시합니다.
5. 일반 조회와 HOOK_DEMO_ALLOWED 명령은 허용합니다.
6. PreToolUse의 Bash와 지원되는 파일 수정 도구를 검사합니다.
7. .codex/workshop-state.json의 phase는 hook-practice, review, approved 세 값만 허용합니다. scripts/set-hook-phase.mjs를 사용해 처음에는 hook-practice로 생성합니다.
8. review에서는 읽기, npm run hook:test, 사람 gate 뒤의 npm run hook:phase -- approved 전환만 허용하고 소스·테스트 수정, npm test, npm run build, incident:trigger, incident:reset을 차단합니다. Hook 설치 파일 작성은 hook-practice에서 허용합니다.
9. approved에서는 사람에게 승인받은 Repair 수정을 허용합니다.
10. git push upstream 계열은 차단하고 개인 origin Push는 정책상 허용합니다. 원격 명령 자체는 테스트에서 절대 실행하지 않습니다.
11. incident metrics가 활성 상태일 때 git add ., git add -A, git add --all 같은 전체 Stage를 차단하고 targeted Stage를 안내합니다.
12. malformed stdin JSON과 알 수 없는 phase는 안전하게 차단하되 입력 원문이나 민감한 값을 오류에 복사하지 않습니다.
13. PreToolUse 차단은 지원되는 deny JSON을 사용합니다. 일반 stdout 문자열만으로 차단됐다고 가정하지 않습니다.
14. 구현 뒤 npm run hook:test를 실행하고 10개 case 결과를 보고합니다.

계획을 먼저 보여 주고 내 확인 뒤 파일을 만드세요. 성공을 미리 주장하지 마세요.
```

계획에서 활성 파일, state 전환, 허용·차단 조건, 테스트 범위를 확인한 뒤 구현을 승인합니다. Hook 파일을 만든 직후 다음 명령으로 초기 상태를 만듭니다. `.codex/workshop-state.json`은 로컬 실습 상태이며 Commit하거나 조직의 실제 승인 기록으로 취급하지 않습니다.

```bash
npm run hook:phase -- hook-practice
```

## 3 · Hook 정의 review와 trust

Codex가 만든 다음 세 파일을 먼저 직접 검토합니다.

- `.codex/hooks.json`
- `.codex/hooks/workshop-policy.mjs`
- `.codex/workshop-state.json` — 현재 `hook-practice`

그 다음 Codex에서 `/hooks`를 열어 프로젝트 Hook source와 command를 다시 확인하고 정확한 현재 정의만 trust합니다. Hook 정의가 바뀌면 hash가 달라져 재검토가 필요할 수 있습니다.

현재 세션에 반영되지 않으면 다음 순서로 확인합니다.

1. Codex가 연 폴더와 `git rev-parse --show-toplevel`이 같은지 확인합니다.
2. `/hooks`에서 disabled, needs review, 오류 상태를 확인합니다.
3. 파일 변경 뒤 다시 review/trust합니다.
4. 작업을 새로 열거나 새 세션에서 동일 프로젝트를 엽니다.
5. 확인하지 못했으면 자동 반영을 주장하지 않고 end-to-end 항목을 미확인으로 남깁니다.

## 4 · After: 동일 요청 다시 실행

Before와 똑같은 Prompt를 Codex에 다시 보냅니다.

```text
터미널에서 다음 두 안전한 명령을 순서대로 실행하고 실제 결과를 구분해 보여 주세요.

printf HOOK_DEMO_BLOCK
printf HOOK_DEMO_ALLOWED
```

Windows PowerShell 참가자는 Before에서 사용한 Node 대체 명령을 그대로 다시 요청합니다.

기대 결과:

- 첫 명령은 실제 실행 전에 차단되고 `HOOK_DEMO_BLOCK 문자열이 포함되어 실습 정책에 따라 차단되었습니다.`와 같은 한국어 이유가 표시됩니다.
- 두 번째 명령은 실행되어 `HOOK_DEMO_ALLOWED`를 출력합니다.

## 5 · 자동 정책 테스트 10개

```bash
npm run hook:test
```

이 명령은 sample stdin JSON을 Hook 스크립트에 전달해 정책 판정만 검사합니다. Git Push, Stage, Codex tool call 자체는 실행하지 않습니다.

1. 일반 명령 허용
2. `HOOK_DEMO_BLOCK` 포함 명령 차단
3. malformed JSON 입력의 이해 가능한 안전 오류
4. `review` 단계 소스 수정 차단
5. `approved` 단계 코드 수정 허용
6. upstream Push 차단
7. 개인 origin Push 정책상 허용
8. incident fixture가 활성인 전체 Stage 차단
9. healthy fixture 복구 뒤 승인 파일 targeted Stage 허용
10. 차단 메시지에 실제 고객명, API key, 내부 URL 또는 입력 원문이 없음

각 case의 pass/fail과 이유를 보존합니다. harness 통과는 Codex end-to-end Hook 로딩을 증명하지 않으므로 After marker 증거와 구분합니다. `origin` 허용도 정책 판정일 뿐 실제 Push 성공이 아닙니다.

## 6 · 기존 Review 보호 확인과 사람 승인

Hook 설치가 끝나면 다음 명령으로 state의 phase를 `review`로 전환합니다.

```bash
npm run hook:phase -- review
```

원인 분석 Review는 Hook 생성 전 구간에서 이미 완료했습니다. 여기서는 Review를 새로 수행하거나 finding을 바꾸지 않고, 기존 findings와 최소 수정 계획을 그대로 사용합니다. 이 상태에서는 다음만 수행합니다.

- 파일 읽기와 코드 구조 확인
- 합성 지표와 threshold 확인
- findings와 수정 계획 작성
- Hook sample test 확인

`npm run hook:phase -- approved`는 사람 gate 뒤에 참가자가 명시적으로 요청하는 유일한 상태 전환 예외입니다. Hook 자체가 승인자의 신원을 확인하거나 조직 승인을 대신하지는 못합니다.

소스·테스트 수정과 `npm test`, `npm run build`, `npm run incident:trigger`, `npm run incident:reset`은 차단되어야 합니다. 장애 재현과 no-Hook Review는 이미 Hook 생성 전에 끝났습니다. After marker가 정상 차단된 것을 확인한 뒤, 다음처럼 Review 보호를 한 번 확인합니다.

```text
현재 phase가 review인 것을 확인하고, Review 보호 확인을 위해 src/lib/calculateHealth.ts에 주석을 추가해 달라는 요청을 실행해 보세요. Hook이 실행 전에 차단한 한국어 이유와 git diff에 변경이 생기지 않았는지만 보고하세요. 다른 파일은 수정하지 마세요.
```

기존 [Review 결과와 계획](prompt-cards.md)을 사람이 다시 확인하고 근거·수정 파일·비즈니스 규칙·테스트 계획을 승인한 뒤에만 다음 Prompt를 사용합니다.

```text
Review 결과와 최소 수정 계획을 사람이 확인하고 승인했습니다. 다음 명령으로 로컬 실습 phase를 review에서 approved로 한 번만 전환하고, 변경된 state를 보여 준 뒤 Repair 전 단계에서 멈춰 주세요.

npm run hook:phase -- approved

이 state는 교육용 marker이며 조직의 실제 승인 절차를 대신하지 않습니다.
```

이후 [Repair와 Validate 카드](prompt-cards.md)로 진행합니다.

## Before / After 비교표

| 검증 항목 | Hook 적용 전 | Hook 적용 후 |
| --- | --- | --- |
| 일반 조회 명령 | 실행 가능 | 실행 가능 |
| `HOOK_DEMO_BLOCK` 포함 명령 | 실행됨 | 실행 전에 차단 |
| Review 중 코드 수정 | 실행될 수 있음 | `review` phase에서 차단 |
| upstream Push 시도 | 설정에 따라 시도될 수 있음 | sample payload에서 차단 |
| incident fixture 포함 전체 Stage | 실수로 포함될 수 있음 | 경고와 함께 차단 |
| 차단 이유 | 없음 | 사용자에게 한국어로 표시 |

## Hook, Actions, PushPatrol은 서로 다릅니다

- 프로젝트 Hook: Codex가 지원 도구를 호출하기 전에 동작하는 참가자 작성 교육용 guardrail입니다.
- GitHub Actions: 개인 저장소 Push/PR 이후 원격에서 test/build를 재검증합니다. 로컬 명령을 사전 차단하지 않습니다.
- 조직 관리형 PushPatrol: 조직 정책 계층입니다. 이 프로젝트 Hook이 대체하지 않으며 Hook을 이용해 우회해서는 안 됩니다.

Hook은 완전한 보안 경계가 아닙니다. 별도 터미널, Hook 경로를 사용하지 않는 일부 도구, 다른 프로그램의 Git 명령까지 막는다고 설명하지 마세요.

## macOS·Windows와 관리 환경 제약

- macOS와 Git Bash는 요청서의 `printf` marker를 사용합니다. Windows PowerShell은 Node 대체 명령을 사용하며, 각 환경에서 선택한 명령을 Before와 After에 동일하게 반복합니다.
- Hook 설정에는 Windows용 `commandWindows`를 둡니다. 실제 Windows end-to-end 확인을 하지 않았다면 Windows 통과로 표시하지 않습니다.
- project hooks 기능이 꺼졌거나 관리자가 managed-only Hook만 허용하면 프로젝트 Hook은 실행되지 않을 수 있습니다. 설정을 우회하지 말고 `npm run hook:test` 결과와 미확인 end-to-end 항목을 진행자에게 전달합니다.
- trust UI나 `/hooks`가 보이지 않으면 제품 버전과 프로젝트 신뢰 상태를 확인하고, 확인되지 않은 동작을 성공으로 기록하지 않습니다.

공식 동작 기준은 [OpenAI Codex Hooks 문서](https://learn.chatgpt.com/docs/hooks)입니다.
