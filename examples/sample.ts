import { calculateHealth } from '../src/lib/calculateHealth'

// 교육용 합성 입력 예시입니다. 실제 운영 데이터가 아닙니다.
const checkoutStatus = calculateHealth({
  declaredStatus: 'operational',
  p95LatencyMs: 1460,
  latencyThresholdMs: 800,
  errorRatePct: 1.24,
  errorRateThresholdPct: 2,
})

console.log(checkoutStatus)
