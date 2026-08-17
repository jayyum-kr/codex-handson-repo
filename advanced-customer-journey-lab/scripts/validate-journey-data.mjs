import { readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDir, '..')
const dataDir = path.join(projectRoot, 'data')
const metadata = JSON.parse(readFileSync(path.join(dataDir, 'scenarios.json'), 'utf8'))

const FILES = [
  { file: 'journey-60m.json', scenarioId: 'DEMO-SCENARIO-HEALTHY' },
  { file: 'journey-60m.checkout-hold.json', scenarioId: 'DEMO-INC-CHECKOUT-HOLD' },
  { file: 'journey-60m.shade-fanout.json', scenarioId: 'DEMO-INC-SHADE-FANOUT' },
]

const REQUIRED_FUNNEL_FIELDS = [
  'arrivalsPerSecond',
  'catalogViewsPerSecond',
  'shadeSessionsPerSecond',
  'addToCartPerSecond',
  'checkoutStartsPerSecond',
  'paymentSuccessPerSecond',
  'ordersConfirmedPerSecond',
  'inventoryReservationsPerSecond',
]

const REQUIRED_TRACE_ID_FIELDS = [
  'sessionId',
  'correlationId',
  'productId',
]

const OPTIONAL_TRACE_ID_FIELDS = [
  'shadeId',
  'cartId',
  'orderIntentId',
  'paymentIntentId',
  'reservationId',
]

function fail(message) {
  throw new Error(message)
}

function assert(condition, message) {
  if (!condition) fail(message)
}

function load(file) {
  const filePath = path.join(dataDir, file)
  const records = JSON.parse(readFileSync(filePath, 'utf8'))
  assert(Array.isArray(records), `${file}: root must be an array`)
  return records
}

function expectedStatus(serviceKey, service) {
  const threshold = metadata.thresholds[serviceKey]
  return service.p95LatencyMs > threshold.p95LatencyMs || service.errorRatePct > threshold.errorRatePct
    ? 'degraded'
    : 'operational'
}

function validateRecord(file, record, index, startTime, scenarioId) {
  assert(record.second === index, `${file}: record ${index} has second=${record.second}`)
  assert(Date.parse(record.observedAt) === startTime + index * 1000, `${file}: record ${index} timestamp is not 1 second apart`)
  assert(record.campaign?.code?.startsWith('DEMO-'), `${file}: record ${index} campaign code is not synthetic`)
  assert(Array.isArray(record.campaign.tags) && record.campaign.tags.every((tag) => tag.startsWith('DEMO-')), `${file}: record ${index} campaign tags are not synthetic`)
  assert(record.scenario?.id === scenarioId, `${file}: record ${index} scenario ID mismatch`)
  assert(typeof record.scenario.active === 'boolean', `${file}: record ${index} scenario.active is not boolean`)

  for (const serviceKey of metadata.serviceOrder) {
    const service = record.services?.[serviceKey]
    assert(service && typeof service === 'object', `${file}: record ${index} missing ${serviceKey}`)
    assert(Number.isFinite(service.p95LatencyMs) && service.p95LatencyMs >= 0, `${file}: record ${index} invalid ${serviceKey}.p95LatencyMs`)
    assert(Number.isFinite(service.errorRatePct) && service.errorRatePct >= 0, `${file}: record ${index} invalid ${serviceKey}.errorRatePct`)
    assert(service.status === expectedStatus(serviceKey, service), `${file}: record ${index} ${serviceKey}.status inconsistent with thresholds`)
  }

  for (const field of REQUIRED_FUNNEL_FIELDS) {
    assert(Number.isFinite(record.funnel?.[field]) && record.funnel[field] >= 0, `${file}: record ${index} invalid funnel.${field}`)
  }
  assert(Number.isInteger(record.services.productCatalog.falseSoldOutSkuCount) && record.services.productCatalog.falseSoldOutSkuCount >= 0, `${file}: record ${index} invalid productCatalog.falseSoldOutSkuCount`)
  assert(Number.isInteger(record.services.inventoryReservation.availableUnits) && record.services.inventoryReservation.availableUnits >= 0, `${file}: record ${index} invalid inventoryReservation.availableUnits`)

  assert(Array.isArray(record.events) && record.events.length >= 1 && record.events.length <= 2, `${file}: record ${index} events must contain 1-2 items`)
  for (const event of record.events) {
    assert(typeof event.eventType === 'string' && /^[A-Z][A-Z0-9_]+$/.test(event.eventType), `${file}: record ${index} invalid eventType`)
    assert(event.observedAt === record.observedAt, `${file}: record ${index} event timestamp mismatch`)
    for (const field of REQUIRED_TRACE_ID_FIELDS) {
      assert(typeof event[field] === 'string' && event[field].startsWith('DEMO-'), `${file}: record ${index} invalid ${field}`)
    }
    for (const field of OPTIONAL_TRACE_ID_FIELDS) {
      if (event[field] !== undefined) {
        assert(typeof event[field] === 'string' && event[field].startsWith('DEMO-'), `${file}: record ${index} invalid optional ${field}`)
      }
    }
  }
}

