import assert from 'node:assert/strict'
import test from 'node:test'
import {
  acceptanceTargetFor,
  buildEvidenceSnapshot,
  normalizeRuntimeState,
  validationPlanFor,
} from './incident-workflow.mjs'

function record(status = 'operational') {
  return {
    second: 12,
    observedAt: '2026-08-17T00:00:12.000Z',
    services: {
      checkoutAPI: { status, p95LatencyMs: status === 'operational' ? 400 : 1400, errorRatePct: 0.2 },
    },
    funnel: { checkoutStartsPerSecond: status === 'operational' ? 10 : 4 },
    events: [{
      observedAt: '2026-08-17T00:00:12.000Z',
      eventType: 'CHECKOUT_STARTED',
      correlationId: 'DEMO-CORR-1',
    }],
    scenario: { phase: status === 'operational' ? 'baseline' : 'impact' },
  }
}

function state(incidentId = null, status = 'operational') {
  return {
    schemaVersion: 1,
    capturedAt: '2026-08-17T00:00:12.000Z',
    clientId: 'DEMO-CLIENT-1',
    runId: incidentId ? 'DEMO-RUN-1' : null,
    playback: { currentSecond: 12, running: true, speed: 1 },
    incident: incidentId ? { id: incidentId, triggeredAtSecond: 2, triggeredAtEpochMs: 1770000000000 } : null,
    baselineRecord: record('operational'),
    currentRecord: record(status),
    history: [record('operational'), record(status)],
  }
}

test('maps checkout hold internally without participant input', () => {
  assert.match(acceptanceTargetFor('DEMO-INC-CHECKOUT-HOLD'), /checkout-hold/)
})

test('maps shade fan-out internally without participant input', () => {
  assert.match(acceptanceTargetFor('DEMO-INC-SHADE-FANOUT'), /shade-fanout/)
})

test('rejects an unknown incident instead of running every acceptance', () => {
  assert.throws(() => acceptanceTargetFor('DEMO-INC-UNKNOWN'), /매핑할 수 없습니다/)
})

test('accepts a healthy runtime snapshot', () => {
  assert.equal(normalizeRuntimeState(state()).incident, null)
})

test('rejects malformed runtime state', () => {
  assert.throws(() => normalizeRuntimeState({ schemaVersion: 1 }), /schemaVersion 또는 capturedAt/)
})

test('builds evidence without exposing an A/B choice field', () => {
  const snapshot = buildEvidenceSnapshot(state('DEMO-INC-CHECKOUT-HOLD', 'degraded'))
  assert.equal(snapshot.snapshot_type, 'active_hidden_incident')
  assert.equal(snapshot.affected_services[0].service, 'checkoutAPI')
  assert.equal(Object.hasOwn(snapshot, 'scenario_id'), false)
})

test('validation plan contains exactly one active acceptance', () => {
  const checkoutPlan = validationPlanFor('DEMO-INC-CHECKOUT-HOLD')
  const shadePlan = validationPlanFor('DEMO-INC-SHADE-FANOUT')
  assert.equal(checkoutPlan.filter(([name]) => name === 'active_incident_acceptance').length, 1)
  assert.match(checkoutPlan[1][2].at(-1), /checkout-hold/)
  assert.match(shadePlan[1][2].at(-1), /shade-fanout/)
})
