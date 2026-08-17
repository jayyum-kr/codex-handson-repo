import { readFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const INCIDENT_TARGETS = Object.freeze({
  'DEMO-INC-CHECKOUT-HOLD': 'src/lib/workshopFaults.checkout-hold.exercise.test.ts',
  'DEMO-INC-SHADE-FANOUT': 'src/lib/workshopFaults.shade-fanout.exercise.test.ts',
})

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const defaultStatePath = path.join(projectRoot, '.lab-runtime', 'current-incident.json')
const runtimeStatePath = process.env.LAB_RUNTIME_STATE_PATH
  ? path.resolve(process.env.LAB_RUNTIME_STATE_PATH)
  : defaultStatePath

function fail(message, code = 2, details = {}) {
  const error = new Error(message)
  error.exitCode = code
  error.details = details
  throw error
}

export function acceptanceTargetFor(incidentId) {
  const target = INCIDENT_TARGETS[incidentId]
  if (!target) fail('활성 장애를 공통 acceptance에 매핑할 수 없습니다.', 2, { reason: 'UNKNOWN_INCIDENT' })
  return target
}

export function normalizeRuntimeState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('런타임 스냅샷이 JSON object가 아닙니다.', 2, { reason: 'MALFORMED_STATE' })
  }
  if (value.schemaVersion !== 1 || Number.isNaN(Date.parse(value.capturedAt)) || typeof value.clientId !== 'string') {
    fail('런타임 스냅샷의 schemaVersion 또는 capturedAt이 유효하지 않습니다.', 2, { reason: 'MALFORMED_STATE' })
  }
  if (!value.playback || !Number.isFinite(value.playback.currentSecond)) {
    fail('런타임 스냅샷의 playback 정보가 유효하지 않습니다.', 2, { reason: 'MALFORMED_STATE' })
  }
  if (!value.currentRecord || !value.baselineRecord || !Array.isArray(value.history)) {
    fail('런타임 스냅샷에 현재 record, baseline 또는 history가 없습니다.', 2, { reason: 'MALFORMED_STATE' })
  }
  if (value.incident !== null) {
    if (!value.incident || typeof value.incident !== 'object') {
      fail('런타임 스냅샷의 incident 정보가 유효하지 않습니다.', 2, { reason: 'MALFORMED_STATE' })
    }
    acceptanceTargetFor(String(value.incident.id ?? ''))
    if (!Number.isFinite(value.incident.triggeredAtSecond) || !Number.isFinite(value.incident.triggeredAtEpochMs)) {
      fail('런타임 스냅샷의 trigger 시점이 유효하지 않습니다.', 2, { reason: 'MALFORMED_STATE' })
    }
  }
  return value
}

export function buildEvidenceSnapshot(state) {
  const normalized = normalizeRuntimeState(state)
  const serviceEntries = Object.entries(normalized.currentRecord.services ?? {})
  const affectedServices = serviceEntries
    .filter(([, metrics]) => metrics.status !== 'operational')
    .map(([service, metrics]) => ({
      service,
      status: metrics.status,
      p95LatencyMs: metrics.p95LatencyMs,
      errorRatePct: metrics.errorRatePct,
    }))

  const firstAbnormalRecord = normalized.history.find((record) =>
    Object.values(record.services ?? {}).some((metrics) => metrics.status !== 'operational'))
  const firstAbnormalServices = firstAbnormalRecord
    ? Object.entries(firstAbnormalRecord.services)
      .filter(([, metrics]) => metrics.status !== 'operational')
      .map(([service, metrics]) => ({
        service,
        status: metrics.status,
        p95LatencyMs: metrics.p95LatencyMs,
        errorRatePct: metrics.errorRatePct,
      }))
    : []

  const serviceDeltas = Object.fromEntries(serviceEntries.map(([service, metrics]) => {
    const baseline = normalized.baselineRecord.services?.[service] ?? {}
    return [service, {
      status: { baseline: baseline.status ?? null, current: metrics.status ?? null },
      p95LatencyMs: {
        baseline: baseline.p95LatencyMs ?? null,
        current: metrics.p95LatencyMs ?? null,
        delta: Number((Number(metrics.p95LatencyMs ?? 0) - Number(baseline.p95LatencyMs ?? 0)).toFixed(2)),
      },
      errorRatePct: {
        baseline: baseline.errorRatePct ?? null,
        current: metrics.errorRatePct ?? null,
        delta: Number((Number(metrics.errorRatePct ?? 0) - Number(baseline.errorRatePct ?? 0)).toFixed(2)),
      },
    }]
  }))

  const funnelDelta = Object.fromEntries(Object.entries(normalized.currentRecord.funnel ?? {}).map(([metric, value]) => {
    const baseline = Number(normalized.baselineRecord.funnel?.[metric] ?? 0)
    return [metric, {
      baseline,
      current: value,
      delta: Number((Number(value) - baseline).toFixed(2)),
    }]
  }))

  return {
    snapshot_type: normalized.incident ? 'active_hidden_incident' : 'healthy_baseline',
    incident_run_id: normalized.runId ?? null,
    captured_at: normalized.capturedAt,
    playback: normalized.playback,
    first_abnormal_signal: firstAbnormalRecord ? {
      second: firstAbnormalRecord.second,
      phase: firstAbnormalRecord.scenario?.phase ?? null,
      services: firstAbnormalServices,
    } : null,
    affected_services: affectedServices,
    service_deltas: serviceDeltas,
    funnel_deltas: funnelDelta,
    trace_events: (normalized.currentRecord.events ?? []).map((event) => ({
      observedAt: event.observedAt,
      eventType: event.eventType,
      correlationId: event.correlationId,
    })),
    confirmed_observation: '현재 로컬 합성 런타임에서 자동 수집한 값',
    hypothesis: null,
    evidence_source: path.relative(projectRoot, runtimeStatePath),
  }
}