function validateFunnelInvariants(file, records, scenarioId) {
  const sourceCounts = new Map()
  for (const record of records) {
    const funnel = record.funnel
    assert(funnel.arrivalsPerSecond >= funnel.catalogViewsPerSecond, `${file}: second ${record.second} catalog views exceed arrivals`)
    assert(funnel.catalogViewsPerSecond >= funnel.shadeSessionsPerSecond, `${file}: second ${record.second} shade sessions exceed catalog views`)
    assert(funnel.catalogViewsPerSecond >= funnel.addToCartPerSecond, `${file}: second ${record.second} add-to-cart exceeds catalog views`)
    assert(funnel.addToCartPerSecond >= funnel.checkoutStartsPerSecond, `${file}: second ${record.second} checkout starts exceed add-to-cart`)
    assert(funnel.checkoutStartsPerSecond >= funnel.paymentSuccessPerSecond, `${file}: second ${record.second} payment success exceeds checkout starts`)
    assert(funnel.paymentSuccessPerSecond >= funnel.ordersConfirmedPerSecond, `${file}: second ${record.second} confirmed orders exceed payment success`)
    if (scenarioId !== 'DEMO-INC-CHECKOUT-HOLD' || !record.scenario.active) {
      assert(funnel.checkoutStartsPerSecond >= funnel.inventoryReservationsPerSecond, `${file}: second ${record.second} reservations exceed checkout outside hold incident`)
    }
    sourceCounts.set(record.campaign.source, (sourceCounts.get(record.campaign.source) ?? 0) + 1)
  }

  const expectedSourceCounts = {
    instagram: 1260,
    kakao: 900,
    search: 720,
    direct: 432,
    youtube: 288,
  }
  for (const [source, expected] of Object.entries(expectedSourceCounts)) {
    assert(sourceCounts.get(source) === expected, `${file}: campaign source ${source} expected ${expected}, got ${sourceCounts.get(source) ?? 0}`)
  }
}

function validateTraceLifecycle(file, records) {
  const traces = new Map()
  for (const record of records) {
    for (const event of record.events) {
      const trace = traces.get(event.correlationId) ?? []
      trace.push({ second: record.second, ...event })
      traces.set(event.correlationId, trace)
    }
  }

  assert(traces.size === metadata.durationSeconds / 12, `${file}: expected ${metadata.durationSeconds / 12} trace lifecycles, got ${traces.size}`)
  for (const [correlationId, trace] of traces) {
    const types = trace.map((event) => event.eventType)
    const firstIndex = (type) => types.indexOf(type)
    for (const field of OPTIONAL_TRACE_ID_FIELDS) {
      assert(trace.some((event) => typeof event[field] === 'string' && event[field].startsWith('DEMO-')), `${file}: ${correlationId} never emits ${field}`)
    }
    assert(firstIndex('SESSION_STARTED') === 0, `${file}: ${correlationId} does not start with SESSION_STARTED`)
    assert(firstIndex('PRODUCT_CATALOG_VIEWED') > firstIndex('CAMPAIGN_ATTRIBUTED'), `${file}: ${correlationId} catalog view ordering invalid`)
    assert(firstIndex('ORDER_INTENT_CREATED') > firstIndex('CART_ITEM_ADDED'), `${file}: ${correlationId} order intent ordering invalid`)
    assert(firstIndex('INVENTORY_RESERVED') > firstIndex('ORDER_INTENT_CREATED'), `${file}: ${correlationId} reservation ordering invalid`)
    assert(firstIndex('PAYMENT_AUTH_REQUESTED') > firstIndex('INVENTORY_RESERVED'), `${file}: ${correlationId} payment request ordering invalid`)

    if (types.includes('PAYMENT_AUTH_TIMEOUT')) {
      assert(!types.includes('ORDER_CONFIRMED'), `${file}: ${correlationId} confirms an order after payment timeout`)
      assert(types.includes('INVENTORY_RESERVATION_STALE') || types.includes('INVENTORY_RESERVATION_RELEASED'), `${file}: ${correlationId} timeout has no reservation outcome`)
    } else {
      assert(firstIndex('PAYMENT_AUTH_SUCCEEDED') > firstIndex('PAYMENT_AUTH_REQUESTED'), `${file}: ${correlationId} payment success ordering invalid`)
      assert(firstIndex('ORDER_CONFIRMED') > firstIndex('PAYMENT_AUTH_SUCCEEDED'), `${file}: ${correlationId} order confirmation ordering invalid`)
      assert(firstIndex('INVENTORY_COMMITTED') > firstIndex('ORDER_CONFIRMED'), `${file}: ${correlationId} inventory commit ordering invalid`)
    }

    if (types.includes('PRODUCT_CATALOG_FANOUT_LOOKUP')) {
      assert(types.includes('SHADE_PERSONALIZATION_RETRY'), `${file}: ${correlationId} fan-out has no Shade Finder retry`)
      assert(types.includes('SHADE_FALLBACK_SELECTED'), `${file}: ${correlationId} retry path has no fallback`)
    }
  }
  return traces
}

