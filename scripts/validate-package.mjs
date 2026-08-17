import { readFile, readdir, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const failures = []
const passes = []

const participantRequired = [
  '.github/workflows/validate.yml', '.github/pull_request_template.md', '.gitignore', 'AGENTS.md',
  'README.md', 'START_HERE.md', 'VERSION', 'package.json', 'package-lock.json', 'index.html',
  'vite.config.ts', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json',
  'src/App.tsx', 'src/main.tsx', 'src/styles.css', 'src/vite-env.d.ts',
  'src/data/services.json', 'src/data/metrics.json', 'src/data/thresholds.json',
  'src/lib/calculateHealth.ts', 'src/lib/calculateHealth.test.ts',
  'fixtures/healthy/metrics.json', 'fixtures/checkout-latency-incident/metrics.json',
  'scripts/trigger-incident.mjs', 'scripts/reset-incident.mjs', 'scripts/validate-package.mjs',
  'scripts/create-participant-zip.mjs', 'scripts/verify-hook-practice.mjs',
  'scripts/set-hook-phase.mjs', 'examples/sample.ts',
  'participant/mission-card.md', 'participant/prompt-cards.md', 'participant/git-pr-guide.md',
  'participant/role-extension-cards.md', 'participant/sites-extension-cards.md',
  'participant/hook-practice-card.md', 'participant/skill-practice-card.md',
  'participant/completion-checklist.md', 'expected-outputs/review.example.json',
  'expected-outputs/validation.example.json', 'expected-outputs/record.example.json',
  'workshop-records/record.json', 'packaging/PARTICIPANT_FILELIST.txt',
  'packaging/ZIP_INSTRUCTIONS.md', 'release-manifest.json',
  'workshop-assets/hooks/README.md', 'workshop-assets/hooks/hooks.template.json',
  'workshop-assets/hooks/workshop-policy.template.mjs',
  'workshop-assets/hooks/sample-payloads/allow.json',
  'workshop-assets/hooks/sample-payloads/deny.json',
  'workshop-assets/hooks/sample-payloads/review-edit.json',
  'workshop-assets/hooks/sample-payloads/upstream-push.json',
  'workshop-assets/hooks/sample-payloads/fixture-stage.json',
]

const managementRequired = [
  'workshop-brief.json',
  'workshop-design/workshop-brief.md',
  'workshop-design/session-runbook.md',
  'workshop-design/scenario-matrix.md',
  'workshop-design/data-contract.md',
  'workshop-design/production-plan.md',
  'workshop-design/open-questions.md',
  'facilitator/runbook.md', 'facilitator/answer-key.md', 'facilitator/recovery-prompts.md',
  'facilitator/data-map.md', 'facilitator/rehearsal-checklist.md', 'facilitator/hook-answer-key.md',
  'solutions/reference-repair.patch',
  'solutions/hooks-reference/.codex/hooks.json',
  'solutions/hooks-reference/.codex/hooks/workshop-policy.mjs',
  'solutions/hooks-reference/.codex/workshop-state.json',
]

async function exists(relativePath) {
  try {
    await stat(path.join(root, relativePath))
    return true
  } catch {
    return false
  }
}

function check(condition, success, failure) {
  if (condition) passes.push(success)
  else failures.push(failure)
}

const sourceProfile = await exists('workshop-brief.json')
for (const activeHookPath of ['.codex/hooks.json', '.codex/hooks/workshop-policy.mjs', '.codex/workshop-state.json']) {
  check(!(await exists(activeHookPath)), `starter has no active Hook file: ${activeHookPath}`, `Starter must not include active Hook file: ${activeHookPath}`)
}
for (const file of participantRequired) {
  check(await exists(file), `required participant file: ${file}`, `Missing participant file: ${file}`)
}
if (sourceProfile) {
  for (const file of managementRequired) {
    check(await exists(file), `required management file: ${file}`, `Missing management file: ${file}`)
  }
}

const allFiles = []
async function walk(directory, relative = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const nextRelative = path.join(relative, entry.name)
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', '.git', '.playwright-cli', 'output'].includes(entry.name)) continue
      await walk(path.join(directory, entry.name), nextRelative)
    } else {
      allFiles.push(nextRelative)
    }
  }
}
await walk(root)

async function json(relativePath) {
  return JSON.parse(await readFile(path.join(root, relativePath), 'utf8'))
}

for (const file of allFiles.filter((item) => item.endsWith('.json'))) {
  try {
    await json(file)
    passes.push(`valid JSON: ${file}`)
  } catch (error) {
    failures.push(`Invalid JSON ${file}: ${error.message}`)
  }
}

