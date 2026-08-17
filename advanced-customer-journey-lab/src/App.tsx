import { useEffect, useMemo, useRef, useState } from 'react'
import baselineUrl from '../data/journey-60m.json?url'
import checkoutHoldUrl from '../data/journey-60m.checkout-hold.json?url'
import shadeFanoutUrl from '../data/journey-60m.shade-fanout.json?url'
import scenarioMetadata from '../data/scenarios.json'
import { calculateHealth } from './lib/health'
import { chooseIncident, formatClock, resolveJourneyRecord } from './lib/simulation'
import type {
  ActiveIncident,
  HealthStatus,
  JourneyNodeDefinition,
  JourneyRecord,
  ScenarioId,
  ServiceKey,
} from './types'

const serviceKeys = scenarioMetadata.serviceOrder as ServiceKey[]
const thresholds = scenarioMetadata.thresholds as Record<ServiceKey, { p95LatencyMs: number; errorRatePct: number }>
const checkoutLatencyThreshold = thresholds.checkoutAPI.p95LatencyMs

interface DatasetBundle {
  baseline: JourneyRecord[]
  variants: Record<ScenarioId, JourneyRecord[]>
}

async function fetchJourneyDataset(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`합성 데이터 로드 실패: HTTP ${response.status}`)
  const value: unknown = await response.json()
  if (!Array.isArray(value) || value.length !== scenarioMetadata.durationSeconds) {
    throw new Error(`합성 데이터는 정확히 ${scenarioMetadata.durationSeconds} records여야 합니다.`)
  }

  const records = value as JourneyRecord[]
  records.forEach((record, index) => {
    if (record.second !== index || !Array.isArray(record.events)) {
      throw new Error(`합성 데이터 record ${index}의 second 또는 events가 유효하지 않습니다.`)
    }
    serviceKeys.forEach((key) => {
      const service = record.services?.[key]
      const threshold = thresholds[key]
      if (!service || calculateHealth({
        declaredStatus: service.status === 'down' ? 'down' : undefined,
        p95LatencyMs: service.p95LatencyMs,
        errorRatePct: service.errorRatePct,
        latencyThresholdMs: threshold.p95LatencyMs,
        errorRateThresholdPct: threshold.errorRatePct,
      }) !== service.status) {
        throw new Error(`합성 데이터 record ${index}의 ${key} health가 임계치와 일치하지 않습니다.`)
      }
    })
  })
  return records
}