function summarize(records) {
  const summary = {}
  for (const serviceKey of metadata.serviceOrder) {
    const latencies = records.map((record) => record.services[serviceKey].p95LatencyMs)
    const errors = records.map((record) => record.services[serviceKey].errorRatePct)
    const degradedSeconds = records.filter((record) => record.services[serviceKey].status === 'degraded').length
    summary[serviceKey] = {
      p95LatencyMs: { min: Math.min(...latencies), max: Math.max(...latencies) },
      errorRatePct: { min: Math.min(...errors), max: Math.max(...errors) },
      degradedSeconds,
    }
  }
  return summary
}

function maxMetric(records, serviceKey, metric) {
  return Math.max(...records.map((record) => record.services[serviceKey][metric]))
}

function validateScenarioBehavior(datasets) {
  const baseline = datasets['DEMO-SCENARIO-HEALTHY']
  const checkout = datasets['DEMO-INC-CHECKOUT-HOLD']
  const shade = datasets['DEMO-INC-SHADE-FANOUT']
  const checkoutMeta = metadata.scenarios.find((scenario) => scenario.id === 'DEMO-INC-CHECKOUT-HOLD')
  const shadeMeta = metadata.scenarios.find((scenario) => scenario.id === 'DEMO-INC-SHADE-FANOUT')

  assert(baseline.every((record) => metadata.serviceOrder.every((key) => record.services[key].status === 'operational')), 'baseline contains degraded service state')
  assert(baseline.every((record) => record.services.productCatalog.falseSoldOutSkuCount === 0), 'baseline contains false sold-out SKUs')
  assert(Math.min(...baseline.map((record) => record.services.inventoryReservation.availableUnits)) >= 4000, 'baseline available units fall below safe range')

  for (let second = 0; second < checkoutMeta.startSecond; second += 1) {
    assert(JSON.stringify(checkout[second].services) === JSON.stringify(baseline[second].services), `checkout variant differs from baseline before trigger at second ${second}`)
    assert(JSON.stringify(shade[second].services) === JSON.stringify(baseline[second].services), `shade variant differs from baseline before trigger at second ${second}`)
    assert(JSON.stringify(checkout[second].funnel) === JSON.stringify(baseline[second].funnel), `checkout funnel differs before trigger at second ${second}`)
    assert(JSON.stringify(shade[second].funnel) === JSON.stringify(baseline[second].funnel), `shade funnel differs before trigger at second ${second}`)
  }

  assert(maxMetric(checkout, 'checkoutAPI', 'p95LatencyMs') > metadata.thresholds.checkoutAPI.p95LatencyMs, 'checkout scenario never breaches Checkout p95 threshold')
  assert(maxMetric(checkout, 'paymentAPI', 'timeoutRatePct') > 10, 'checkout scenario does not create payment timeouts')
  assert(maxMetric(checkout, 'inventoryReservation', 'staleHolds') > 500, 'checkout scenario does not accumulate stale holds')
  assert(checkout.some((record) => record.services.checkoutAPI.status === 'degraded'), 'checkout scenario never degrades Checkout API')
  assert(checkout.some((record) => record.services.inventoryReservation.status === 'degraded'), 'checkout scenario never degrades Inventory Reservation')
  assert(checkout.some((record) => record.events.some((event) => event.eventType === 'PAYMENT_AUTH_TIMEOUT')), 'checkout scenario has no payment timeout trace event')
  assert(checkout.some((record) => record.events.some((event) => event.eventType === 'INVENTORY_RESERVATION_STALE')), 'checkout scenario has no stale reservation trace event')
  assert(maxMetric(checkout, 'productCatalog', 'falseSoldOutSkuCount') > 20, 'checkout scenario does not create false sold-out SKU impact')
  const stalePeakRecord = checkout.reduce((peak, record) => record.services.inventoryReservation.staleHolds > peak.services.inventoryReservation.staleHolds ? record : peak)
  assert(stalePeakRecord.services.inventoryReservation.availableUnits < baseline[stalePeakRecord.second].services.inventoryReservation.availableUnits - 2000, 'checkout stale hold peak does not reduce available units')
  assert(stalePeakRecord.services.productCatalog.falseSoldOutSkuCount > 0, 'checkout stale hold peak has no catalog false sold-out impact')
  assert(checkout.some((record) => record.scenario.active && record.funnel.inventoryReservationsPerSecond > record.funnel.checkoutStartsPerSecond), 'checkout scenario does not show retry reservation amplification')

  assert(maxMetric(shade, 'shadeFinder', 'retryRatePct') > 30, 'shade scenario does not create retry amplification')
  assert(maxMetric(shade, 'shadeFinder', 'fanoutPerRequest') > 4, 'shade scenario does not create fan-out amplification')
  assert(maxMetric(shade, 'productCatalog', 'dbPoolUtilizationPct') > 85, 'shade scenario does not saturate Product Catalog DB pool')
  assert(shade.some((record) => record.services.shadeFinder.status === 'degraded'), 'shade scenario never degrades Shade Finder')
  assert(shade.some((record) => record.services.productCatalog.status === 'degraded'), 'shade scenario never degrades Product Catalog')
  assert(shade.some((record) => record.events.some((event) => event.eventType === 'SHADE_PERSONALIZATION_RETRY')), 'shade scenario has no retry trace event')
  assert(shade.some((record) => record.events.some((event) => event.eventType === 'PRODUCT_CATALOG_FANOUT_LOOKUP')), 'shade scenario has no fan-out trace event')

  for (const [records, definition] of [[checkout, checkoutMeta], [shade, shadeMeta]]) {
    const recovered = records.slice(definition.recoveredFromSecond)
    assert(recovered.every((record) => !record.scenario.active && record.scenario.phase === 'recovered'), `${definition.id}: scenario flags do not recover`)
    assert(recovered.every((record) => metadata.serviceOrder.every((key) => record.services[key].status === 'operational')), `${definition.id}: service health does not recover`)
  }
  assert(checkout.slice(checkoutMeta.recoveredFromSecond).every((record) => record.services.productCatalog.falseSoldOutSkuCount === 0), 'checkout false sold-out count does not recover')
  assert(checkout.slice(checkoutMeta.recoveredFromSecond).every((record) => record.services.inventoryReservation.availableUnits === baseline[record.second].services.inventoryReservation.availableUnits), 'checkout available units do not return to baseline')
}

