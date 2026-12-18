import tailwindcss from '@tailwindcss/vite'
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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), apiRoutes()],
})
