import services from './data/services.json'
import metrics from './data/metrics.json'
import thresholds from './data/thresholds.json'
import { calculateHealth, type HealthInput, type HealthStatus } from './lib/calculateHealth'

type Metric = (typeof metrics)[number]
type Threshold = (typeof thresholds)[number]

type ServiceView = (typeof services)[number] & {
  metric?: Metric
  threshold?: Threshold
  status?: HealthStatus
  error?: string
}

const statusMeta: Record<HealthStatus, { label: string; icon: string }> = {
  operational: { label: 'Operational', icon: '✓' },
  degraded: { label: 'Degraded', icon: '!' },
  down: { label: 'Down', icon: '×' },
}

function buildServiceView(): ServiceView[] {
  return services.map((service) => {
    const metric = metrics.find((item) => item.serviceId === service.id)
    const threshold = thresholds.find((item) => item.serviceId === service.id)

    if (!metric || !threshold) {
      return {
        ...service,
        metric,
        threshold,
        error: `필수 합성 데이터 누락: ${!metric ? 'metric' : 'threshold'}`,
      }
    }

    const input: HealthInput = {
      declaredStatus: service.declaredStatus as HealthStatus,
      p95LatencyMs: metric.p95LatencyMs,
      latencyThresholdMs: threshold.latencyThresholdMs,
      errorRatePct: metric.errorRatePct,
      errorRateThresholdPct: threshold.errorRateThresholdPct,
    }

    try {
      return { ...service, metric, threshold, status: calculateHealth(input) }
    } catch (error) {
      return {
        ...service,
        metric,
        threshold,
        error: error instanceof Error ? error.message : '상태 계산 오류',
      }
    }
  })
}

function MetricRow({ label, value, threshold }: { label: string; value: string; threshold?: string }) {
  return (
    <div className="metric-row">
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong>
        {threshold && <span>{threshold}</span>}
      </dd>
    </div>
  )
}

export default function App() {
  const serviceViews = buildServiceView()
  const affected = serviceViews.filter((service) => service.error || service.status === 'degraded' || service.status === 'down')
  const operationalCount = serviceViews.filter((service) => service.status === 'operational').length
  const degradedCount = serviceViews.filter((service) => service.status === 'degraded').length
  const downCount = serviceViews.filter((service) => service.status === 'down' || service.error).length

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Beauty Commerce Service Health Lab 홈">
          <span className="brand-mark" aria-hidden="true">BC</span>
          <span>Beauty Commerce <small>Service Health Lab</small></span>
        </a>
        <span className="environment-badge">EDUCATION · SYNTHETIC</span>
      </header>

      <main id="main-content">
        <section className="hero" id="top" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">Promotion readiness / live snapshot</p>
            <h1 id="page-title">서비스 상태를<br />한눈에 판단하세요.</h1>
            <p className="hero-copy">관측 지표와 서비스 기준선을 나란히 확인하는 교육용 운영 대시보드입니다.</p>
          </div>
          <div className="summary-card" aria-label="전체 서비스 상태 요약">
            <span className="summary-kicker">Overall status</span>
            <strong>{affected.length === 0 ? 'All systems operational' : `${affected.length} service needs attention`}</strong>
            <div className="summary-counts">
              <span><b>{operationalCount}</b> Operational</span>
              <span><b>{degradedCount}</b> Degraded</span>
              <span><b>{downCount}</b> Down / Error</span>
            </div>
          </div>
        </section>

        {affected.length > 0 && (
          <section className="incident-banner" role="alert" aria-labelledby="incident-title">
            <div className="incident-icon" aria-hidden="true">!</div>
            <div>
              <p>ACTIVE INCIDENT</p>
              <h2 id="incident-title">일부 서비스 상태를 확인해 주세요.</h2>
              <span>{affected.map((service) => service.name).join(', ')} · 관측 지표와 임계치를 검토하세요.</span>
            </div>
          </section>
        )}

        <section className="services-section" aria-labelledby="services-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Observed services</p>
              <h2 id="services-title">Service health</h2>
            </div>
            <p>Last observation · {metrics[0]?.observedAt ? new Date(metrics[0].observedAt).toLocaleString('ko-KR') : '데이터 없음'}</p>
          </div>

          <div className="service-grid">
            {serviceViews.map((service, index) => {
              const meta = service.status ? statusMeta[service.status] : { label: 'Data error', icon: '?' }
              return (
                <article className={`service-card status-${service.status ?? 'error'}`} key={service.id} tabIndex={0}>
                  <div className="card-topline">
                    <span className="service-index">0{index + 1}</span>
                    <span className={`status-badge ${service.status ?? 'error'}`}>
                      <span aria-hidden="true">{meta.icon}</span> {meta.label}
                    </span>
                  </div>
                  <p className="service-area">{service.area}</p>
                  <h3>{service.name}</h3>
                  <code>{service.id}</code>

                  {service.error ? (
                    <p className="data-error" role="alert">{service.error}</p>
                  ) : (
                    <dl className="metrics">
                      <MetricRow label="Availability" value={`${service.metric!.availabilityPct.toFixed(2)}%`} />
                      <MetricRow label="p95 latency" value={`${service.metric!.p95LatencyMs} ms`} threshold={`limit ≤ ${service.threshold!.latencyThresholdMs} ms`} />
                      <MetricRow label="Error rate" value={`${service.metric!.errorRatePct.toFixed(2)}%`} threshold={`limit ≤ ${service.threshold!.errorRateThresholdPct}%`} />
                    </dl>
                  )}

                  <div className="observed-time">
                    <span>Last observed</span>
                    <time dateTime={service.metric?.observedAt}>{service.metric ? new Date(service.metric.observedAt).toLocaleTimeString('ko-KR') : '—'}</time>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <aside className="synthetic-note" aria-label="합성 데이터 안내">
          <span aria-hidden="true">i</span>
          <p><strong>모든 서비스명, 지표, 시각은 교육용 합성 데이터입니다.</strong><br />실제 조직, 고객 또는 운영 환경과 관련이 없습니다.</p>
        </aside>
      </main>

      <footer><span>Beauty Commerce Health Lab · v1.3.0</span><span>Review → Repair → Validate</span></footer>
    </div>
  )
}
