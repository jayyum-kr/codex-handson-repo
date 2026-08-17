# START HERE

프로젝트 Skill과 Hook을 직접 만든 뒤 Checkout 지연 오표시를 Review → 사람 승인 → Repair → Validate로 해결합니다. 모든 서비스명, 지표, 시각은 교육용 합성 데이터입니다.

## 1 · 폴더 열기

GitHub 참가자:

```bash
git clone https://github.com/openjayyum-lab/codex-handson.git beauty-commerce-health-lab
cd beauty-commerce-health-lab
```

ZIP 참가자:

```bash
cd <압축 해제 경로>/beauty-commerce-health-lab
git init
```

`git init`은 Hook이 프로젝트 Git root를 찾게 하는 로컬 초기화일 뿐이며 원격 저장소나 Push를 만들지 않습니다. 이 패키지 루트를 Codex Desktop에서 엽니다.

## 2 · 정상선과 비활성 Hook 확인 · 16:05–16:25

```bash
npm install
npm run incident:reset
npm test
npm run build
npm run dev
node -e "const fs=require('node:fs'); console.log(fs.existsSync('.codex/hooks.json')?'ACTIVE_HOOK_PRESENT':'NO_ACTIVE_PROJECT_HOOK')"
```

다섯 서비스가 모두 `Operational`, Incident 배너가 없음, 마지막 명령이 `NO_ACTIVE_PROJECT_HOOK`인지 확인합니다. 스타터에는 활성 Hook이 없어야 합니다.

## 3 · 읽기 전용 Skill 만들기 · 16:25–16:40

[Skill 실습 카드](participant/skill-practice-card.md)를 따라 프로젝트 로컬 `service-health-readonly-review` Skill을 직접 만들고, 수정·명령 실행 없이 실제 파일과 줄을 근거로 응답하는지 확인합니다.

## 4 · 장애와 Hook Before/After · 16:50–17:14

새 터미널에서 장애를 먼저 재현합니다.

```bash
npm run incident:trigger
npm test
```

기대 결과는 Checkout `1460 ms > 800 ms`, 잘못된 `Operational` 화면, `expected degraded / received operational` 의도된 1건 실패입니다.

이제 [Hook 실습 카드](participant/hook-practice-card.md)를 순서대로 수행합니다.

1. Hook이 없는 상태에서 Codex에게 두 Node marker 명령을 요청합니다.
2. scaffold를 참고해 `.codex/hooks.json`과 정책 스크립트를 직접 만듭니다.
3. `/hooks`에서 정확한 정의를 읽고 trust합니다.
4. 동일 marker의 차단과 허용을 다시 확인합니다.
5. `npm run hook:test`에서 10개 case를 확인합니다.
6. `npm run hook:phase -- hook-practice`로 시작하고, 설치 검증 뒤 `npm run hook:phase -- review`로 바꿉니다.

Hook이 즉시 반영되지 않으면 정의·신뢰·프로젝트 root를 확인하고 작업이나 프로젝트를 다시 엽니다. managed-only 또는 hooks-off 환경이면 우회하지 말고 sample test만 기록합니다.

## 5 · 사람 승인 뒤 Repair · 17:14–17:30

[Prompt 카드](participant/prompt-cards.md)를 사용합니다.

```text
수정 없는 Review → Hook의 Review 보호 확인 → 사람이 최소 계획 승인
→ 상태 approved → Repair → Validate → remaining_delta → record.json → Diff
```

Review에서는 읽기와 계획만 허용합니다. 사람 승인 전에는 소스·테스트를 바꾸거나 `npm test`, `npm run build`, fixture 명령을 실행하지 않습니다. 승인 이후에만 `npm run hook:phase -- approved`를 실행하고 최소 Repair를 진행합니다.

## 6 · 역할 확장과 개인 Git · 17:30–18:00

[역할별 카드](participant/role-extension-cards.md)에서 하나를 선택해 test/build와 화면을 다시 확인합니다. GitHub 쓰기는 [개인 저장소 가이드](participant/git-pr-guide.md)에 따라 공개 원본이 아닌 자신의 저장소에서만 선택적으로 수행합니다. upstream Push 테스트는 실제 실행하지 않습니다.

[Sites 카드](participant/sites-extension-cards.md)는 세션 후 선택 활동입니다. URL을 직접 확인하지 못하면 Sites 완료로 표시하지 않습니다.

최종 확인은 [Completion Checklist](participant/completion-checklist.md)를 사용합니다. 공개 저장소와 참가자 ZIP에는 진행자 정답, 완성 Hook 정답, reference patch가 포함되지 않습니다.
