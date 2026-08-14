import { copyFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'fixtures', 'checkout-latency-incident', 'metrics.json')
const target = path.join(root, 'src', 'data', 'metrics.json')
const thresholds = JSON.parse(await readFile(path.join(root, 'src', 'data', 'thresholds.json'), 'utf8'))
const incident = JSON.parse(await readFile(source, 'utf8'))
const checkout = incident.find((item) => item.serviceId === 'DEMO-SVC-003')
const checkoutThreshold = thresholds.find((item) => item.serviceId === 'DEMO-SVC-003')

if (!checkout || !checkoutThreshold || checkout.p95LatencyMs !== 1460 || checkoutThreshold.latencyThresholdMs !== 800) {
  throw new Error('Checkout incident fixture contract is invalid.')
}

await copyFile(source, target)
console.log('Incident fixture activated: DEMO-SVC-003 Checkout API')
console.log(`p95 latency ${checkout.p95LatencyMs}ms exceeds threshold ${checkoutThreshold.latencyThresholdMs}ms.`)
console.log('Refresh the dashboard, then run: npm test')
