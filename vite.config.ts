import { mkdir, writeFile } from 'node:fs/promises'
import type { IncomingMessage } from 'node:http'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { isClipName } from './src/features/coach/calibration/clip-name.ts'

/**
 * Serve api/explain.ts during `npm run dev`.
 *
 * In production Vercel turns everything under api/ into a serverless function
 * on its own. The dev server knows nothing about that, so without this the
 * Explain button would only ever work on the deployed site - and a feature you
 * cannot run locally is a feature you cannot debug.
 *
 * The handler takes Node's (req, res), which is exactly what Vercel's Node
 * runtime passes and exactly what Vite's middleware already has, so nothing
 * needs converting and the same file runs unchanged in both places.
 */
function apiRoutes(): Plugin {
  return {
    name: 'local-api-routes',
    configureServer(server) {
      server.middlewares.use('/api/explain', async (req, res) => {
        try {
          const { default: handler } = await server.ssrLoadModule('/api/explain.ts')
          await handler(req, res)
        } catch (error) {
          console.error('[local-api-routes]', error)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ error: 'Local API route failed. See the terminal.' }))
          }
        }
      })
    },
  }
}

const CLIPS_FOLDER = 'data/private/clips'
/** A two-minute clip at 30 frames a second is about 7 MB. */
const MAX_CLIP_BYTES = 30_000_000
const LOOPBACK_ADDRESSES = ['127.0.0.1', '::1', '::ffff:127.0.0.1']

/**
 * Only this computer, and only pages served by this dev server. Another site
 * open in the browser could otherwise write files here.
 */
function isLocalRequest(req: IncomingMessage): boolean {
  const { origin, host } = req.headers
  return LOOPBACK_ADDRESSES.includes(req.socket.remoteAddress ?? '') && origin === `http://${host}`
}

async function readBody(req: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > MAX_CLIP_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * Lets the coach page save a clip's numbers as test data (spec 010, part A).
 * `apply: 'serve'` keeps it out of every build.
 */
function clipStorage(): Plugin {
  return {
    name: 'local-clip-storage',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev/clips', async (req, res) => {
        const reply = (status: number, text: string) => {
          res.statusCode = status
          res.setHeader('content-type', 'text/plain; charset=utf-8')
          res.end(text)
        }

        try {
          if (req.method !== 'POST') return reply(405, 'Only POST')
          if (!isLocalRequest(req)) return reply(403, 'Only from this computer')

          const body = await readBody(req)
          if (body === null) return reply(413, 'Clip too big')

          const { clip } = JSON.parse(body) as { clip?: unknown }
          if (typeof clip !== 'string' || !isClipName(clip)) {
            return reply(400, 'Clip name not allowed')
          }

          const file = `${CLIPS_FOLDER}/${clip}.clip.json`
          await mkdir(path.join(server.config.root, CLIPS_FOLDER), { recursive: true })
          await writeFile(path.join(server.config.root, file), body)
          reply(200, file)
        } catch (error) {
          console.error('[local-clip-storage]', error)
          reply(500, 'Could not save the clip. See the terminal.')
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), apiRoutes(), clipStorage()],
})
