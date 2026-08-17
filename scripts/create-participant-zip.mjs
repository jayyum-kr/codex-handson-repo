import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const version = (await readFile(path.join(root, 'VERSION'), 'utf8')).trim()
const paths = (await readFile(path.join(root, 'packaging', 'PARTICIPANT_FILELIST.txt'), 'utf8'))
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))

const args = process.argv.slice(2)
let sourceRef = `v${version}`
let output = path.resolve(root, '..', `beauty-commerce-health-lab-${version}-participant.zip`)

for (let index = 0; index < args.length; index += 1) {
  if (args[index] === '--ref' && args[index + 1]) sourceRef = args[++index]
  else if (args[index] === '--output' && args[index + 1]) output = path.resolve(args[++index])
  else throw new Error(`Unknown or incomplete argument: ${args[index]}`)
}

const status = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim()
if (status) {
  throw new Error('Refusing to package a dirty source checkout. Commit and tag the approved source first.')
}

execFileSync('git', ['rev-parse', '--verify', `${sourceRef}^{commit}`], { cwd: root, stdio: 'ignore' })
for (const entry of paths) {
  execFileSync('git', ['cat-file', '-e', `${sourceRef}:${entry}`], { cwd: root, stdio: 'ignore' })
}

execFileSync(
  'git',
  ['archive', '--format=zip', `--prefix=beauty-commerce-health-lab/`, `--output=${output}`, sourceRef, ...paths],
  { cwd: root, stdio: 'inherit' },
)

const archive = await readFile(output)
const sha256 = createHash('sha256').update(archive).digest('hex')
console.log(JSON.stringify({ sourceRef, output, sha256, entries: paths.length }, null, 2))
