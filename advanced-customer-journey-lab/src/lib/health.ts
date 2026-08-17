import type { HealthStatus } from '../types'

export interface HealthInput {
  declaredStatus?: HealthStatus
  p95LatencyMs: number
  errorRatePct: number
  latencyThresholdMs: number
  errorRateThresholdPct: number
}

const requiredNumbers: Array<keyof Omit<HealthInput, 'declaredStatus'>> = [
  'p95LatencyMs',
  'errorRatePct',
  'latencyThresholdMs',
  'errorRateThresholdPct',
]

export function calculateHealth(input: HealthInput): HealthStatus {
  for (const field of requiredNumbers) {
    if (!Number.isFinite(input[field])) throw new Error(`Missing or invalid required health metric: ${field}`)
  }

  if (input.declaredStatus === 'down') return 'down'
  if (
    input.p95LatencyMs > input.latencyThresholdMs ||
    input.errorRatePct > input.errorRateThresholdPct ||
    input.declaredStatus === 'degraded'
  ) return 'degraded'
  return 'operational'
}
