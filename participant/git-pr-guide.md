# 선택 심화 · 개인 저장소 Push/Pull/PR/Actions

이 문서 전체는 선택 사항입니다. 공통 120분 실습은 공개 원본을 read-only Clone하거나 ZIP을 사용해 로컬 Changes/Diff까지만으로 완료할 수 있습니다. 공개 원본 `openjayyum-lab/codex-handson`에는 Push하지 않습니다.

Hook의 upstream 차단은 교육용 보조 장치입니다. 실제 원격 명령을 Hook 테스트로 실행하지 않으며, remote와 Stage 범위를 사람이 항상 다시 확인합니다.

## 권장 · Use this template

1. 공개 원본에서 **Use this template**을 선택합니다.
2. 참가자 개인 계정에 새 Repository를 만듭니다.
3. 생성한 개인 Repository를 Clone하고 실습합니다.

```bash
git clone https://github.com/<내 GitHub ID>/<내 저장소 이름>.git
cd <내 저장소 이름>
git switch -c fix/checkout-health-status
git remote -v
```

`origin`이 본인의 Repository인지 눈으로 확인합니다.

## Commit 전 fixture 복구와 targeted Stage

Repair 화면을 확인한 뒤 active incident metrics가 Commit에 들어가지 않도록 복구하고 core 검증을 다시 실행합니다.

```bash
npm run incident:reset
npm test
npm run build
git status
git diff
```

상태 계산 Repair는 승인된 파일만 Stage합니다. `git add .`, `git add -A`, `git add --all`을 습관적으로 사용하지 않습니다.

```bash
git add src/lib/calculateHealth.ts src/lib/calculateHealth.test.ts workshop-records/record.json
git diff --cached
git commit -m "fix: calculate checkout health from observed metrics"
```

`.codex/workshop-state.json`과 incident 상태의 `src/data/metrics.json`은 Stage하지 않습니다. 참가자가 만든 Skill과 Hook을 개인 저장소에 보존하려면 내용을 다시 검토한 뒤 core Repair와 분리한 선택 Commit으로 관리합니다.

```bash
git add .codex/skills/service-health-readonly-review/SKILL.md .codex/hooks.json .codex/hooks/workshop-policy.mjs
git diff --cached
```

Hook 정의를 공유하면 다른 사용자는 정확한 내용을 새로 review/trust해야 합니다. 비밀정보나 로컬 절대 경로가 없는지 먼저 확인합니다.

## 개인 origin Push/Pull/PR

다음 명령은 개인 저장소 사용을 참가자가 선택하고 `origin`을 확인한 경우에만 실행합니다.

```bash
git push -u origin fix/checkout-health-status
git pull --ff-only
```

개인 Repository에서 Pull Request를 만들고 `.github/pull_request_template.md`를 채웁니다. Actions에서 실제 `npm ci`, `npm test`, `npm run build` 결과를 확인합니다. Actions 성공은 로컬 Hook 통과를 대신하지 않고, Hook 통과도 Actions 성공을 보장하지 않습니다.

## 공개 원본을 직접 Clone했다면

직접 Clone한 직후 `origin`은 공개 원본입니다. **어떤 Push보다 먼저** 공개 원본을 `upstream`으로 이름을 바꾸고 본인의 빈 Repository를 `origin`으로 추가합니다.

```bash
git remote rename origin upstream
git remote add origin https://github.com/<내 GitHub ID>/<내 저장소 이름>.git
git remote -v
```

사람이 다음을 확인합니다.

- `upstream` → `openjayyum-lab/codex-handson`
- `origin` → 본인 계정의 Repository
- Push 대상 명령에는 `origin`만 있음

Hook의 upstream 정책은 `npm run hook:test`의 sample payload로 검증합니다. 실제 `git push upstream main`이나 그와 같은 명령을 실행하지 않습니다.

## ZIP에서 개인 Git을 사용하려면

ZIP 시작 단계에서 `git init`을 했다면 `incident:reset`, test/build, 상태·비밀정보 검토를 먼저 끝냅니다. 초기 전체 프로젝트 Commit은 active metrics가 healthy이고 Stage 목록을 직접 검토한 경우에만 수행합니다. 원격 Push는 비어 있는 개인 Repository를 `origin`으로 추가한 뒤 선택합니다.

## Hook과 PushPatrol 경계

- 프로젝트 Hook은 Codex가 지원하는 도구 호출 전 로컬에서 교육용 정책을 확인합니다.
- 별도 터미널에서 사람이 입력한 Git 명령 전체를 막지 않습니다.
- 조직 관리형 PushPatrol과 저장소 권한은 별도 계층이며 프로젝트 Hook이 대체하거나 우회하지 않습니다.
- managed-only 환경에서 project Hook이 실행되지 않으면 조직 설정을 우회하지 않습니다.

## Codex Cloud 선택 경로

사용 가능한 경우에만 개인 Repository를 연결하고 PR의 `@codex review` 또는 자동 Code Review를 사용합니다. 사용할 수 없다면 Codex Desktop의 Changes/Diff 리뷰 결과를 로컬 기록에 남깁니다. 계정 이메일 일치는 요구하지 않습니다.
