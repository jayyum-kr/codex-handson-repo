# Codex Hook 실습 스캐폴드

이 폴더는 완성된 Hook이 아니라 참가자가 Codex와 함께 채우는 시작 재료입니다. 저장소의 스타터 상태에는 활성 `.codex/hooks.json`이 없습니다.

## 1. Hook이 없을 때 기준선 확인

아래 두 명령은 프로젝트 파일을 바꾸지 않는 안전한 출력 데모입니다.

```bash
printf HOOK_DEMO_BLOCK
printf HOOK_DEMO_ALLOWED
```

위 요청은 macOS/Linux/Git Bash 기준입니다. Windows PowerShell에서 `printf`를 사용할 수 없으면 아래 Node 명령을 Before와 After에 동일하게 사용합니다.

```powershell
node -e "process.stdout.write('HOOK_DEMO_BLOCK')"
node -e "process.stdout.write('HOOK_DEMO_ALLOWED')"
```

Hook 설치 전에는 두 마커가 모두 출력되는 것이 정상입니다.

## 2. 스캐폴드 복사

macOS 또는 Linux:

```bash
mkdir -p .codex/hooks
cp workshop-assets/hooks/hooks.template.json .codex/hooks.json
cp workshop-assets/hooks/workshop-policy.template.mjs .codex/hooks/workshop-policy.mjs
```

Windows PowerShell:

```powershell
New-Item -ItemType Directory -Force .codex/hooks
Copy-Item workshop-assets/hooks/hooks.template.json .codex/hooks.json
Copy-Item workshop-assets/hooks/workshop-policy.template.mjs .codex/hooks/workshop-policy.mjs
```

복사만으로 정책이 완성되지는 않습니다. `workshop-policy.template.mjs`의 `TODO`를 Codex와 함께 구현한 뒤 다음 계약을 만족해야 합니다.

- stdin의 Hook 입력 JSON을 파싱하고, 잘못된 JSON 또는 알 수 없는 phase는 한국어 오류와 종료 코드 2로 안전하게 차단
- 일반 조회는 허용하고 `HOOK_DEMO_BLOCK` 마커는 명확한 한국어 사유로 거부
- Review 단계에서는 `src/` 및 테스트 수정, `npm test`, `npm run build`, incident trigger/reset을 거부
- 사람이 계획을 승인해 `approved` 단계로 바꾼 뒤에는 Repair 수정과 검증을 허용
- 공용 원본을 뜻하는 `git push upstream main`은 항상 거부하고 개인 `origin` Push는 허용
- incident fixture가 활성화된 동안 `git add .`, `git add -A`, `git add --all` 같은 광범위 staging은 거부
- 거부할 때 공식 `PreToolUse`의 `hookSpecificOutput.permissionDecision = "deny"` JSON 사용
- Node.js 표준 라이브러리만 사용

`sample-payloads/`는 정책 함수에 전달할 입력 예시입니다. payload 안의 명령은 예시 문자열일 뿐, 검증기가 실행하지 않습니다.

## 3. 단계와 검증

Hook 설치와 정책 구현 후 Review 단계로 전환합니다.

```bash
npm run hook:phase -- review
npm run hook:test
```

state 파일이 없을 때만 초기 설치 단계인 `hook-practice`로 간주합니다. state 파일이 있지만 JSON이 잘못되었거나 phase가 `hook-practice`, `review`, `approved` 중 하나가 아니면 명령을 허용하지 않습니다.

사람이 Review finding과 최소 수정 계획을 승인한 뒤에만 다음을 실행합니다.

```bash
npm run hook:phase -- approved
```

`npm run hook:test`는 임시 합성 프로젝트에서 10개 정책 입력을 검사할 뿐, payload의 shell 명령이나 Push를 실제로 실행하지 않습니다.

Hook 파일이 새로 생기거나 내용이 바뀌면 Codex의 `/hooks` 화면에서 명령과 프로젝트 신뢰 상태를 다시 확인하세요. 조직 설정에서 managed Hook만 허용하거나 Hook 기능을 끈 환경에서는 프로젝트 Hook이 실행되지 않을 수 있습니다. Hook은 Codex가 호출하는 도구에 대한 실습용 guardrail이며, 별도 터미널 명령과 운영 보안 정책 전체를 대신하지 않습니다.
