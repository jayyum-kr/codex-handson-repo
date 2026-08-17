import process from 'node:process'

let raw = ''
for await (const chunk of process.stdin) raw += chunk

let input
try {
  input = JSON.parse(raw)
} catch {
  console.error('Hook 입력이 유효한 JSON이 아닙니다.')
  process.exit(2)
}

const toolName = String(input.tool_name ?? '')
const toolInput = input.tool_input ?? {}
const command = Array.isArray(toolInput.command)
  ? toolInput.command.join('\n')
  : String(toolInput.command ?? '')

function deny(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  }))
}

// TODO 1: 프로젝트 루트와 .codex/workshop-state.json의 phase를 읽으세요.
// TODO 2: HOOK_DEMO_BLOCK, upstream Push, Review 단계, fixture staging 규칙을 구현하세요.
// TODO 3: 거부 규칙이 일치하면 deny(한국어 사유)를 호출하고 즉시 종료하세요.
// TODO 4: 일반 조회와 HOOK_DEMO_ALLOWED는 stdout 없이 종료 코드 0으로 허용하세요.

void toolName
void command
void deny