const nodeDefinitions: JourneyNodeDefinition[] = [
  {
    key: 'campaignCMS',
    label: 'Campaign CMS',
    area: 'CONTENT',
    dataContract: 'campaign.code · channel · tags',
    primaryMetric: (r) => `${r.services.campaignCMS.p95LatencyMs} ms`,
    secondaryMetric: (r) => `publish queue ${r.services.campaignCMS.publishQueueDepth}`,
  },
  {
    key: 'webTraffic',
    label: 'Web Traffic',
    area: 'ACQUISITION',
    dataContract: 'campaign.source · sessionId',
    primaryMetric: (r) => `${Math.round(r.services.webTraffic.requestsPerSecond)} req/s`,
    secondaryMetric: (r) => `${Math.round(r.services.webTraffic.concurrentSessions)} concurrent`,
  },
  {
    key: 'storefront',
    label: 'Storefront',
    area: 'ENTRY',
    dataContract: 'sessionId · correlationId',
    primaryMetric: (r) => `${r.services.storefront.p95LatencyMs} ms`,
    secondaryMetric: (r) => `${Math.round(r.services.storefront.pageViewsPerSecond)} views/s`,
  },
  {
    key: 'productCatalog',
    label: 'Product Catalog',
    area: 'BROWSE',
    dataContract: 'productId · falseSoldOutSkuCount',
    primaryMetric: (r) => `${r.services.productCatalog.p95LatencyMs} ms`,
    secondaryMetric: (r) => `DB ${r.services.productCatalog.dbPoolUtilizationPct.toFixed(0)}% · false OOS ${r.services.productCatalog.falseSoldOutSkuCount}`,
  },
  {
    key: 'shadeFinder',
    label: 'Shade Finder',
    area: 'PERSONALIZE',
    dataContract: 'shadeId · retryRatePct · fanout',
    primaryMetric: (r) => `${r.services.shadeFinder.p95LatencyMs} ms`,
    secondaryMetric: (r) => `fan-out ${r.services.shadeFinder.fanoutPerRequest.toFixed(1)}×`,
  },
  {
    key: 'checkoutAPI',
    label: 'Cart / Checkout',
    area: 'PURCHASE',
    dataContract: 'cartId · orderIntentId · pendingOrders',
    primaryMetric: (r) => `${r.services.checkoutAPI.p95LatencyMs} ms`,
    secondaryMetric: (r) => `timeout ${r.services.checkoutAPI.timeoutRatePct.toFixed(1)}%`,
  },
  {
    key: 'paymentAPI',
    label: 'Payment API',
    area: 'AUTHORIZE',
    dataContract: 'paymentIntentId · unknownOutcomeCount',
    primaryMetric: (r) => `${r.services.paymentAPI.p95LatencyMs} ms`,
    secondaryMetric: (r) => `unknown ${r.services.paymentAPI.unknownOutcomeCount}`,
  },
  {
    key: 'inventoryReservation',
    label: 'Inventory Reserve',
    area: 'FULFILMENT',
    dataContract: 'reservationId · availableUnits · staleHolds',
    primaryMetric: (r) => `${r.services.inventoryReservation.activeHolds} holds`,
    secondaryMetric: (r) => `stale ${r.services.inventoryReservation.staleHolds} · available ${r.services.inventoryReservation.availableUnits}`,
  },
]

const statusLabel: Record<HealthStatus, string> = {
  operational: 'Operational',
  degraded: 'Degraded',
  down: 'Down',
}

function resolveSessionSeed() {
  const querySeed = new URLSearchParams(window.location.search).get('seed')
  if (querySeed) return querySeed

  try {
    const storageKey = 'demo-beauty-journey-seed'
    const stored = window.localStorage.getItem(storageKey)
    if (stored) return stored
    const random = new Uint32Array(1)
    window.crypto.getRandomValues(random)
    const generated = `DEMO-${random[0].toString(36).toUpperCase()}`
    window.localStorage.setItem(storageKey, generated)
    return generated
  } catch {
    return 'DEMO-20260817'
  }
}

