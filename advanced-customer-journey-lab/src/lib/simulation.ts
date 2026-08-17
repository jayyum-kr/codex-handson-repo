import { shouldReleaseReservation, shouldRetryShadeLookup } from './workshopFaults'
import type { ActiveIncident, JourneyRecord, ScenarioId } from '../types'

const copy = (record: JourneyRecord): JourneyRecord => structuredClone(record)

export function findScenarioStart(records: JourneyRecord[], id: ScenarioId): number {
  const index = records.findIndex((record) => record.scenario.id === id && record.scenario.active)
  return index >= 0 ? index : 0
}

function applyRepairAwareBehavior(record: JourneyRecord, baseline: JourneyRecord, id: ScenarioId) {
  if (id === 'DEMO-INC-CHECKOUT-HOLD') {
    const elapsedSeconds = record.scenario.elapsedSeconds ?? 0
    const releaseAllowed = shouldReleaseReservation({
      paymentStatus: 'TIMEOUT',
      reservationAgeSeconds: elapsedSeconds,
      reservationTtlSeconds: 90,
      reconciliationConfirmedFailure: elapsedSeconds >= 90,
    })

    if (releaseAllowed && elapsedSeconds >= 90) {
      record.services.checkoutAPI = structuredClone(baseline.services.checkoutAPI)
      record.services.paymentAPI = structuredClone(baseline.services.paymentAPI)
      record.services.inventoryReservation = structuredClone(baseline.services.inventoryReservation)
      record.services.productCatalog.falseSoldOutSkuCount = baseline.services.productCatalog.falseSoldOutSkuCount
      record.funnel = structuredClone(baseline.funnel)
      record.events = structuredClone(baseline.events)
      record.scenario.phase = 'recovered'
      record.scenario.active = false
    }
  }

  if (id === 'DEMO-INC-SHADE-FANOUT') {
    const retryAllowed = shouldRetryShadeLookup({
      attempt: 4,
      maxAttempts: 2,
      catalogQueueDepth: 25,
      queueLimit: 120,
    })

    if (!retryAllowed) {
      record.services.shadeFinder = structuredClone(baseline.services.shadeFinder)
      record.services.productCatalog = structuredClone(baseline.services.productCatalog)
      record.funnel = structuredClone(baseline.funnel)
      record.events = structuredClone(baseline.events)
      record.scenario.phase = 'recovered'
      record.scenario.active = false
    }
  }
}

export function resolveJourneyRecord(
  baselineRecords: JourneyRecord[],
  variants: Record<ScenarioId, JourneyRecord[]>,
  currentSecond: number,
  incident: ActiveIncident | null,
): JourneyRecord {
  const baseline = baselineRecords[currentSecond % baselineRecords.length]
  if (!incident) return copy(baseline)

  const elapsed = Math.max(0, currentSecond - incident.triggeredAtSecond)
  const variant = variants[incident.id]
  const start = findScenarioStart(variant, incident.id)
  const variantIndex = Math.min(start + elapsed, variant.length - 1)
  const resolved = copy(variant[variantIndex])

  resolved.second = baseline.second
  resolved.observedAt = baseline.observedAt
  resolved.scenario.elapsedSeconds = elapsed
  resolved.events = resolved.events.map((event) => ({ ...event, observedAt: resolved.observedAt }))
  applyRepairAwareBehavior(resolved, baseline, incident.id)
  return resolved
}

function stableHash(value: string) {
  let hash = 2166136261
  for (const character of value) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function chooseIncident(preference: string | null, seed: string): ScenarioId {
  if (preference === 'checkout-hold') return 'DEMO-INC-CHECKOUT-HOLD'
  if (preference === 'shade-fanout') return 'DEMO-INC-SHADE-FANOUT'
  return stableHash(seed) % 2 === 0 ? 'DEMO-INC-CHECKOUT-HOLD' : 'DEMO-INC-SHADE-FANOUT'
}

export function formatClock(second: number) {
  const minutes = Math.floor(second / 60)
  const seconds = second % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