const packageJson = await json('package.json')
const packageLock = await json('package-lock.json')
const requiredScripts = {
  dev: 'vite',
  test: 'vitest run',
  build: 'tsc -b && vite build',
  'incident:trigger': 'node scripts/trigger-incident.mjs',
  'incident:reset': 'node scripts/reset-incident.mjs',
  'hook:test': 'node scripts/verify-hook-practice.mjs',
  'hook:phase': 'node scripts/set-hook-phase.mjs',
  'package:validate': 'node scripts/validate-package.mjs',
  'package:zip': 'node scripts/create-participant-zip.mjs',
}
for (const [name, command] of Object.entries(requiredScripts)) {
  check(packageJson.scripts?.[name] === command, `npm script: ${name}`, `npm script mismatch: ${name}`)
}
check(packageJson.engines?.node === '>=20.19.0', 'Node engine >=20.19.0', 'Node engine must be >=20.19.0')

const hookTemplate = await json('workshop-assets/hooks/hooks.template.json')
const hookGroup = hookTemplate.hooks?.PreToolUse?.[0]
const hookHandler = hookGroup?.hooks?.[0]
check(hookGroup?.matcher === 'Bash|apply_patch|Edit|Write', 'Hook template matcher covers shell and edits', 'Hook template matcher mismatch')
check(hookHandler?.type === 'command', 'Hook template uses command handler', 'Hook template must use type=command')
check(
  typeof hookHandler?.command === 'string' && hookHandler.command.includes('git rev-parse --show-toplevel') && hookHandler.command.includes('workshop-policy.mjs'),
  'Hook template command resolves from Git root',
  'Hook template command must resolve workshop-policy.mjs from Git root',
)
check(
  typeof hookHandler?.commandWindows === 'string' && hookHandler.commandWindows.includes('git rev-parse --show-toplevel') && hookHandler.commandWindows.includes('workshop-policy.mjs'),
  'Hook template has Windows Git-root command',
  'Hook template commandWindows mismatch',
)
check(Number.isFinite(hookHandler?.timeout) && hookHandler.timeout > 0 && hookHandler.timeout <= 10, 'Hook template uses short synchronous timeout', 'Hook template timeout must be 1-10 seconds')

const hookPolicyTemplate = await readFile(path.join(root, 'workshop-assets', 'hooks', 'workshop-policy.template.mjs'), 'utf8')
check(/TODO 1:/.test(hookPolicyTemplate) && /TODO 4:/.test(hookPolicyTemplate), 'public Hook policy remains an incomplete scaffold', 'Public Hook policy must retain participant TODOs')
check(!/function isUpstreamPush|function activeFixtureIsIncident/.test(hookPolicyTemplate), 'public Hook scaffold excludes reference solution', 'Completed Hook reference logic leaked into public scaffold')

for (const sampleName of ['allow', 'deny', 'review-edit', 'upstream-push', 'fixture-stage']) {
  const payload = await json(`workshop-assets/hooks/sample-payloads/${sampleName}.json`)
  check(payload.hook_event_name === 'PreToolUse', `Hook sample event: ${sampleName}`, `Hook sample must use PreToolUse: ${sampleName}`)
  check(typeof payload.tool_name === 'string' && typeof payload.tool_input?.command === 'string', `Hook sample input: ${sampleName}`, `Hook sample missing tool_name or command: ${sampleName}`)
  check(
    /실제(?:로)? (?:실행|적용)하지 않습니다/.test(payload.workshop_note ?? ''),
    `Hook sample is explicitly non-executing: ${sampleName}`,
    `Hook sample must say it is not executed: ${sampleName}`,
  )
}

const dependencyEntries = Object.entries({ ...packageJson.dependencies, ...packageJson.devDependencies })
for (const [name, version] of dependencyEntries) {
  check(/^\d+\.\d+\.\d+$/.test(version), `exact dependency: ${name}@${version}`, `Dependency must use an exact version: ${name}@${version}`)
  const locked = packageLock.packages?.['']?.dependencies?.[name] ?? packageLock.packages?.['']?.devDependencies?.[name]
  check(locked === version, `lock root aligned: ${name}`, `package-lock root mismatch for ${name}`)
}

const services = await json('src/data/services.json')
const active = await json('src/data/metrics.json')
const healthy = await json('fixtures/healthy/metrics.json')
const incident = await json('fixtures/checkout-latency-incident/metrics.json')
const thresholds = await json('src/data/thresholds.json')
const expectedIds = ['DEMO-SVC-001', 'DEMO-SVC-002', 'DEMO-SVC-003', 'DEMO-SVC-004', 'DEMO-SVC-005']