function TrendCanvas({ history }: { history: JourneyRecord[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const width = canvas.width
    const height = canvas.height
    const padding = { left: 46, right: 18, top: 18, bottom: 32 }
    const innerWidth = width - padding.left - padding.right
    const innerHeight = height - padding.top - padding.bottom
    const values = history.map((record) => record.services.checkoutAPI.p95LatencyMs)
    const catalogValues = history.map((record) => record.services.productCatalog.p95LatencyMs)
    const maxValue = Math.max(1600, ...values, ...catalogValues)
    const minValue = 0

    context.clearRect(0, 0, width, height)
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.font = '12px Inter, system-ui, sans-serif'

    for (let i = 0; i <= 4; i += 1) {
      const y = padding.top + (innerHeight / 4) * i
      const value = Math.round(maxValue - (maxValue / 4) * i)
      context.strokeStyle = '#d9e1ec'
      context.lineWidth = 1
      context.beginPath()
      context.moveTo(padding.left, y)
      context.lineTo(width - padding.right, y)
      context.stroke()
      context.fillStyle = '#7d7d7d'
      context.fillText(String(value), 6, y + 4)
    }

    const drawLine = (series: number[], color: string) => {
      if (series.length < 2) return
      context.beginPath()
      series.forEach((value, index) => {
        const x = padding.left + (index / Math.max(1, series.length - 1)) * innerWidth
        const y = padding.top + (1 - (value - minValue) / (maxValue - minValue)) * innerHeight
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      })
      context.strokeStyle = color
      context.lineWidth = 3
      context.lineJoin = 'round'
      context.stroke()
    }

    drawLine(catalogValues, '#7d7d7d')
    drawLine(values, '#1f5795')

    const thresholdY = padding.top + (1 - checkoutLatencyThreshold / maxValue) * innerHeight
    context.setLineDash([7, 5])
    context.strokeStyle = '#001c58'
    context.lineWidth = 1.5
    context.beginPath()
    context.moveTo(padding.left, thresholdY)
    context.lineTo(width - padding.right, thresholdY)
    context.stroke()
    context.setLineDash([])
    context.fillStyle = '#001c58'
    context.fillText(`Checkout threshold ${checkoutLatencyThreshold} ms`, padding.left + 8, thresholdY - 7)
  }, [history])

  const latest = history.at(-1)
  return (
    <figure className="trend-card">
      <figcaption>
        <span>최근 120 samples latency</span>
        <span className="legend"><i className="checkout-line" />Checkout <i className="catalog-line" />Catalog</span>
      </figcaption>
      <canvas ref={canvasRef} width="900" height="250" aria-label={`Checkout와 Product Catalog p95 추세. 현재 Checkout ${latest?.services.checkoutAPI.p95LatencyMs ?? 0}ms`} />
    </figure>
  )
}

function JourneyMap({ record }: { record: JourneyRecord }) {
  return (
    <section className="journey-section" aria-labelledby="journey-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Customer journey health</p>
          <h2 id="journey-title">캠페인 유입부터 재고 홀드까지</h2>
        </div>
        <p>실습용 합성 데이터 플로우이며 실제 운영 아키텍처가 아닙니다.</p>
      </div>
      <ol className="journey-flow">
        {nodeDefinitions.map((node, index) => {
          const metrics = record.services[node.key]
          return (
            <li className={`journey-node status-${metrics.status}`} key={node.key}>
              <div className="node-topline">
                <span>{String(index + 1).padStart(2, '0')}</span>
                <span className="status-text">{statusLabel[metrics.status]}</span>
                <span className={`health-dot ${metrics.status}`} aria-label={statusLabel[metrics.status]} />
              </div>
              <p>{node.area}</p>
              <h3>{node.label}</h3>
              <strong>{node.primaryMetric(record)}</strong>
              <small>{node.secondaryMetric(record)}</small>
              <code>{node.dataContract}</code>
            </li>
          )
        })}
      </ol>
      <div className="checkout-branch" aria-label="Checkout 주문 조정 흐름">
        <strong>Checkout orchestration</strong>
        <span>Inventory reserve</span><b>→</b><span>Payment authorize / reconcile</span><b>→</b><span>Inventory commit or release</span>
      </div>
    </section>
  )
}

function TracePanel({ history, record }: { history: JourneyRecord[]; record: JourneyRecord }) {
  const currentEvent = record.events[0]
  const correlationId = currentEvent?.correlationId
  const events = history
    .flatMap((item) => item.events)
    .filter((event) => event.correlationId === correlationId)
  const uniqueEvents = events.filter(
    (event, index) => events.findIndex((candidate) => candidate.eventType === event.eventType) === index,
  )
  const sessionId = events.find((event) => event.sessionId)?.sessionId ?? 'DEMO-PENDING'

  return (
    <section className="trace-panel" aria-labelledby="trace-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Representative synthetic trace</p>
          <h2 id="trace-title">대표 고객 이벤트 처리 단계</h2>
        </div>
        <p>중복 이벤트를 제외한 현재 세션의 처리 단계입니다.</p>
      </div>
      <div className="trace-layout">
        <p className="trace-context"><span>SESSION</span><code>{sessionId}</code><span>CORRELATION</span><code>{correlationId ?? 'DEMO-PENDING'}</code></p>
        <ol className="event-timeline">
          {uniqueEvents.length > 0 ? uniqueEvents.map((event, index) => (
            <li key={`${event.observedAt}-${event.eventType}-${index}`}>
              <time>{new Date(event.observedAt).toLocaleTimeString('ko-KR', { hour12: false })}</time>
              <strong>{event.eventType.replaceAll('_', ' ')}</strong>
            </li>
          )) : (
            <li><strong>다음 합성 이벤트를 기다리는 중</strong></li>
          )}
        </ol>
      </div>
    </section>
  )
}

