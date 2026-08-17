import { describe, expect, it } from 'vitest'
import { selectRuntimeState, type RuntimeStateEnvelope } from './runtimeState'

const state = (incidentAt: number | null, resetAtEpochMs = 0, marker = ''): RuntimeStateEnvelope => ({
  marker,
  resetAtEpochMs,
  incident: incidentAt === null ? null : { triggeredAtEpochMs: incidentAt },
})

describe('selectRuntimeState', () => {
  it('accepts an explicit Reset newer than the active incident', () => {
    expect(selectRuntimeState(state(100, 0, 'incident'), state(null, 101, 'reset')).marker).toBe('reset')
  })

  it('keeps the incident when a fresh client only posts an unversioned baseline', () => {
    expect(selectRuntimeState(state(100, 0, 'incident'), state(null, 0, 'baseline')).marker).toBe('incident')
  })

  it('does not let a stale incident overwrite a newer Reset', () => {
    expect(selectRuntimeState(state(null, 101, 'reset'), state(100, 0, 'stale incident')).marker).toBe('reset')
  })

  it('continues accepting updates for the same active incident', () => {
    expect(selectRuntimeState(state(100, 0, 'old metrics'), state(100, 0, 'new metrics')).marker).toBe('new metrics')
  })
})
