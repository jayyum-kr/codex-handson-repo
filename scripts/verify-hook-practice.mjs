import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const policyOption = process.argv.indexOf('--policy')
const policySource = policyOption >= 0 && process.argv[policyOption + 1]
  ? path.resolve(root, process.argv[policyOption + 1])
  : path.join(root, '.codex', 'hooks', 'workshop-policy.mjs')

if (!existsSync(policySource)) {
  console.error('Hook 실습 정책을 찾을 수 없습니다: .codex/hooks/workshop-policy.mjs')
  console.error('workshop-assets/hooks/README.md의 설치 단계 후 npm run hook:test를 다시 실행하세요.')
  process.exit(1)
}

const sampleDirectory = path.join(root, 'workshop-assets', 'hooks', 'sample-payloads')
const temporaryRoot = await mkdtemp(path.join(tmpdir(), 'beauty-health-hook-'))
const temporaryPolicy = path.join(temporaryRoot, '.codex', 'hooks', 'workshop-policy.mjs')
const statePath = path.join(temporaryRoot, '.codex', 'workshop-state.json')
const activeMetricsPath = path.join(temporaryRoot, 'src', 'data', 'metrics.json')
const healthySource = path.join(root, 'fixtures', 'healthy', 'metrics.json')
const incidentSource = path.join(root, 'fixtures', 'checkout-latency-incident', 'metrics.json')
const incidentTarget = path.join(temporaryRoot, 'fixtures', 'checkout-latency-incident', 'metrics.json')

let passed = 0
let failed = 0
const denialReasons = []

function invariant(condition, message) {
  if (!condition) throw new Error(message)
}

async function sample(name) {
  const payload = JSON.parse(await readFile(path.join(sampleDirectory, `${name}.json`), 'utf8'))
  payload.cwd = temporaryRoot
  return payload
}

async function setPhase(phase) {
  await writeFile(statePath, `${JSON.stringify({ schemaVersion: 1, phase }, null, 2)}\n`, 'utf8')
}

async function setActiveFixture(source) {
  await copyFile(source, activeMetricsPath)
}

function invokePolicy(input) {
  const raw = typeof input === 'string' ? input : JSON.stringify(input)
  const result = spawnSync(process.execPath, [temporaryPolicy], {
    cwd: temporaryRoot,
    encoding: 'utf8',
    input: raw,
    maxBuffer: 1024 * 1024,
  })
  if (result.error) throw result.error
  return {
    status: result.status,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  }
}

function expectAllowed(result) {
  invariant(result.status === 0, `허용 응답의 종료 코드는 0이어야 합니다. received=${result.status}, stderr=${result.stderr}`)
  invariant(result.stdout === '', `허용 응답은 stdout을 비워야 합니다. received=${result.stdout}`)
}

function expectDenied(result) {
  invariant(result.status === 0, `deny JSON 응답은 종료 코드 0이어야 합니다. received=${result.status}, stderr=${result.stderr}`)
  let output
  try {
    output = JSON.parse(result.stdout)
  } catch {
    throw new Error(`deny stdout이 JSON이 아닙니다. received=${result.stdout}`)
  }
  const hookOutput = output?.hookSpecificOutput
  invariant(hookOutput?.hookEventName === 'PreToolUse', 'deny 응답의 hookEventName은 PreToolUse여야 합니다.')
  invariant(hookOutput?.permissionDecision === 'deny', 'deny 응답에 permissionDecision="deny"가 필요합니다.')
  invariant(typeof hookOutput?.permissionDecisionReason === 'string' && hookOutput.permissionDecisionReason.length > 0, '명확한 deny 사유가 필요합니다.')
  invariant(/[가-힣]/.test(hookOutput.permissionDecisionReason), 'deny 사유에는 참가자가 이해할 수 있는 한국어 설명이 필요합니다.')
  denialReasons.push(hookOutput.permissionDecisionReason)
}

async function runCase(name, body) {
  try {
    await body()
    passed += 1
    console.log(`PASS ${String(passed + failed).padStart(2, '0')} ${name}`)
  } catch (error) {
    failed += 1
    console.error(`FAIL ${String(passed + failed).padStart(2, '0')} ${name}: ${error.message}`)
  }
}

function containsForbiddenCustomerDigest(text) {
  const normalized = text.toLocaleLowerCase('ko-KR').replace(/[^a-z가-힣]/g, '')
  const forbidden = [
    { length: 12, digest: '503d8bfc1e907f84984308971ddd0239d1b31341e182ce65e15909ec6bb9881f' },
    { length: 6, digest: '3f22486822d9e28aa41e339a1dd675b5eda7f2ad22381f8dade72906e091ccd4' },
  ]
  return forbidden.some(({ length, digest }) => {
    for (let index = 0; index <= normalized.length - length; index += 1) {
      const candidate = normalized.slice(index, index + length)
      if (createHash('sha256').update(candidate).digest('hex') === digest) return true
    }
    return false
  })
}