function IncidentPanel({ record, active }: { record: JourneyRecord; active: boolean }) {
  const abnormal = nodeDefinitions.filter((node) => record.services[node.key].status !== 'operational')
  return (
    <aside className="incident-panel" aria-live="polite">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Investigation evidence</p>
          <h2>{active ? '이상 징후가 감지되었습니다' : '현재 이상 징후 없음'}</h2>
        </div>
        <span className={`phase-badge ${active ? 'active' : ''}`}>{record.scenario.phase}</span>
      </div>
      {active ? (
        <>
          <ul className="evidence-list">
            {abnormal.map((node) => {
              const service = record.services[node.key]
              return (
                <li key={node.key}>
                  <span>{node.label}</span>
                  <strong>{statusLabel[service.status]}</strong>
                  <small>p95 {service.p95LatencyMs} ms · error {service.errorRatePct.toFixed(2)}%</small>
                </li>
              )
            })}
          </ul>
          <div className="codex-hint">
            <span>다음 행동</span>
            <strong>Review → Human gate → Repair → Validate</strong>
            <code>실제 file · line · expected/actual · remaining_delta</code>
          </div>
        </>
      ) : (
        <div className="empty-evidence">
          <span>✓</span>
          <p>모든 고객 여정 node가 기준선 안에 있습니다. 장애를 트리거하면 서비스별 시계열이 달라집니다.</p>
        </div>
      )}
    </aside>
  )
}

