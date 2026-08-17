type RuntimeIncident = { triggeredAtEpochMs?: number } | null

export type RuntimeStateEnvelope = {
  incident?: RuntimeIncident
  resetAtEpochMs?: number
  [key: string]: unknown
}

const timestamp = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0

export function selectRuntimeState(
  existing: RuntimeStateEnvelope,
  incoming: RuntimeStateEnvelope,
): RuntimeStateEnvelope {
  const existingIncident = existing.incident ?? null
  const incomingIncident = incoming.incident ?? null
  const existingResetAt = timestamp(existing.resetAtEpochMs)
  const incomingResetAt = timestamp(incoming.resetAtEpochMs)
  const existingTriggeredAt = timestamp(existingIncident?.triggeredAtEpochMs)
  const incomingTriggeredAt = timestamp(incomingIncident?.triggeredAtEpochMs)

  if (existingIncident) {
    if (!incomingIncident && incomingResetAt <= Math.max(existingResetAt, existingTriggeredAt)) return existing
    if (incomingIncident && incomingTriggeredAt < existingTriggeredAt) return existing
  } else {
    if (incomingIncident && incomingTriggeredAt <= existingResetAt) return existing
    if (!incomingIncident && incomingResetAt < existingResetAt) return existing
  }

  return incoming
}
