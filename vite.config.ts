import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Serve api/explain.ts during `npm run dev`.
 *
 * In production Vercel turns everything under api/ into a serverless function
 * on its own. The dev server knows nothing about that, so without this the
 * Explain button would only ever work on the deployed site - and a feature you
 * cannot run locally is a feature you cannot debug.
 *
 * The handler is written against the Web Request/Response API, which is what
 * Vercel runs, so the same file works in both places with no branching.
 */
function apiRoutes(): Plugin {
  return {
    name: 'local-api-routes',
    configureServer(server) {
      server.middlewares.use('/api/explain', async (req, res) => {
        try {
          const { default: handler } = await server.ssrLoadModule('/api/explain.ts')

          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const body = Buffer.concat(chunks)

          const headers = new Headers()
          for (const [key, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') headers.set(key, value)
          }

          const request = new Request(`http://localhost${req.url ?? '/'}`, {
            method: req.method,
            headers,
            body: body.length > 0 ? body : undefined,
          })

          const response: Response = await handler(request)

          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          console.error('[local-api-routes]', error)
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: 'Local API route failed. See the terminal.' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), apiRoutes()],
})
