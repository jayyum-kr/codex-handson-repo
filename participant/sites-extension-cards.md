# Role Extension & Optional Sites Cards

역할별 개인화는 17:30–17:45의 공통 활동입니다. Sites는 18:00 이후 또는 별도 안내 때 진행하는 선택 활동이며 세션 공통 완료 조건이 아닙니다.

## 1 · 역할별 변경 계획

`[역할]`을 [역할 카드](role-extension-cards.md)에서 선택한 이름으로 바꿉니다. Hook phase가 `approved`인지 확인합니다.

```text
현재 정상화된 Service Health Dashboard를 [역할]이 30초 안에 판단할 수 있게 개인화해 주세요.

반드시 유지:
- calculateHealth 상태 판정 규칙
- 기존 테스트와 Hook 정책
- “모든 서비스명, 지표, 시각은 교육용 합성 데이터입니다.” 문구
- 색상 외 상태 텍스트와 아이콘
- 키보드와 모바일 접근성
- 실제 고객·직원 데이터, 내부 URL, 계정, token, API key 금지

먼저 변경할 파일, 정보 우선순위, 화면 acceptance, test/build 계획만 보여 주세요. 아직 파일을 수정하거나 배포하지 마세요. 사람이 계획을 확인한 뒤 진행합니다.
```

## 2 · 개인화 구현과 재검증

```text
개인화 계획을 확인했고 승인합니다. 승인된 범위만 구현해 주세요.

완료를 미리 주장하지 말고 실제로 다음을 수행하세요.
- npm test
- npm run build
- 로컬 화면에서 역할별 정보와 합성 데이터 문구 확인
- Changes/Diff에서 상태 로직, 기존 테스트, Hook 정책이 보존됐는지 확인

직접 확인하지 못한 항목은 remaining_delta에 남겨 주세요.
```

공통 완료 증거는 선택 역할·계획, test/build 결과, 로컬 화면, 최소 Diff입니다.

## 3 · 세션 후 선택 Sites 생성

로컬 test/build/UI가 모두 통과한 검증본에서만 사용합니다. 이 Prompt를 보내기 전에는 배포가 승인된 것이 아닙니다.

```text
현재 검증된 Service Health Dashboard로 Sites를 만들어 주세요.

경계:
- 현재 상태 계산 규칙, 테스트, 합성 데이터 문구 보존
- 실제 고객·직원 데이터, 내부 URL, 비밀정보, 계정 정보 금지
- private 배포가 가능하면 우선
- public 또는 shared만 가능하면 실제 게시 전에 공개 범위와 포함 파일을 설명하고 내 승인을 기다림
- .codex/workshop-state.json, Hook 로그, 로컬 경로, 불필요한 개발 파일은 게시하지 않음
- Sites 생성이 불가능하거나 지연되면 로컬 preview를 유지하고 실패 이유와 다음 행동을 remaining_delta로 보고

성공한 경우 실제 Sites URL과 직접 확인한 화면 상태를 보고해 주세요. URL이나 화면을 확인하지 못했다면 성공으로 표시하지 마세요.
```

Sites는 프로젝트 Hook, GitHub Actions 또는 PushPatrol과 다른 게시 표면입니다. Hook이 Sites 공개 범위를 자동 승인한다고 가정하지 않습니다.

## 선택 Sites 증거

- 게시 전 공개 범위와 사람 승인
- test/build 실제 결과
- 게시에 사용한 검증본의 로컬 화면
- 실제 Sites URL과 직접 확인한 화면, 또는
- 로컬 preview 화면 캡처 + 정확한 Sites `remaining_delta`

Sites를 시도하지 않은 경우 “선택 활동 미수행”으로 기록합니다. 실패나 미확인 결과를 성공으로 표시하지 않습니다.
