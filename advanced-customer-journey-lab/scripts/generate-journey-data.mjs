import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDir, '..')
const dataDir = path.join(projectRoot, 'data')
const metadata = JSON.parse(readFileSync(path.join(dataDir, 'scenarios.json'), 'utf8'))

const OUTPUTS = {
  'DEMO-SCENARIO-HEALTHY': 'journey-60m.json',
  'DEMO-INC-CHECKOUT-HOLD': 'journey-60m.checkout-hold.json',
  'DEMO-INC-SHADE-FANOUT': 'journey-60m.shade-fanout.json',
}

const ALIASES = {
  healthy: 'DEMO-SCENARIO-HEALTHY',
  baseline: 'DEMO-SCENARIO-HEALTHY',
  'checkout-hold': 'DEMO-INC-CHECKOUT-HOLD',
  'shade-fanout': 'DEMO-INC-SHADE-FANOUT',
}

const SERVICE_KEYS = metadata.serviceOrder
const PRODUCTS = [
  { productId: 'DEMO-PRODUCT-FOUNDATION-001', shadeId: 'DEMO-SHADE-21N1' },
  { productId: 'DEMO-PRODUCT-CUSHION-002', shadeId: 'DEMO-SHADE-23C1' },
  { productId: 'DEMO-PRODUCT-LIP-003', shadeId: 'DEMO-SHADE-ROSE-04' },
  { productId: 'DEMO-PRODUCT-CONCEALER-004', shadeId: 'DEMO-SHADE-17N1' },
]

function parseArgs(argv) {
  const options = {
    scenario: 'all',
    seed: metadata.defaultSeed,
    start: metadata.startObservedAt,
    output: null,
  }

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--scenario') options.scenario = argv[++index]
    else if (argument === '--seed') options.seed = Number(argv[++index])
    else if (argument === '--start') options.start = argv[++index]
    else if (argument === '--output') options.output = argv[++index]
    else if (argument === '--help') {
      console.log('Usage: node scripts/generate-journey-data.mjs [--scenario all|healthy|checkout-hold|shade-fanout] [--seed N] [--start ISO] [--output FILE]')
      process.exit(0)
    } else {
      throw new Error(`Unknown argument: ${argument}`)
    }
  }

  if (!Number.isInteger(options.seed)) throw new Error('--seed must be an integer')
  if (!Number.isFinite(Date.parse(options.start))) throw new Error('--start must be an ISO timestamp')
  if (options.output && options.scenario === 'all') throw new Error('--output requires one --scenario')
  return options
}

function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

const round1 = (value) => Math.round(value * 10) / 10
const round2 = (value) => Math.round(value * 100) / 100
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value))
const smoothstep = (value) => {
  const progress = clamp(value, 0, 1)
  return progress * progress * (3 - 2 * progress)
}

function jitter(random, magnitude = 1) {
  return (random() - 0.5) * 2 * magnitude
}

function campaignTrafficMultiplier(second) {
  if (second < 600) return 0.68 + (second / 600) * 0.32
  if (second < 900) return 1 + ((second - 600) / 300) * 0.85
  if (second < 1800) return 1.85 + Math.sin(second / 47) * 0.08
  if (second < 3000) return 1.55 + Math.sin(second / 71) * 0.06
  return 1.55 - ((second - 3000) / 600) * 0.72
}

function campaignSource(second) {
  const slot = second % 100
  if (slot < 35) return { channel: 'paid-social', source: 'instagram', tag: 'DEMO-SNS-INSTAGRAM' }
  if (slot < 60) return { channel: 'messaging', source: 'kakao', tag: 'DEMO-SNS-KAKAO' }
  if (slot < 80) return { channel: 'paid-search', source: 'search', tag: 'DEMO-SEARCH' }
  if (slot < 92) return { channel: 'direct', source: 'direct', tag: 'DEMO-DIRECT' }
  return { channel: 'video', source: 'youtube', tag: 'DEMO-SNS-YOUTUBE' }
}

function scenarioDefinition(scenarioId) {
  return metadata.scenarios.find((scenario) => scenario.id === scenarioId) ?? null
}

