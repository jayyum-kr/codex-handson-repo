# Participant ZIP Instructions

참가자 ZIP은 공개 참가자 저장소의 승인 tag에서 allowlist 방식으로 만듭니다. 관리 source나 working tree 전체를 `zip -r`로 묶지 않습니다. 이렇게 해야 GitHub Clone source와 ZIP이 같은 tree이며 planning-only 고객 맥락, 진행자 정답, solution patch가 공개 history나 ZIP에 들어가지 않습니다.

## 생성 전 gate

```bash
npm run incident:reset
npm test
npm run build
npm run package:validate
git status
```

active metrics가 healthy이고 공개 참가자 checkout의 working tree가 clean이어야 합니다. 승인된 public commit에 `v1.3.0` tag를 만든 뒤 실행합니다.

```bash
npm run package:zip -- --ref v1.3.0
```

스크립트는 `packaging/PARTICIPANT_FILELIST.txt`만 `git archive`하고 SHA-256을 출력합니다.

## 포함

- 소스와 exact-version lockfile
- README, START_HERE, AGENTS
- participant 자료, Hook 실습 카드, 미완성 Hook scaffold와 안전 검증기
- fixture와 trigger/reset scripts
- example JSON과 starter `workshop-records/record.json`
- 선택 GitHub CI·가이드

## 제외

- `.git`, `node_modules`, `dist`, logs, browser/임시 파일
- `workshop-brief.json`, `workshop-design/` planning 자료
- `facilitator/` 정답·운영 자료
- `solutions/` reference patch
- 참가자가 실습 중 만드는 활성 `.codex/hooks.json`, `.codex/hooks/`, `.codex/workshop-state.json`

## ZIP 참가자 시작

```bash
cd <압축 해제 경로>/beauty-commerce-health-lab
npm install
npm run incident:reset
npm test
npm run dev
```

스타터에는 활성 Hook이 없습니다. Hook 실습 단계에서 `participant/hook-practice-card.md`를 따라 참가자가 직접 만들며, 만들기 전 `npm run hook:test`의 명확한 미설치 실패는 정상입니다.

## 새 폴더 검증

```bash
npm install
npm test
npm run build
npm run incident:trigger
npm test
npm run incident:reset
npm test
npm run build
npm run package:validate
```

incident test의 1건 실패는 의도된 스타터 신호입니다. 마지막 reset 뒤에는 모든 명령이 통과해야 합니다.

ZIP 참가자가 Git을 연습하려면 선택적으로 실행합니다.

```bash
git init
git add .
git commit -m "chore: initialize workshop project"
```

원격 Push는 개인 저장소와 권한이 있는 경우에만 수행합니다.