function uniqueIds(rows, field) {
  return new Set(rows.map((row) => row[field]))
}

function sameIds(rows, field) {
  return JSON.stringify([...uniqueIds(rows, field)].sort()) === JSON.stringify([...expectedIds].sort())
}

check(Array.isArray(services) && services.length === 5 && sameIds(services, 'id'), 'five canonical services', 'services.json must contain the five canonical IDs exactly once')
check(uniqueIds(services, 'id').size === services.length, 'unique service IDs', 'Duplicate service ID')
for (const service of services) {
  check(/^DEMO-[A-Z0-9-]+$/.test(service.id), `synthetic ID: ${service.id}`, `Non-DEMO service ID: ${service.id}`)
  check(['operational', 'degraded', 'down'].includes(service.declaredStatus), `valid declared status: ${service.id}`, `Invalid declaredStatus: ${service.id}`)
  check(typeof service.name === 'string' && typeof service.area === 'string', `service labels: ${service.id}`, `Missing service labels: ${service.id}`)
}

function validateMetrics(rows, label) {
  check(Array.isArray(rows) && rows.length === 5 && sameIds(rows, 'serviceId'), `${label} IDs aligned`, `${label} must contain each service exactly once`)
  check(uniqueIds(rows, 'serviceId').size === rows.length, `${label} IDs unique`, `${label} contains duplicate service IDs`)
  for (const row of rows) {
    const finite = ['availabilityPct', 'p95LatencyMs', 'errorRatePct'].every((field) => Number.isFinite(row[field]))
    check(finite, `${label} finite metrics: ${row.serviceId}`, `${label} has missing or non-finite metrics: ${row.serviceId}`)
    check(row.availabilityPct >= 0 && row.availabilityPct <= 100, `${label} availability range: ${row.serviceId}`, `${label} availability outside 0-100: ${row.serviceId}`)
    check(row.p95LatencyMs >= 0 && row.errorRatePct >= 0, `${label} non-negative metrics: ${row.serviceId}`, `${label} has negative metrics: ${row.serviceId}`)
    check(!Number.isNaN(Date.parse(row.observedAt)), `${label} ISO observation: ${row.serviceId}`, `${label} invalid observedAt: ${row.serviceId}`)
  }
}

validateMetrics(active, 'active')
validateMetrics(healthy, 'healthy')
validateMetrics(incident, 'incident')
check(Array.isArray(thresholds) && thresholds.length === 5 && sameIds(thresholds, 'serviceId'), 'threshold IDs aligned', 'thresholds must contain each service exactly once')
check(uniqueIds(thresholds, 'serviceId').size === thresholds.length, 'threshold IDs unique', 'Duplicate threshold serviceId')

for (const threshold of thresholds) {
  check(
    Number.isFinite(threshold.latencyThresholdMs) && threshold.latencyThresholdMs >= 0 &&
      Number.isFinite(threshold.errorRateThresholdPct) && threshold.errorRateThresholdPct >= 0,
    `valid thresholds: ${threshold.serviceId}`,
    `Missing, non-finite, or negative threshold: ${threshold.serviceId}`,
  )
  const healthyMetric = healthy.find((row) => row.serviceId === threshold.serviceId)
  check(
    healthyMetric.p95LatencyMs <= threshold.latencyThresholdMs && healthyMetric.errorRatePct <= threshold.errorRateThresholdPct,
    `healthy metrics within thresholds: ${threshold.serviceId}`,
    `Healthy fixture exceeds threshold: ${threshold.serviceId}`,
  )
}

check(JSON.stringify(active) === JSON.stringify(healthy), 'active metrics reset to healthy', 'Active metrics are not reset to healthy fixture')
const checkoutIncident = incident.find((row) => row.serviceId === 'DEMO-SVC-003')
const checkoutThreshold = thresholds.find((row) => row.serviceId === 'DEMO-SVC-003')
check(
  checkoutIncident?.p95LatencyMs === 1460 && checkoutThreshold?.latencyThresholdMs === 800 && checkoutIncident.p95LatencyMs > checkoutThreshold.latencyThresholdMs,
  'Checkout incident is 1460ms > 800ms',
  'Checkout incident contract mismatch',
)

