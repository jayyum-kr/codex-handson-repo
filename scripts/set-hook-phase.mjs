import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const allowedPhases = new Set(['hook-practice', 'review', 'approved'])
const phase = process.argv[2]

if (!allowedPhases.has(phase)) {
  console.error('사용법: npm run hook:phase -- <hook-practice|review|approved>')
  process.exit(1)
}

const stateDirectory = path.join(root, '.codex')
const statePath = path.join(stateDirectory, 'workshop-state.json')
await mkdir(stateDirectory, { recursive: true })
await writeFile(statePath, `${JSON.stringify({ schemaVersion: 1, phase }, null, 2)}\n`, 'utf8')

console.log(`Hook workshop phase: ${phase}`)
console.log('State file: .codex/workshop-state.json')
if (phase === 'approved') {
  console.log('사람의 계획 승인을 확인한 경우에만 Repair와 검증을 진행하세요.')
}
