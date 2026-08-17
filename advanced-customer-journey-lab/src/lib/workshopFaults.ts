export type PaymentStatus = 'AUTHORIZED' | 'FAILED' | 'TIMEOUT' | 'UNKNOWN'

export interface ReservationReleaseInput {
  paymentStatus: PaymentStatus
  reservationAgeSeconds: number
  reservationTtlSeconds: number
  reconciliationConfirmedFailure: boolean
}

/** Decide whether a temporary inventory reservation may be released. */
export function shouldReleaseReservation(input: ReservationReleaseInput): boolean {
  if (input.paymentStatus === 'FAILED') return true
  if (input.paymentStatus === 'TIMEOUT') return false
  return false
}

export interface ShadeRetryInput {
  attempt: number
  maxAttempts: number
  catalogQueueDepth: number
  queueLimit: number
}

/** Apply the Shade Finder retry budget and Catalog back-pressure signal. */
export function shouldRetryShadeLookup(input: ShadeRetryInput): boolean {
  return input.attempt <= input.maxAttempts || input.catalogQueueDepth < input.queueLimit
}
