import { access, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const listPath = path.join(root, 'packaging', 'PARTICIPANT_FILELIST.txt')
const entries = (await readFile(listPath, 'utf8'))
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))

const failures = []
for (const entry of entries) {
  try {
    await access(path.join(root, entry))
  } catch {
    failures.push(`누락된 배포 항목: ${entry}`)
  }
}

const packageJson = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const packageLock = JSON.parse(await readFile(path.join(root, 'package-lock.json'), 'utf8'))
const rootLock = packageLock.packages?.['']
if (!rootLock || rootLock.name !== packageJson.name || rootLock.version !== packageJson.version) {
  failures.push('package.json과 package-lock.json의 이름 또는 버전이 일치하지 않습니다.')
}

for (const [name, version] of Object.entries({ ...packageJson.dependencies, ...packageJson.devDependencies })) {
  const lockedVersion = rootLock?.dependencies?.[name] ?? rootLock?.devDependencies?.[name]
  if (lockedVersion !== version) failures.push(`lockfile root 불일치: ${name}`)
}

const forbidden = ['node_modules', 'dist', '.lab-runtime', '.tmp-slides', 'content/facilitator-demo-script.md', 'docs/facilitator-runbook.md', 'artifacts/screens']
for (const entry of forbidden) {
  if (entries.some((candidate) => candidate === entry || candidate.startsWith(`${entry}/`))) {
    failures.push(`참가자 배포 금지 항목 포함: ${entry}`)
  }
}

for (const dataFile of ['data/journey-60m.json', 'data/journey-60m.checkout-hold.json', 'data/journey-60m.shade-fanout.json']) {
  const info = await stat(path.join(root, dataFile))
  if (info.size === 0) failures.push(`빈 합성 데이터 파일: ${dataFile}`)
}

if (failures.length) {
  failures.forEach((failure) => console.error(`FAIL: ${failure}`))
  process.exitCode = 1
} else {
  console.log(`Participant deliverable validation: PASS (${entries.length} allowlist entries)`)
}