function scenarioState(scenarioId, second) {
  const definition = scenarioDefinition(scenarioId)
  if (!definition) {
    return {
      id: 'DEMO-SCENARIO-HEALTHY',
      phase: 'baseline',
      active: false,
      elapsedSeconds: null,
      intensity: 0,
    }
  }

  const elapsedSeconds = second >= definition.startSecond ? second - definition.startSecond : null
  if (second < definition.startSecond) {
    return { id: scenarioId, phase: 'baseline', active: false, elapsedSeconds, intensity: 0 }
  }
  if (second < definition.peakStartSecond) {
    const progress = (second - definition.startSecond) / (definition.peakStartSecond - definition.startSecond - 1)
    return { id: scenarioId, phase: 'ramp', active: true, elapsedSeconds, intensity: smoothstep(progress) }
  }
  if (second <= definition.peakEndSecond) {
    const pulse = 0.94 + Math.sin((second - definition.peakStartSecond) / 17) * 0.06
    return { id: scenarioId, phase: 'impact', active: true, elapsedSeconds, intensity: pulse }
  }
  if (second <= definition.recoveryEndSecond) {
    const progress = (second - definition.recoveryStartSecond) / (definition.recoveryEndSecond - definition.recoveryStartSecond)
    return { id: scenarioId, phase: 'recovery', active: true, elapsedSeconds, intensity: 1 - smoothstep(progress) }
  }
  return { id: scenarioId, phase: 'recovered', active: false, elapsedSeconds, intensity: 0 }
}

function calculateStatus(serviceKey, service) {
  const threshold = metadata.thresholds[serviceKey]
  if (service.p95LatencyMs > threshold.p95LatencyMs || service.errorRatePct > threshold.errorRatePct) {
    return 'degraded'
  }
  return 'operational'
}

function traceEnvelope(cycle) {
  const suffix = String(cycle).padStart(4, '0')
  const product = PRODUCTS[cycle % PRODUCTS.length]
  return {
    sessionId: `DEMO-SESSION-${suffix}`,
    correlationId: `DEMO-CORR-${suffix}`,
    productId: product.productId,
    shadeId: product.shadeId,
    cartId: `DEMO-CART-${suffix}`,
    orderIntentId: `DEMO-ORDERINTENT-${suffix}`,
    paymentIntentId: `DEMO-PAYMENTINTENT-${suffix}`,
    reservationId: `DEMO-RESERVATION-${suffix}`,
  }
}

function buildEvents(second, observedAt, scenarioId) {
  const cycleLength = 12
  const cycle = Math.floor(second / cycleLength)
  const offset = second % cycleLength
  const envelope = traceEnvelope(cycle)
  const decisionSecond = cycle * cycleLength + (scenarioId === 'DEMO-INC-SHADE-FANOUT' ? 4 : 9)
  const traceState = scenarioState(scenarioId, decisionSecond)
  const incidentPath = traceState.active && traceState.intensity > 0.15

  const event = (eventType, stage = offset) => {
    const trace = {
      eventType,
      observedAt,
      sessionId: envelope.sessionId,
      correlationId: envelope.correlationId,
      productId: envelope.productId,
    }
    if (stage >= 3) trace.shadeId = envelope.shadeId
    if (stage >= 5) trace.cartId = envelope.cartId
    if (stage >= 6) trace.orderIntentId = envelope.orderIntentId
    if (stage >= 7) trace.reservationId = envelope.reservationId
    if (stage >= 8) trace.paymentIntentId = envelope.paymentIntentId
    return trace
  }

  if (offset === 0) return [event('SESSION_STARTED')]
  if (offset === 1) return [event('CAMPAIGN_ATTRIBUTED')]
  if (offset === 2) return [event('PRODUCT_CATALOG_VIEWED')]
  if (offset === 3) return [event('SHADE_PERSONALIZATION_REQUESTED')]
  if (offset === 4) {
    if (scenarioId === 'DEMO-INC-SHADE-FANOUT' && incidentPath) {
      return [event('SHADE_PERSONALIZATION_RETRY'), event('PRODUCT_CATALOG_FANOUT_LOOKUP')]
    }
    return [event('SHADE_RECOMMENDATION_RETURNED')]
  }
  if (offset === 5) {
    if (scenarioId === 'DEMO-INC-SHADE-FANOUT' && incidentPath) {
      return [event('SHADE_FALLBACK_SELECTED'), event('CART_ITEM_ADDED')]
    }
    return [event('CART_ITEM_ADDED')]
  }
  if (offset === 6) return [event('ORDER_INTENT_CREATED')]
  if (offset === 7) return [event('INVENTORY_RESERVED')]
  if (offset === 8) return [event('PAYMENT_AUTH_REQUESTED')]
  if (offset === 9) {
    if (scenarioId === 'DEMO-INC-CHECKOUT-HOLD' && incidentPath) return [event('PAYMENT_AUTH_TIMEOUT')]
    return [event('PAYMENT_AUTH_SUCCEEDED')]
  }
  if (offset === 10) {
    if (scenarioId === 'DEMO-INC-CHECKOUT-HOLD' && incidentPath) {
      return [event(traceState.phase === 'recovery' ? 'INVENTORY_RESERVATION_RELEASED' : 'INVENTORY_RESERVATION_STALE')]
    }
    return [event('ORDER_CONFIRMED')]
  }
  if (scenarioId === 'DEMO-INC-CHECKOUT-HOLD' && incidentPath) {
    return [event(traceState.phase === 'recovery' ? 'ORDER_CANCELLED' : 'ORDER_CONFIRMATION_SKIPPED')]
  }
  return [event('INVENTORY_COMMITTED')]
}

