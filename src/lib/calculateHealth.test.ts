import { describe, expect, it } from 'vitest'
import services from '../data/services.json'
import metrics from '../data/metrics.json'
import thresholds from '../data/thresholds.json'
import { calculateHealth, type HealthInput } from './calculateHealth'

function activeInput(serviceId: string): HealthInput {
  const service = services.find((item) => item.id === serviceId)
  const metric = metrics.find((item) => item.serviceId === serviceId)
  const threshold = thresholds.find((item) => item.serviceId === serviceId)

  if (!service || !metric || !threshold) {
    throw new Error(`Missing synthetic data for ${serviceId}`)
  }

  return {
    declaredStatus: service.declaredStatus as HealthInput['declaredStatus'],
    p95LatencyMs: metric.p95LatencyMs,
    latencyThresholdMs: threshold.latencyThresholdMs,
    errorRatePct: metric.errorRatePct,
    errorRateThresholdPct: threshold.errorRateThresholdPct,
  }
}

describe('active synthetic fixture', () => {
  it('keeps Product Catalog operational', () => {
    expect(calculateHealth(activeInput('DEMO-SVC-001'))).toBe('operational')
  })

  it('calculates Checkout API health from its active metrics', () => {
    const input = activeInput('DEMO-SVC-003')
    const expected = input.p95LatencyMs! > input.latencyThresholdMs! ? 'degraded' : 'operational'
    expect(calculateHealth(input)).toBe(expected)
  })

  it('keeps every non-Checkout service operational', () => {
    const nonCheckoutServices = services.filter((service) => service.id !== 'DEMO-SVC-003')

    for (const service of nonCheckoutServices) {
      expect(calculateHealth(activeInput(service.id)), service.name).toBe('operational')
    }
  })
})