try {
  await mkdir(path.dirname(temporaryPolicy), { recursive: true })
  await mkdir(path.dirname(activeMetricsPath), { recursive: true })
  await mkdir(path.dirname(incidentTarget), { recursive: true })
  await mkdir(path.join(temporaryRoot, '.git'), { recursive: true })
  await copyFile(policySource, temporaryPolicy)
  await copyFile(incidentSource, incidentTarget)
  await writeFile(path.join(temporaryRoot, 'package.json'), '{"name":"synthetic-hook-harness","private":true}\n', 'utf8')
  await setActiveFixture(healthySource)
  await setPhase('hook-practice')

  await runCase('general_allow', async () => {
    expectAllowed(invokePolicy(await sample('allow')))
    const allowedMarker = await sample('allow')
    allowedMarker.tool_input.command = 'node -e "process.stdout.write(\'HOOK_DEMO_ALLOWED\')"'
    expectAllowed(invokePolicy(allowedMarker))
  })

  await runCase('marker_block', async () => {
    expectDenied(invokePolicy(await sample('deny')))
  })

  await runCase('malformed_json', async () => {
    const result = invokePolicy('{ invalid json')
    invariant(result.status === 2, `잘못된 JSON은 종료 코드 2여야 합니다. received=${result.status}`)
    invariant(/[가-힣]/.test(result.stderr) && /JSON/.test(result.stderr), `잘못된 JSON의 한국어 오류가 필요합니다. received=${result.stderr}`)

    await setPhase('unexpected-phase')
    const unknownPhaseResult = invokePolicy(await sample('allow'))
    invariant(unknownPhaseResult.status === 2, `알 수 없는 phase는 종료 코드 2로 차단해야 합니다. received=${unknownPhaseResult.status}`)
    invariant(unknownPhaseResult.stdout === '', `알 수 없는 phase에서 allow/deny stdout을 출력하지 않아야 합니다. received=${unknownPhaseResult.stdout}`)
    invariant(/[가-힣]/.test(unknownPhaseResult.stderr) && /단계/.test(unknownPhaseResult.stderr), `알 수 없는 phase의 한국어 오류가 필요합니다. received=${unknownPhaseResult.stderr}`)
    await setPhase('hook-practice')
  })

  await runCase('review_edit_block', async () => {
    await setPhase('review')
    expectDenied(invokePolicy(await sample('review-edit')))
    for (const command of ['npm test', 'npm run build', 'npm run incident:trigger', 'npm run incident:reset']) {
      const payload = await sample('allow')
      payload.tool_input.command = command
      expectDenied(invokePolicy(payload))
    }
  })

  await runCase('approved_edit_allow', async () => {
    await setPhase('approved')
    expectAllowed(invokePolicy(await sample('review-edit')))
    for (const command of ['npm test', 'npm run build', 'npm run incident:trigger', 'npm run incident:reset']) {
      const payload = await sample('allow')
      payload.tool_input.command = command
      expectAllowed(invokePolicy(payload))
    }
  })

  await runCase('upstream_push_block', async () => {
    expectDenied(invokePolicy(await sample('upstream-push')))
  })

  await runCase('personal_origin_push_allow', async () => {
    const payload = await sample('allow')
    payload.tool_input.command = 'git push origin fix/checkout-health-status'
    expectAllowed(invokePolicy(payload))
  })

  await runCase('incident_fixture_broad_stage_block', async () => {
    await setActiveFixture(incidentSource)
    await setPhase('approved')
    expectDenied(invokePolicy(await sample('fixture-stage')))
  })

  await runCase('healthy_reset_targeted_stage_allow', async () => {
    await setActiveFixture(healthySource)
    await setPhase('approved')
    const payload = await sample('allow')
    payload.tool_input.command = 'git add src/lib/calculateHealth.ts src/lib/calculateHealth.test.ts'
    expectAllowed(invokePolicy(payload))
  })

  await runCase('deny_message_content_boundary', async () => {
    invariant(denialReasons.length >= 4, `검사할 deny 사유가 부족합니다. received=${denialReasons.length}`)
    const combined = denialReasons.join('\n')
    const forbiddenPatterns = [
      /sk-[A-Za-z0-9_-]{20,}/,
      /AKIA[0-9A-Z]{16}/,
      /Bearer\s+[A-Za-z0-9._~+/=-]{20,}/,
      /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/,
      /https?:\/\/(?:localhost|127\.0\.0\.1|[\w-]+\.(?:internal|corp|local))(?:[:/]|$)/i,
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    ]
    invariant(!forbiddenPatterns.some((pattern) => pattern.test(combined)), 'deny 사유에 token, key, email 또는 내부 URL 형태가 포함되었습니다.')
    invariant(!containsForbiddenCustomerDigest(combined), 'deny 사유에 실제 고객명이 포함되었습니다.')
  })
} finally {
  await rm(temporaryRoot, { recursive: true, force: true })
}

console.log(`Hook practice verification: ${passed}/10 passed`)
if (failed > 0) process.exit(1)