function createBaselineRecord(second, observedAt, random) {
  const traffic = campaignTrafficMultiplier(second)
  const source = campaignSource(second)
  const wave = 1 + Math.sin(second / 31) * 0.035 + jitter(random, 0.025)
  const arrivals = round2(18 * traffic * wave)
  const catalogViews = round2(arrivals * clamp(0.73 + jitter(random, 0.015), 0.68, 0.78))
  const shadeSessions = round2(catalogViews * clamp(0.28 + jitter(random, 0.012), 0.23, 0.33))
  const addToCart = round2(catalogViews * 0.105 + shadeSessions * 0.24)
  const checkoutStarts = round2(addToCart * clamp(0.63 + jitter(random, 0.015), 0.58, 0.68))
  const paymentSuccess = round2(checkoutStarts * clamp(0.935 + jitter(random, 0.008), 0.9, 0.96))
  const ordersConfirmed = round2(paymentSuccess * clamp(0.992 + jitter(random, 0.003), 0.98, 0.998))
  const inventoryReservations = round2(checkoutStarts * clamp(0.975 + jitter(random, 0.006), 0.94, 0.99))

  const trafficPressure = clamp((traffic - 0.68) / 1.25, 0, 1)
  const services = {
    campaignCMS: {
      p95LatencyMs: round1(135 + trafficPressure * 52 + jitter(random, 12)),
      errorRatePct: round2(clamp(0.08 + trafficPressure * 0.06 + jitter(random, 0.025), 0.02, 0.3)),
      publishQueueDepth: Math.max(0, Math.round(1 + trafficPressure * 3 + jitter(random, 1.5))),
      activeCampaigns: 3,
    },
    webTraffic: {
      requestsPerSecond: round1(arrivals * 7.8),
      concurrentSessions: Math.round(arrivals * 39 + jitter(random, 24)),
      p95LatencyMs: round1(185 + trafficPressure * 72 + jitter(random, 15)),
      errorRatePct: round2(clamp(0.12 + trafficPressure * 0.1 + jitter(random, 0.035), 0.03, 0.5)),
    },
    storefront: {
      p95LatencyMs: round1(250 + trafficPressure * 88 + jitter(random, 18)),
      errorRatePct: round2(clamp(0.16 + trafficPressure * 0.12 + jitter(random, 0.04), 0.04, 0.6)),
      pageViewsPerSecond: round1(catalogViews * 1.45),
      activeSessions: Math.round(arrivals * 31 + jitter(random, 20)),
    },
    productCatalog: {
      p95LatencyMs: round1(215 + trafficPressure * 78 + jitter(random, 16)),
      errorRatePct: round2(clamp(0.1 + trafficPressure * 0.08 + jitter(random, 0.025), 0.02, 0.4)),
      cacheHitRatePct: round1(clamp(94 - trafficPressure * 3 + jitter(random, 1.2), 86, 98)),
      dbQueriesPerSecond: round1(catalogViews * 0.52 + shadeSessions * 1.15),
      dbPoolUtilizationPct: round1(clamp(31 + trafficPressure * 18 + jitter(random, 2.5), 20, 65)),
      falseSoldOutSkuCount: 0,
    },
    shadeFinder: {
      p95LatencyMs: round1(340 + trafficPressure * 105 + jitter(random, 24)),
      errorRatePct: round2(clamp(0.2 + trafficPressure * 0.16 + jitter(random, 0.05), 0.05, 0.8)),
      requestsPerSecond: round1(shadeSessions * 1.05),
      retryRatePct: round2(clamp(0.7 + trafficPressure * 0.75 + jitter(random, 0.2), 0.2, 3)),
      fanoutPerRequest: round2(clamp(1.08 + jitter(random, 0.04), 1, 1.2)),
      queueDepth: Math.max(0, Math.round(2 + trafficPressure * 5 + jitter(random, 2))),
    },
    checkoutAPI: {
      p95LatencyMs: round1(455 + trafficPressure * 135 + jitter(random, 28)),
      errorRatePct: round2(clamp(0.28 + trafficPressure * 0.23 + jitter(random, 0.06), 0.08, 1)),
      requestsPerSecond: round1(checkoutStarts * 1.04),
      timeoutRatePct: round2(clamp(0.18 + trafficPressure * 0.2 + jitter(random, 0.04), 0.03, 0.8)),
      pendingOrders: Math.max(1, Math.round(7 + trafficPressure * 15 + jitter(random, 3))),
    },
    paymentAPI: {
      p95LatencyMs: round1(495 + trafficPressure * 150 + jitter(random, 32)),
      errorRatePct: round2(clamp(0.22 + trafficPressure * 0.2 + jitter(random, 0.055), 0.05, 1)),
      authorizationsPerSecond: round1(paymentSuccess),
      timeoutRatePct: round2(clamp(0.12 + trafficPressure * 0.18 + jitter(random, 0.04), 0.02, 0.8)),
      unknownOutcomeCount: Math.max(0, Math.round(trafficPressure + jitter(random, 0.7))),
    },
    inventoryReservation: {
      p95LatencyMs: round1(540 + trafficPressure * 155 + jitter(random, 35)),
      errorRatePct: round2(clamp(0.25 + trafficPressure * 0.22 + jitter(random, 0.06), 0.06, 1.2)),
      activeHolds: Math.max(1, Math.round(inventoryReservations * 34 + jitter(random, 12))),
      staleHolds: Math.max(0, Math.round(1 + trafficPressure * 3 + jitter(random, 1.2))),
      releaseFailureRatePct: round2(clamp(0.12 + trafficPressure * 0.18 + jitter(random, 0.05), 0.02, 0.8)),
      availableUnits: 0,
    },
  }

  services.inventoryReservation.availableUnits = Math.max(
    4000,
    Math.round(5300 - services.inventoryReservation.activeHolds * 0.42),
  )

  return {
    second,
    observedAt,
    campaign: {
      code: 'DEMO-CAMPAIGN-MOONLIGHT',
      name: 'Moonlight Beauty Week',
      channel: source.channel,
      source: source.source,
      tags: [source.tag, 'DEMO-SEASONAL'],
    },
    services,
    funnel: {
      arrivalsPerSecond: arrivals,
      catalogViewsPerSecond: catalogViews,
      shadeSessionsPerSecond: shadeSessions,
      addToCartPerSecond: addToCart,
      checkoutStartsPerSecond: checkoutStarts,
      paymentSuccessPerSecond: paymentSuccess,
      ordersConfirmedPerSecond: ordersConfirmed,
      inventoryReservationsPerSecond: inventoryReservations,
    },
  }
}

