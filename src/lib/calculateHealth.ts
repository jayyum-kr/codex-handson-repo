export type HealthStatus = 'operational' | 'degraded' | 'down'

export interface HealthInput {
  declaredStatus: HealthStatus
  p95LatencyMs?: number
  latencyThresholdMs?: number
  errorRatePct?: number
  errorRateThresholdPct?: number
}

// INTENTIONAL WORKSHOP DEFECT: observed metrics are ignored.
export function calculateHealth(input: HealthInput): HealthStatus {
  return input.declaredStatus
}
