export type HealthStatus = 'operational' | 'degraded' | 'down'
export type ScenarioId = 'DEMO-INC-CHECKOUT-HOLD' | 'DEMO-INC-SHADE-FANOUT'
export type ScenarioPhase = 'baseline' | 'ramp' | 'impact' | 'recovery' | 'recovered'

export interface CampaignContext {
  code: string
  name: string
  channel: string
  source: string
  tags: string[]
}

export interface CommonServiceMetrics {
  status: HealthStatus
  p95LatencyMs: number
  errorRatePct: number
}

export interface JourneyServices {
  campaignCMS: CommonServiceMetrics & {
    publishQueueDepth: number
    activeCampaigns: number
  }
  webTraffic: CommonServiceMetrics & {
    requestsPerSecond: number
    concurrentSessions: number
  }
  storefront: CommonServiceMetrics & {
    pageViewsPerSecond: number
    activeSessions: number
  }
  productCatalog: CommonServiceMetrics & {
    cacheHitRatePct: number
    dbQueriesPerSecond: number
    dbPoolUtilizationPct: number
    falseSoldOutSkuCount: number
  }
  shadeFinder: CommonServiceMetrics & {
    requestsPerSecond: number
    retryRatePct: number
    fanoutPerRequest: number
    queueDepth: number
  }
  checkoutAPI: CommonServiceMetrics & {
    requestsPerSecond: number
    timeoutRatePct: number
    pendingOrders: number
  }
  paymentAPI: CommonServiceMetrics & {
    authorizationsPerSecond: number
    timeoutRatePct: number
    unknownOutcomeCount: number
  }
  inventoryReservation: CommonServiceMetrics & {
    activeHolds: number
    staleHolds: number
    releaseFailureRatePct: number
    availableUnits: number
  }
}

export interface JourneyFunnel {
  arrivalsPerSecond: number
  catalogViewsPerSecond: number
  shadeSessionsPerSecond: number
  addToCartPerSecond: number
  checkoutStartsPerSecond: number
  paymentSuccessPerSecond: number
  ordersConfirmedPerSecond: number
  inventoryReservationsPerSecond: number
}

export interface JourneyEvent {
  eventType: string
  observedAt: string
  sessionId: string
  correlationId: string
  productId: string
  shadeId?: string
  cartId?: string
  orderIntentId?: string
  paymentIntentId?: string
  reservationId?: string
}

export interface JourneyRecord {
  second: number
  observedAt: string
  campaign: CampaignContext
  services: JourneyServices
  funnel: JourneyFunnel
  events: JourneyEvent[]
  scenario: {
    id: ScenarioId | 'DEMO-SCENARIO-HEALTHY'
    phase: ScenarioPhase
    active: boolean
    elapsedSeconds: number | null
  }
}

export interface ActiveIncident {
  id: ScenarioId
  triggeredAtSecond: number
  triggeredAtEpochMs: number
}

export type ServiceKey = keyof JourneyServices

export interface JourneyNodeDefinition {
  key: ServiceKey
  label: string
  area: string
  dataContract: string
  primaryMetric: (record: JourneyRecord) => string
  secondaryMetric: (record: JourneyRecord) => string
}

export interface GuideStep {
  id: string
  step: number
  title: string
  durationMinutes: number
  objective: string
  actions: string[]
  prompt: string
  expectedOutput: string[] | string
  completion: string[]
  recovery: string[]
}
