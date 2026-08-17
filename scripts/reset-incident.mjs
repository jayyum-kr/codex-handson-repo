import { copyFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'fixtures', 'healthy', 'metrics.json')
const target = path.join(root, 'src', 'data', 'metrics.json')
const healthy = JSON.parse(await readFile(source, 'utf8'))

await copyFile(source, target)
console.log(`Healthy fixture restored for ${healthy.length} synthetic services.`)
console.log('Active metrics: src/data/metrics.json')
