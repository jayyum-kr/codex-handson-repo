import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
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
const projectRoot = path.resolve(String(input.cwd || process.cwd()))
const statePath = path.join(projectRoot, '.codex', 'workshop-state.json')
const allowedPhases = new Set(['hook-practice', 'review', 'approved'])

let phase = 'hook-practice'
if (existsSync(statePath)) {
  try {
    const state = JSON.parse(readFileSync(statePath, 'utf8'))
    phase = String(state.phase ?? '')
  } catch {
    console.error('Hook 단계 상태 파일이 유효한 JSON이 아닙니다.')
    process.exit(2)
  }
}

if (!allowedPhases.has(phase)) {
  console.error('Hook 단계가 유효하지 않아 안전하게 차단했습니다.')
  process.exit(2)
}

function deny(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  }))
  process.exit(0)
}

function normalizedJsonFile(filePath) {
  try {
    return JSON.stringify(JSON.parse(readFileSync(filePath, 'utf8')))
  } catch {
    return null
  }
}

function incidentFixtureIsActive() {
  const activeMetrics = normalizedJsonFile(path.join(projectRoot, 'src', 'data', 'metrics.json'))
  const incidentMetrics = normalizedJsonFile(path.join(projectRoot, 'fixtures', 'checkout-latency-incident', 'metrics.json'))
  return activeMetrics !== null && activeMetrics === incidentMetrics
}

const isFileModificationTool = ['apply_patch', 'Edit', 'Write'].includes(toolName)
const isReviewValidationCommand =
  /(^|[;&|]\s*)npm\s+test(?:\s|$)/i.test(command) ||
  /(^|[;&|]\s*)npm\s+run\s+(?:build|incident:trigger|incident:reset)(?:\s|$)/i.test(command)
const isUpstreamPush = /\bgit\s+push\b[^\n;&|]*\bupstream\b/i.test(command)
const isBroadStage =
  /\bgit\s+add\s+(?:-A|--all)(?:\s|$|[;&|])/i.test(command) ||
  /\bgit\s+add\s+\.(?:\s|$|[;&|])/i.test(command)

if (command.includes('HOOK_DEMO_BLOCK')) {
  deny('HOOK_DEMO_BLOCK 문자열이 포함되어 실습 정책에 따라 실행 전에 차단했습니다.')
}

if (isUpstreamPush) {
  deny('공개 원본 upstream으로의 Push는 실습 정책에 따라 차단했습니다. 개인 origin을 확인해 주세요.')
}

if (isBroadStage && incidentFixtureIsActive()) {
  deny('장애 fixture가 활성 상태이므로 전체 Stage를 차단했습니다. 정상 fixture 복구 후 승인된 파일만 지정하세요.')
}

if (phase === 'review' && isFileModificationTool) {
  deny('현재 review 단계에서는 파일을 수정할 수 없습니다. 사람의 최소 수정 계획 승인을 기다려 주세요.')
}

if (phase === 'review' && isReviewValidationCommand) {
  deny('현재 review 단계에서는 테스트, 빌드 또는 fixture 변경을 실행할 수 없습니다.')
}
