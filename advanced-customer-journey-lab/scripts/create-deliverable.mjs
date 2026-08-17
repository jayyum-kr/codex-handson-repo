import { execFileSync } from 'node:child_process'
import { cp, mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const entries = (await readFile(path.join(root, 'packaging', 'PARTICIPANT_FILELIST.txt'), 'utf8'))
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
const output = path.resolve(process.argv[2] ?? path.join(root, '..', 'advanced-customer-journey-lab-participant.zip'))
const stagingRoot = await mkdtemp(path.join(tmpdir(), 'customer-journey-deliverable-'))
const packageRoot = path.join(stagingRoot, 'advanced-customer-journey-lab')

try {
  await rm(output, { force: true })
  await mkdir(packageRoot, { recursive: true })
  for (const entry of entries) {
    const destination = path.join(packageRoot, entry)
    await mkdir(path.dirname(destination), { recursive: true })
    await cp(path.join(root, entry), destination, { recursive: true })
  }
  execFileSync('zip', ['-q', '-r', output, 'advanced-customer-journey-lab'], { cwd: stagingRoot })
  console.log(output)
} finally {
  await rm(stagingRoot, { recursive: true, force: true })
}