async function readRuntimeState() {
  let raw
  try {
    raw = await readFile(runtimeStatePath, 'utf8')
  } catch (error) {
    fail('대시보드 런타임 스냅샷이 없습니다. 실행 중인 로컬 화면에서 숨은 장애를 먼저 트리거하세요.', 2, {
      reason: 'STATE_NOT_FOUND',
      path: runtimeStatePath,
      cause: error instanceof Error ? error.message : String(error),
    })
  }
  try {
    return normalizeRuntimeState(JSON.parse(raw))
  } catch (error) {
    if (error?.exitCode) throw error
    fail('대시보드 런타임 스냅샷 JSON이 손상되었습니다.', 2, { reason: 'MALFORMED_STATE' })
  }
}

function tail(value, lines = 24) {
  return String(value ?? '').trim().split('\n').slice(-lines).join('\n')
}

function runStage(name, command, args) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 10 * 1024 * 1024,
  })
  const exitCode = typeof result.status === 'number' ? result.status : 3
  return {
    name,
    passed: exitCode === 0,
    exit_code: exitCode,
    command: [command, ...args].join(' '),
    stdout: tail(result.stdout),
    stderr: tail(result.stderr || result.error?.message),
  }
}

export function validationPlanFor(incidentId) {
  const vitestPackagePath = fileURLToPath(import.meta.resolve('vitest/package.json'))
  const vitestEntry = path.join(path.dirname(vitestPackagePath), 'vitest.mjs')
  return [
    ['runtime_bridge', process.execPath, ['--test', 'scripts/incident-workflow.test.mjs']],
    ['active_incident_acceptance', process.execPath, [vitestEntry, 'run', acceptanceTargetFor(incidentId)]],
    ['synthetic_data', process.execPath, ['scripts/validate-journey-data.mjs']],
    ['baseline_regression', process.execPath, [vitestEntry, 'run', 'src', '--exclude', '**/*.exercise.test.ts']],
    ['production_build', process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']],
  ]
}

async function runValidation() {
  const initialState = await readRuntimeState()
  if (!initialState.incident) {
    fail('활성 숨은 장애가 없습니다. 대시보드에서 장애를 트리거한 뒤 같은 명령을 다시 실행하세요.', 2, {
      reason: 'NO_ACTIVE_INCIDENT',
    })
  }

  const stages = []
  for (const [name, command, args] of validationPlanFor(initialState.incident.id)) {
    const stage = runStage(name, command, args)
    stages.push(stage)
    if (!stage.passed) break
  }

  const latestState = await readRuntimeState()
  const runtimeRecoveryObserved = Boolean(
    latestState.incident
    && latestState.runId === initialState.runId
    && latestState.currentRecord?.scenario?.phase === 'recovered'
    && Object.values(latestState.currentRecord?.services ?? {}).every((metrics) => metrics.status === 'operational'),
  )
  const allStagesPassed = stages.length === validationPlanFor(initialState.incident.id).length
    && stages.every((stage) => stage.passed)
  const remainingDelta = []
  if (!allStagesPassed) remainingDelta.push('첫 실패 stage의 코드 또는 테스트 결과를 확인해야 합니다.')
  if (!runtimeRecoveryObserved) {
    remainingDelta.push('동일 seed 화면에서 Reset → 실습용 장애 발생 후 회복 상태를 다시 수집해야 합니다.')
  }

  const result = {
    overall_passed: allStagesPassed && runtimeRecoveryObserved,
    incident_run_id: initialState.runId ?? null,
    command_contract: '장애 종류와 관계없이 npm run incident:validate 하나를 사용',
    stages,
    runtime_recovery_observed: runtimeRecoveryObserved,
    remaining_delta: remainingDelta,
  }
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  return result.overall_passed ? 0 : 1
}

async function main() {
  const mode = process.argv[2]
  try {
    if (mode === 'snapshot') {
      process.stdout.write(`${JSON.stringify(buildEvidenceSnapshot(await readRuntimeState()), null, 2)}\n`)
      return
    }
    if (mode === 'validate') {
      process.exitCode = await runValidation()
      return
    }
    fail('사용법: npm run incident:snapshot 또는 npm run incident:validate', 2, { reason: 'UNKNOWN_MODE' })
  } catch (error) {
    process.stdout.write(`${JSON.stringify({
      overall_passed: false,
      error: error instanceof Error ? error.message : String(error),
      ...((error && typeof error === 'object' && error.details) || {}),
    }, null, 2)}\n`)
    process.exitCode = Number(error?.exitCode ?? 2)
  }
}

const invokedUrl = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : ''
if (import.meta.url === invokedUrl) await main()