const datasets = {}
const summaries = {}

for (const item of FILES) {
  const records = load(item.file)
  assert(records.length === metadata.durationSeconds, `${item.file}: expected ${metadata.durationSeconds} records, got ${records.length}`)
  const startTime = Date.parse(records[0].observedAt)
  for (let index = 0; index < records.length; index += 1) {
    validateRecord(item.file, records[index], index, startTime, item.scenarioId)
  }
  validateTraceLifecycle(item.file, records)
  validateFunnelInvariants(item.file, records, item.scenarioId)
  const serialized = JSON.stringify(records)
  assert(!/@/.test(serialized), `${item.file}: possible email-like content found`)
  assert(!/(api[_-]?key|access[_-]?token|password|private[_-]?key)/i.test(serialized), `${item.file}: possible secret field found`)
  datasets[item.scenarioId] = records
  summaries[item.file] = summarize(records)
}

validateScenarioBehavior(datasets)

console.log(JSON.stringify({
  passed: true,
  files: FILES.map(({ file, scenarioId }) => ({ file, scenarioId, records: datasets[scenarioId].length })),
  checks: [
    'exactly 3600 sequential 1-second records per file',
    'required service and funnel fields',
    'health status and threshold consistency',
    'synthetic identifiers and secret-pattern boundary',
    'identical pre-trigger baseline',
    'deterministic DEMO trace IDs and event lifecycle ordering',
    'customer funnel ordering and deterministic campaign-source mix',
    'available units and false sold-out customer impact',
    'checkout/payment/stale-hold incident and recovery',
    'shade retry/fan-out/catalog DB incident and recovery',
  ],
  summaries,
}, null, 2))