function applyCheckoutHold(record, state) {
  const intensity = state.intensity
  if (intensity <= 0) return

  const funnel = record.funnel
  const web = record.services.webTraffic
  const storefront = record.services.storefront
  const catalog = record.services.productCatalog
  const shade = record.services.shadeFinder
  const checkout = record.services.checkoutAPI
  const payment = record.services.paymentAPI
  const inventory = record.services.inventoryReservation

  funnel.arrivalsPerSecond = round2(funnel.arrivalsPerSecond * (1 + 0.55 * intensity))
  funnel.catalogViewsPerSecond = round2(funnel.catalogViewsPerSecond * (1 + 0.48 * intensity))
  funnel.shadeSessionsPerSecond = round2(funnel.shadeSessionsPerSecond * (1 + 0.4 * intensity))
  funnel.addToCartPerSecond = round2(funnel.addToCartPerSecond * (1 + 0.5 * intensity))
  funnel.checkoutStartsPerSecond = round2(funnel.checkoutStartsPerSecond * (1 + 0.72 * intensity))
  funnel.inventoryReservationsPerSecond = round2(funnel.checkoutStartsPerSecond * (0.98 + 0.7 * intensity))
  funnel.paymentSuccessPerSecond = round2(funnel.checkoutStartsPerSecond * (0.935 - 0.67 * intensity))
  funnel.ordersConfirmedPerSecond = round2(funnel.paymentSuccessPerSecond * (0.99 - 0.08 * intensity))

  web.requestsPerSecond = round1(web.requestsPerSecond * (1 + 0.58 * intensity))
  web.concurrentSessions = Math.round(web.concurrentSessions * (1 + 0.62 * intensity))
  web.p95LatencyMs = round1(web.p95LatencyMs + 170 * intensity)
  storefront.pageViewsPerSecond = round1(storefront.pageViewsPerSecond * (1 + 0.48 * intensity))
  storefront.activeSessions = Math.round(storefront.activeSessions * (1 + 0.55 * intensity))
  storefront.p95LatencyMs = round1(storefront.p95LatencyMs + 185 * intensity)
  catalog.dbQueriesPerSecond = round1(catalog.dbQueriesPerSecond * (1 + 0.45 * intensity))
  catalog.dbPoolUtilizationPct = round1(clamp(catalog.dbPoolUtilizationPct + 13 * intensity, 0, 82))
  catalog.p95LatencyMs = round1(catalog.p95LatencyMs + 105 * intensity)
  shade.requestsPerSecond = round1(shade.requestsPerSecond * (1 + 0.42 * intensity))
  shade.p95LatencyMs = round1(shade.p95LatencyMs + 95 * intensity)

  checkout.requestsPerSecond = round1(funnel.checkoutStartsPerSecond * (1.04 + 0.72 * intensity))
  checkout.p95LatencyMs = round1(checkout.p95LatencyMs + 1780 * intensity)
  checkout.errorRatePct = round2(checkout.errorRatePct + 4.2 * intensity)
  checkout.timeoutRatePct = round2(checkout.timeoutRatePct + 18.5 * intensity)
  checkout.pendingOrders = Math.round(checkout.pendingOrders + 430 * intensity)

  payment.authorizationsPerSecond = round1(funnel.paymentSuccessPerSecond)
  payment.p95LatencyMs = round1(payment.p95LatencyMs + 1260 * intensity)
  payment.errorRatePct = round2(payment.errorRatePct + 7.5 * intensity)
  payment.timeoutRatePct = round2(payment.timeoutRatePct + 23 * intensity)
  payment.unknownOutcomeCount = Math.round(payment.unknownOutcomeCount + 74 * intensity)

  const definition = scenarioDefinition(state.id)
  const peakDuration = definition.peakEndSecond - definition.peakStartSecond + 1
  let staleOverlay
  if (state.phase === 'ramp') {
    staleOverlay = 260 * intensity
  } else if (state.phase === 'impact') {
    const elapsedPeak = record.second - definition.peakStartSecond
    staleOverlay = 260 + (elapsedPeak / peakDuration) * 620 + Math.sin(elapsedPeak / 19) * 18
  } else {
    staleOverlay = 880 * intensity
  }
  inventory.p95LatencyMs = round1(inventory.p95LatencyMs + 520 * intensity)
  inventory.errorRatePct = round2(inventory.errorRatePct + 3.1 * intensity)
  inventory.activeHolds = Math.round(inventory.activeHolds + 610 * intensity + staleOverlay)
  inventory.staleHolds = Math.max(0, Math.round(inventory.staleHolds + staleOverlay))
  inventory.releaseFailureRatePct = round2(inventory.releaseFailureRatePct + 28 * intensity)
  inventory.availableUnits = Math.max(0, Math.round(inventory.availableUnits - staleOverlay * 4.25 - 260 * intensity))
  catalog.falseSoldOutSkuCount = Math.max(0, Math.round(2 * intensity + staleOverlay / 28))
}

