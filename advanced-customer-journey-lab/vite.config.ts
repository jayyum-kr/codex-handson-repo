import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { selectRuntimeState, type RuntimeStateEnvelope } from './src/lib/runtimeState.ts'

const runtimeStatePath = path.resolve(process.cwd(), '.lab-runtime', 'current-incident.json')
const allowedIncidentIds = new Set(['DEMO-INC-CHECKOUT-HOLD', 'DEMO-INC-SHADE-FANOUT'])

function isRuntimeState(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false
  const state = value as Record<string, unknown>
  if (state.schemaVersion !== 1 || typeof state.capturedAt !== 'string' || typeof state.clientId !== 'string') return false
  if (state.resetAtEpochMs !== undefined && !Number.isFinite(state.resetAtEpochMs)) return false
  if (state.incident === null) return true
  if (!state.incident || typeof state.incident !== 'object') return false
  return allowedIncidentIds.has(String((state.incident as Record<string, unknown>).id ?? ''))
}

function runtimeStateBridge(): Plugin {
  return {
    name: 'beauty-lab-runtime-state',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__lab/runtime-state', async (request, response) => {
        response.setHeader('Content-Type', 'application/json; charset=utf-8')

        if (request.method === 'GET') {
          try {
            response.end(await readFile(runtimeStatePath, 'utf8'))
          } catch {
            response.statusCode = 404
            response.end(JSON.stringify({ error: 'RUNTIME_STATE_NOT_FOUND' }))
          }
          return
        }

        if (request.method !== 'POST') {
          response.statusCode = 405
          response.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }))
          return
        }

        try {
          let body = ''
          for await (const chunk of request) {
            body += chunk
            if (body.length > 2_000_000) throw new Error('PAYLOAD_TOO_LARGE')
          }
          const parsed: unknown = JSON.parse(body)
          if (!isRuntimeState(parsed)) throw new Error('INVALID_RUNTIME_STATE')

          let stateToWrite = parsed
          try {
            const existing = JSON.parse(await readFile(runtimeStatePath, 'utf8')) as RuntimeStateEnvelope
            stateToWrite = selectRuntimeState(existing, parsed)
          } catch {
            // No prior state is expected on the first dashboard load.
          }

          await mkdir(path.dirname(runtimeStatePath), { recursive: true })
          const temporaryPath = `${runtimeStatePath}.${process.pid}.tmp`
          await writeFile(temporaryPath, `${JSON.stringify(stateToWrite, null, 2)}\n`, 'utf8')
          await rename(temporaryPath, runtimeStatePath)
          response.end(JSON.stringify({ ok: true }))
        } catch (error) {
          response.statusCode = error instanceof SyntaxError ? 400 : 422
          response.end(JSON.stringify({
            error: error instanceof Error ? error.message : 'INVALID_RUNTIME_STATE',
          }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), runtimeStateBridge()],
  server: {
    port: 5180,
    strictPort: false,
  },
  preview: {
    port: 4180,
    strictPort: false,
  },
})
