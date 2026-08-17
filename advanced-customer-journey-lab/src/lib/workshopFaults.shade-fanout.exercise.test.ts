import { describe, expect, it } from 'vitest'
import { shouldRetryShadeLookup } from './workshopFaults'

describe('hidden incident acceptance: bounded retry', () => {
  it('stops retries when the retry budget is exhausted', () => {
    expect(shouldRetryShadeLookup({
      attempt: 4,
      maxAttempts: 2,
      catalogQueueDepth: 48,
      queueLimit: 120,
    })).toBe(false)
  })
})