function applyShadeFanout(record, state) {
  const intensity = state.intensity
  if (intensity <= 0) return

  const funnel = record.funnel
  const web = record.services.webTraffic
  const storefront = record.services.storefront
  const catalog = record.services.productCatalog
  const shade = record.services.shadeFinder

  funnel.arrivalsPerSecond = round2(funnel.arrivalsPerSecond * (1 + 0.32 * intensity))
  funnel.catalogViewsPerSecond = round2(funnel.catalogViewsPerSecond * (1 - 0.27 * intensity))
  funnel.shadeSessionsPerSecond = round2(funnel.shadeSessionsPerSecond * (1 - 0.76 * intensity))
  funnel.addToCartPerSecond = round2(funnel.addToCartPerSecond * (1 - 0.43 * intensity))
  funnel.checkoutStartsPerSecond = round2(funnel.checkoutStartsPerSecond * (1 - 0.4 * intensity))
  funnel.inventoryReservationsPerSecond = round2(funnel.checkoutStartsPerSecond * 0.975)
  funnel.paymentSuccessPerSecond = round2(funnel.checkoutStartsPerSecond * 0.935)
  funnel.ordersConfirmedPerSecond = round2(funnel.paymentSuccessPerSecond * 0.992)

  web.requestsPerSecond = round1(web.requestsPerSecond * (1 + 0.34 * intensity))
  web.concurrentSessions = Math.round(web.concurrentSessions * (1 + 0.36 * intensity))
  web.p95LatencyMs = round1(web.p95LatencyMs + 115 * intensity)
  storefront.pageViewsPerSecond = round1(storefront.pageViewsPerSecond * (1 + 0.22 * intensity))
  storefront.activeSessions = Math.round(storefront.activeSessions * (1 + 0.3 * intensity))
  storefront.p95LatencyMs = round1(storefront.p95LatencyMs + 175 * intensity)

  shade.requestsPerSecond = round1(shade.requestsPerSecond * (1 + 3.2 * intensity))
  shade.p95LatencyMs = round1(shade.p95LatencyMs + 1020 * intensity)
  shade.errorRatePct = round2(shade.errorRatePct + 4.4 * intensity)
  shade.retryRatePct = round2(shade.retryRatePct + 45 * intensity)
  shade.fanoutPerRequest = round2(shade.fanoutPerRequest + 5.1 * intensity)
  shade.queueDepth = Math.round(shade.queueDepth + 390 * intensity)

  catalog.p95LatencyMs = round1(catalog.p95LatencyMs + 760 * intensity)
  catalog.errorRatePct = round2(catalog.errorRatePct + 3.2 * intensity)
  catalog.cacheHitRatePct = round1(clamp(catalog.cacheHitRatePct - 34 * intensity, 40, 100))
  catalog.dbQueriesPerSecond = round1(catalog.dbQueriesPerSecond * (1 + 5.4 * intensity))
  catalog.dbPoolUtilizationPct = round1(clamp(catalog.dbPoolUtilizationPct + 58 * intensity, 0, 99.5))
}