const metricFields = ['availabilityPct', 'p95LatencyMs', 'errorRatePct']
const incidentDeltas = []
for (const healthyRow of healthy) {
  const incidentRow = incident.find((row) => row.serviceId === healthyRow.serviceId)
  for (const field of metricFields) {
    if (healthyRow[field] !== incidentRow[field]) incidentDeltas.push(`${healthyRow.serviceId}.${field}`)
  }
}
check(
  JSON.stringify(incidentDeltas) === JSON.stringify(['DEMO-SVC-003.p95LatencyMs']),
  'incident changes only Checkout p95 among status metrics',
  `Unexpected incident metric deltas: ${incidentDeltas.join(', ')}`,
)

const participantFileList = (await readFile(path.join(root, 'packaging', 'PARTICIPANT_FILELIST.txt'), 'utf8'))
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
const forbiddenReleaseRoots = ['.git', '.codex', 'node_modules', 'dist', 'workshop-brief.json', 'workshop-design', 'facilitator', 'solutions']
for (const forbidden of forbiddenReleaseRoots) {
  check(!participantFileList.includes(forbidden), `participant filelist excludes ${forbidden}`, `Participant filelist must exclude ${forbidden}`)
}

const releaseFiles = allFiles.filter((file) =>
  participantFileList.some((entry) => file === entry || file.startsWith(`${entry}${path.sep}`)),
)
const textReleaseFiles = releaseFiles.filter((file) => /\.(?:md|json|mjs|ts|tsx|css|html|yml|yaml|txt)$/.test(file) && file !== 'scripts/validate-package.mjs')
const detectors = [
  ['API key pattern', /sk-[A-Za-z0-9_-]{20,}/],
  ['AWS key pattern', /AKIA[0-9A-Z]{16}/],
  ['Bearer token pattern', /Bearer\s+[A-Za-z0-9._~+/=-]{20,}/],
  ['private key pattern', /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/],
  ['internal URL pattern', /https?:\/\/(?:localhost|127\.0\.0\.1|[\w-]+\.(?:internal|corp|local))(?:[:/]|$)/i],
  ['email address pattern', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i],
]
for (const [label, regex] of detectors) {
  const hits = []
  for (const file of textReleaseFiles) {
    const content = await readFile(path.join(root, file), 'utf8')
    if (regex.test(content)) hits.push(file)
  }
  check(hits.length === 0, `participant release has no ${label}`, `${label} found in: ${hits.join(', ')}`)
}

function containsForbiddenCustomerDigest(text) {
  const normalized = text.toLocaleLowerCase('ko-KR').replace(/[^a-z가-힣]/g, '')
  const forbidden = [
    { length: 12, digest: '503d8bfc1e907f84984308971ddd0239d1b31341e182ce65e15909ec6bb9881f' },
    { length: 6, digest: '3f22486822d9e28aa41e339a1dd675b5eda7f2ad22381f8dade72906e091ccd4' },
    { length: 3, digest: 'd1a9a69be1a62ea1dd09a7e69effd40aa5cee801eed6d3be32c4795ffd0f3ca3' },
  ]
  return forbidden.some(({ length, digest }) => {
    for (let index = 0; index <= normalized.length - length; index += 1) {
      if (createHash('sha256').update(normalized.slice(index, index + length)).digest('hex') === digest) return true
    }
    return false
  })
}

const customerBrandHits = []
for (const file of textReleaseFiles) {
  const content = await readFile(path.join(root, file), 'utf8')
  if (containsForbiddenCustomerDigest(content)) customerBrandHits.push(file)
}
check(customerBrandHits.length === 0, 'participant release has no customer brand', `Customer brand found in: ${customerBrandHits.join(', ')}`)

const runtimeFiles = releaseFiles.filter((file) => file.startsWith(`src${path.sep}`) || file.startsWith(`fixtures${path.sep}`) || file.startsWith(`examples${path.sep}`) || file === 'index.html')
const runtimeBrandHits = []
for (const file of runtimeFiles) {
  const content = await readFile(path.join(root, file), 'utf8')
  if (containsForbiddenCustomerDigest(content)) runtimeBrandHits.push(file)
}
check(runtimeBrandHits.length === 0, 'runtime contains no customer brand', `Customer brand found in runtime: ${runtimeBrandHits.join(', ')}`)

