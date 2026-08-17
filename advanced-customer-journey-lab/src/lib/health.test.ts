import { describe, expect, it } from 'vitest'
import { calculateHealth } from './health'

const baseline = {
  p95LatencyMs: 400,
  errorRatePct: 0.5,
  latencyThresholdMs: 800,
  errorRateThresholdPct: 2,
}

describe('calculateHealth', () => {
  it('gives explicit down the highest priority', () => {
    expect(calculateHealth({ ...baseline, declaredStatus: 'down' })).toBe('down')
  })

  it('degrades on strict latency or error threshold exceedance', () => {
    expect(calculateHealth({ ...baseline, p95LatencyMs: 801 })).toBe('degraded')
    expect(calculateHealth({ ...baseline, errorRatePct: 2.01 })).toBe('degraded')
  })

  it('keeps threshold equality operational', () => {
    expect(calculateHealth({ ...baseline, p95LatencyMs: 800, errorRatePct: 2 })).toBe('operational')
  })

  it('throws when a required synthetic metric is missing', () => {
    expect(() => calculateHealth({ ...baseline, p95LatencyMs: Number.NaN })).toThrow('p95LatencyMs')
  })
})