function DashboardView({ baseline, variants }: DatasetBundle) {
  const [running, setRunning] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [currentSecond, setCurrentSecond] = useState(0)
  const [incident, setIncident] = useState<ActiveIncident | null>(null)
  const [history, setHistory] = useState<JourneyRecord[]>([])
  const [resetAtEpochMs, setResetAtEpochMs] = useState(0)
  const variantPreference = useMemo(() => new URLSearchParams(window.location.search).get('variant'), [])
  const facilitatorMode = useMemo(() => new URLSearchParams(window.location.search).get('facilitator') === '1', [])
  const sessionSeed = useMemo(resolveSessionSeed, [])
  const runtimeClientId = useMemo(() => `DEMO-CLIENT-${window.crypto.randomUUID()}`, [])
  const [scenarioChoice, setScenarioChoice] = useState(variantPreference ?? 'random')

  const record = useMemo(
    () => resolveJourneyRecord(baseline, variants, currentSecond, incident),
    [currentSecond, incident],
  )

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setCurrentSecond((value) => {
        const next = value + speed
        if (next >= baseline.length - 1) {
          setRunning(false)
          return baseline.length - 1
        }
        return next
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running, speed])

  useEffect(() => {
    setHistory((values) => [...values, record].slice(-120))
  }, [record])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    const controller = new AbortController()
    const baselineRecord = baseline[currentSecond % baseline.length]
    const runtimeState = {
      schemaVersion: 1,
      capturedAt: new Date().toISOString(),
      clientId: runtimeClientId,
      seed: sessionSeed,
      resetAtEpochMs,
      runId: incident ? `DEMO-RUN-${sessionSeed}-${incident.triggeredAtEpochMs}` : null,
      playback: { currentSecond, running, speed },
      incident,
      baselineRecord,
      currentRecord: record,
      history,
    }

    void fetch('/__lab/runtime-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(runtimeState),
      signal: controller.signal,
    }).catch(() => {
      // The local evidence bridge is diagnostic-only and must never break the dashboard.
    })
    return () => controller.abort()
  }, [baseline, currentSecond, history, incident, record, resetAtEpochMs, running, runtimeClientId, sessionSeed, speed])

  const triggerIncident = () => {
    const preference = scenarioChoice === 'random' ? null : scenarioChoice
    const id = chooseIncident(preference, sessionSeed)
    setIncident({ id, triggeredAtSecond: currentSecond, triggeredAtEpochMs: Date.now() })
    setRunning(true)
  }

  const reset = () => {
    setResetAtEpochMs(Date.now())
    setIncident(null)
    setCurrentSecond(0)
    setHistory([])
    setRunning(true)
  }

  const affectedCount = nodeDefinitions.filter((node) => record.services[node.key].status !== 'operational').length

  return (
    <main id="main-content">
      {affectedCount > 0 && (
        <section className="incident-banner" role="status">
          <strong>DEMO INCIDENT ACTIVE</strong>
          <code>seed {sessionSeed}</code>
        </section>
      )}
      <section className="control-deck">
        <div>
          <p className="eyebrow">60-minute synthetic playback</p>
          <h1>Beauty Journey<br />Health Lab</h1>
          <p className="hero-copy">1초마다 고객 여정의 합성 지표를 갱신하고, 서로 다른 병목과 고객 영향을 같은 Review–Repair 흐름으로 추적합니다.</p>
          <div className="campaign-tags" aria-label="현재 합성 캠페인 태그">
            <span>{record.campaign.code}</span>
            <span>{record.campaign.channel}</span>
            <span>{record.campaign.source}</span>
            {record.campaign.tags.slice(0, 2).map((tag) => <span key={tag}>#{tag}</span>)}
          </div>
        </div>
        <div className="simulation-console">
          <div className="clock-row">
            <div>
              <span>PLAYBACK</span>
              <strong>{formatClock(currentSecond)}</strong>
              <small>/ 60:00</small>
            </div>
            <div className={`overall-state ${affectedCount > 0 ? 'attention' : ''}`}>
              <span>{affectedCount > 0 ? affectedCount : 8}</span>
              <small>{affectedCount > 0 ? 'nodes need attention' : 'nodes operational'}</small>
            </div>
          </div>
          <div className="console-actions">
            <button className="primary-action" onClick={triggerIncident} disabled={Boolean(incident)}>실습용 장애 발생</button>
            <button onClick={() => setRunning((value) => !value)}>{running ? 'Pause' : 'Resume'}</button>
            <button onClick={reset}>Reset</button>
          </div>
          <label className="speed-control">
            속도
            <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
              <option value={1}>1× · 실제 1초</option>
              <option value={10}>10× · 시연</option>
              <option value={15}>15× · 빠른 검증</option>
            </select>
          </label>
          {facilitatorMode && (
            <>
              <label className="speed-control">
                진행자 장애 배정
                <select value={scenarioChoice} onChange={(event) => setScenarioChoice(event.target.value)} disabled={Boolean(incident)}>
                  <option value="random">Seed 기반 숨은 장애</option>
                  <option value="checkout-hold">진행자 고정 1</option>
                  <option value="shade-fanout">진행자 고정 2</option>
                </select>
              </label>
              <details>
                <summary>진행자 variant 설정</summary>
                <p><code>?facilitator=1&amp;variant=checkout-hold</code> 또는 <code>?facilitator=1&amp;variant=shade-fanout</code>. 참가자 화면에서는 이 설정을 노출하지 않습니다.</p>
              </details>
            </>
          )}
        </div>
      </section>

      <section className="incident-brief" aria-labelledby="incident-brief-title">
        <p className="eyebrow">Common incident context</p>
        <h2 id="incident-brief-title">두 장애 상황을 같은 조사 흐름으로 다룹니다</h2>
        <p>
          추천 요청의 재시도와 조회 fan-out이 Catalog DB pool·응답 지연으로 번지는 경우가 있고,
          결제 결과 미확인과 보상 처리 지연이 stale 재고 hold·합성 품절로 이어지는 경우가 있습니다.
          참가자는 유형을 먼저 고르지 않고 최초 이상 신호, 전파 순서, 고객 영향을 근거로 원인과 downstream 영향을 구분합니다.
        </p>
      </section>

      <JourneyMap record={record} />

      <section className="diagnostic-grid">
        <TrendCanvas history={history} />
        <IncidentPanel record={record} active={affectedCount > 0} />
      </section>

      <TracePanel history={history} record={record} />

      <section className="funnel-section" aria-labelledby="funnel-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Live synthetic funnel</p>
            <h2 id="funnel-title">고객 행동 및 시스템 처리량</h2>
          </div>
          <p>{new Date(record.observedAt).toLocaleString('ko-KR')} · DEMO synthetic</p>
        </div>
        <div className="funnel-grid">
          {[
            ['Arrivals', record.funnel.arrivalsPerSecond],
            ['Catalog views', record.funnel.catalogViewsPerSecond],
            ['Shade sessions', record.funnel.shadeSessionsPerSecond],
            ['Add to cart', record.funnel.addToCartPerSecond],
            ['Checkout starts', record.funnel.checkoutStartsPerSecond],
            ['Payment success', record.funnel.paymentSuccessPerSecond],
            ['Orders confirmed', record.funnel.ordersConfirmedPerSecond],
            ['Inventory reserve', record.funnel.inventoryReservationsPerSecond],
          ].map(([label, value]) => (
            <div key={label as string}>
              <span>{label}</span>
              <strong>{Number(value).toFixed(1)}<small>/s</small></strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

export default function App() {
  const [datasets, setDatasets] = useState<DatasetBundle | null>(null)
  const [datasetError, setDatasetError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      fetchJourneyDataset(baselineUrl, controller.signal),
      fetchJourneyDataset(checkoutHoldUrl, controller.signal),
      fetchJourneyDataset(shadeFanoutUrl, controller.signal),
    ])
      .then(([baseline, checkoutHold, shadeFanout]) => {
        setDatasets({
          baseline,
          variants: {
            'DEMO-INC-CHECKOUT-HOLD': checkoutHold,
            'DEMO-INC-SHADE-FANOUT': shadeFanout,
          },
        })
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setDatasetError(error instanceof Error ? error.message : '합성 데이터를 불러오지 못했습니다.')
      })
    return () => controller.abort()
  }, [])

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">본문으로 건너뛰기</a>
      <header className="site-header">
        <a className="brand" href="#main-content" aria-label="Beauty Journey Health Lab 대시보드">
          <span className="brand-mark">B</span>
          <span>Beauty Journey <small>Health Lab · Synthetic</small></span>
        </a>
        <span className="environment-badge">DEMO · 1 SEC LIVE</span>
      </header>
      {datasets && <DashboardView baseline={datasets.baseline} variants={datasets.variants} />}
      {!datasets && (
        <main id="main-content" className="dataset-loading">
          <p className="eyebrow">Synthetic data boundary</p>
          <h1>{datasetError ? 'Data contract error' : 'Loading 60-minute journey'}</h1>
          <p className="lead">{datasetError || '세 개의 3,600초 합성 데이터셋을 로컬에서 불러오고 있습니다.'}</p>
        </main>
      )}
      <footer>
        <span>Beauty Commerce Customer Journey Lab</span>
        <span>교육용 합성 데이터 · 실제 고객/운영 정보 없음</span>
      </footer>
    </div>
  )
}
