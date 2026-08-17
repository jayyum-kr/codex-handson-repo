import { describe, expect, it } from 'vitest'
import { shouldReleaseReservation } from './workshopFaults'

describe('hidden incident acceptance: reservation reconciliation', () => {
  it('releases a timed-out reservation after reconciliation confirms payment failure', () => {
    expect(shouldReleaseReservation({
      paymentStatus: 'TIMEOUT',
      reservationAgeSeconds: 91,
      reservationTtlSeconds: 90,
      reconciliationConfirmedFailure: true,
    })).toBe(true)
  })

  it('keeps a timed-out reservation when reconciliation has not confirmed failure', () => {
    expect(shouldReleaseReservation({
      paymentStatus: 'TIMEOUT',
      reservationAgeSeconds: 120,
      reservationTtlSeconds: 90,
      reconciliationConfirmedFailure: false,
    })).toBe(false)
  })

  it('keeps a timed-out reservation exactly at the TTL boundary', () => {
    expect(shouldReleaseReservation({
      paymentStatus: 'TIMEOUT',
      reservationAgeSeconds: 90,
      reservationTtlSeconds: 90,
      reconciliationConfirmedFailure: true,
    })).toBe(false)
  })
})