const participantText = await Promise.all(
  releaseFiles.filter((file) => file.startsWith(`participant${path.sep}`) && file.endsWith('.md')).map((file) => readFile(path.join(root, file), 'utf8')),
)
const participantCombined = participantText.join('\n')
for (const command of ['npm install', 'npm run dev', 'npm test', 'npm run build', 'npm run incident:trigger', 'npm run incident:reset']) {
  check(participantCombined.includes(command), `participant command documented: ${command}`, `Participant docs missing command: ${command}`)
}
for (const phrase of ['workshop-records/record.json', 'remaining_delta', 'Sites', '공통 완료 조건이 아닙니다']) {
  check(participantCombined.includes(phrase), `participant contract documented: ${phrase}`, `Participant docs missing contract phrase: ${phrase}`)
}
const publicRepositoryUrl = 'https://github.com/openjayyum-lab/codex-handson'
const readmeText = await readFile(path.join(root, 'README.md'), 'utf8')
const startHereText = await readFile(path.join(root, 'START_HERE.md'), 'utf8')
check(readmeText.includes(`${publicRepositoryUrl}.git`) && startHereText.includes(`${publicRepositoryUrl}.git`), 'canonical public clone URL documented', 'README and START_HERE must contain the canonical public clone URL')
check(!/(?:facilitator|solutions)\//.test(`${readmeText}\n${startHereText}`), 'public start docs have no missing answer-key links', 'README or START_HERE links to excluded facilitator/solutions paths')

if (sourceProfile) {
  const brief = await json('workshop-brief.json')
  check(brief.meta?.stage === 'production', 'brief stage is production', 'workshop brief stage must be production')
  check(brief.validation?.production_authorized === true, 'local production authorized', 'Local production authorization missing')
  check(brief.validation?.github_source_repository_authorized === true, 'public participant source authorized', 'Public source repository authorization missing')
  check(brief.validation?.github_initial_push_authorized === true, 'initial public push authorized', 'Initial public push authorization missing')
  check(brief.validation?.github_release_authorized === false && brief.validation?.github_further_push_authorized === false, 'GitHub Release and further producer push not authorized', 'Release and further push must remain unapproved')
  check(brief.validation?.sites_deployment_authorized === false && brief.validation?.customer_delivery_authorized === false, 'Sites and customer delivery not authorized', 'Sites and customer delivery must remain unapproved')
  check(brief.public_source?.repository_url === publicRepositoryUrl && brief.public_source?.repository_profile === 'participant', 'public source profile recorded', 'Public source URL/profile mismatch')
  check(brief.official_pattern?.verified_main_commit === '4a85c3018d20ceef48bf7549450c567896501bf9', 'Cookbook commit recorded', 'Cookbook verified commit mismatch')

  const facilitatorText = await Promise.all(managementRequired.filter((file) => file.startsWith('facilitator/') && file.endsWith('.md')).map((file) => readFile(path.join(root, file), 'utf8')))
  const facilitatorCombined = facilitatorText.join('\n')
  for (const phrase of ['3/3', '2 pass / 1', '11/11', '1460', '800', 'Sites']) {
    check(facilitatorCombined.includes(phrase), `facilitator expected result documented: ${phrase}`, `Facilitator docs missing expected result: ${phrase}`)
  }
}

const version = (await readFile(path.join(root, 'VERSION'), 'utf8')).trim()
const manifest = await json('release-manifest.json')
const appSource = await readFile(path.join(root, 'src', 'App.tsx'), 'utf8')
check(version === packageJson.version && version === manifest.version, 'VERSION, package, manifest aligned', 'Version mismatch')
check(appSource.includes(`v${version}`), 'UI footer version aligned', 'UI footer version mismatch')
check(manifest.sourceRef === `v${version}`, 'release source tag aligned', 'release manifest sourceRef mismatch')
check(manifest.participantReleaseExcludes?.includes('facilitator') && manifest.participantReleaseExcludes?.includes('solutions'), 'answer and solution excluded from participant release', 'Participant release must exclude facilitator and solutions')
check(manifest.publicRepositoryUrl === publicRepositoryUrl && manifest.publicRepositoryProfile === 'participant', 'manifest public participant source aligned', 'Manifest public source URL/profile mismatch')
check(manifest.initialPublicRepositoryPushAuthorized === true && manifest.githubReleaseAuthorized === false && manifest.furtherProducerPushAuthorized === false, 'manifest GitHub authorization scoped', 'Manifest GitHub authorization mismatch')
check(manifest.participantWritesTarget === 'participant-owned repository only', 'participant writes target own repository', 'Participant writes must target participant-owned repository')

console.log(`Package validation (${sourceProfile ? 'source' : 'participant'} profile): ${passes.length} checks passed, ${failures.length} failed.`)
for (const failure of failures) console.error(`FAIL: ${failure}`)
if (failures.length > 0) process.exitCode = 1
