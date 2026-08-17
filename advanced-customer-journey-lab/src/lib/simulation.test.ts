import { describe, expect, it } from 'vitest'
import { chooseIncident, formatClock } from './simulation'

describe('deterministic scenario assignment', () => {
  it('keeps the same assignment for the same participant seed', () => {
    const first = chooseIncident(null, 'DEMO-SEAT-17')
    expect(chooseIncident(null, 'DEMO-SEAT-17')).toBe(first)
  })

  it('honors facilitator variant overrides', () => {
    expect(chooseIncident('checkout-hold', 'any-seed')).toBe('DEMO-INC-CHECKOUT-HOLD')
    expect(chooseIncident('shade-fanout', 'any-seed')).toBe('DEMO-INC-SHADE-FANOUT')
  })
})

describe('simulation clock', () => {
  it('formats a 1-second cursor as mm:ss', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(3599)).toBe('59:59')
  })
})
