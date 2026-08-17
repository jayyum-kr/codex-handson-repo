import { describe, expect, it } from 'vitest'
import { shouldReleaseReservation, shouldRetryShadeLookup } from './workshopFaults'

describe('workshop fault helpers baseline behavior', () => {
  it('releases an explicitly failed payment reservation', () => {
    expect(shouldReleaseReservation({
      paymentStatus: 'FAILED',
      reservationAgeSeconds: 2,
      reservationTtlSeconds: 90,
      reconciliationConfirmedFailure: true,
    })).toBe(true)
  })

  it.each(['AUTHORIZED', 'UNKNOWN'] as const)('does not release %s solely because TTL elapsed', (paymentStatus) => {
    expect(shouldReleaseReservation({
      paymentStatus,
      reservationAgeSeconds: 180,
      reservationTtlSeconds: 90,
      reconciliationConfirmedFailure: false,
    })).toBe(false)
  })

  it('allows an early retry while the catalog queue is healthy', () => {
    expect(shouldRetryShadeLookup({
      attempt: 1,
      maxAttempts: 2,
      catalogQueueDepth: 20,
      queueLimit: 120,
    })).toBe(true)
  })
})