function normalizeRecord(record, state, scenarioId) {
  for (const serviceKey of SERVICE_KEYS) {
    record.services[serviceKey].status = calculateStatus(serviceKey, record.services[serviceKey])
  }
  record.scenario = {
    id: state.id,
    phase: state.phase,
    active: state.active,
    elapsedSeconds: state.elapsedSeconds,
  }
  record.events = buildEvents(record.second, record.observedAt, scenarioId)
  return record
}

function generateDataset(scenarioId, seed, startObservedAt) {
  const random = mulberry32(seed)
  const startTime = Date.parse(startObservedAt)
  const records = []

  for (let second = 0; second < metadata.durationSeconds; second += 1) {
    const observedAt = new Date(startTime + second * metadata.intervalSeconds * 1000).toISOString()
    const record = createBaselineRecord(second, observedAt, random)
    const state = scenarioState(scenarioId, second)
    if (scenarioId === 'DEMO-INC-CHECKOUT-HOLD') applyCheckoutHold(record, state)
    if (scenarioId === 'DEMO-INC-SHADE-FANOUT') applyShadeFanout(record, state)
    records.push(normalizeRecord(record, state, scenarioId))
  }
  return records
}

function resolveScenarioId(value) {
  const resolved = ALIASES[value] ?? value
  if (!OUTPUTS[resolved]) throw new Error(`Unknown scenario: ${value}`)
  return resolved
}

function writeDataset(scenarioId, outputPath, options) {
  const records = generateDataset(scenarioId, options.seed, options.start)
  mkdirSync(path.dirname(outputPath), { recursive: true })
  writeFileSync(outputPath, `${JSON.stringify(records)}\n`, 'utf8')
  const stats = {
    scenarioId,
    output: path.relative(projectRoot, outputPath),
    records: records.length,
    firstObservedAt: records[0].observedAt,
    lastObservedAt: records.at(-1).observedAt,
  }
  console.log(JSON.stringify(stats))
}

const options = parseArgs(process.argv.slice(2))
if (options.scenario === 'all') {
  for (const [scenarioId, fileName] of Object.entries(OUTPUTS)) {
    writeDataset(scenarioId, path.join(dataDir, fileName), options)
  }
} else {
  const scenarioId = resolveScenarioId(options.scenario)
  const outputPath = options.output
    ? path.resolve(process.cwd(), options.output)
    : path.join(dataDir, OUTPUTS[scenarioId])
  writeDataset(scenarioId, outputPath, options)
}
