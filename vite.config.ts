import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Mod demo: tanpa Supabase, "npm run dev" menjalankan pangkalan data tempatan dalam folder .demo-db.
function demoDb(): Plugin {
  return {
    name: 'energy-quest-demo-db',
    apply: 'serve',
    async configureServer(server) {
      const { openDb, callRpc, DEMO_TEACHER } = await import('./scripts/local-db.ts')
      const db = await openDb(process.env.EQ_DEMO_DB === 'memory' ? undefined : '.demo-db')
      server.config.logger.info('\n  Mod demo: data disimpan dalam .demo-db. Isi .env.local untuk guna Supabase.\n')
      server.middlewares.use('/api/rpc/', async (req, res) => {
        let body = ''
        for await (const chunk of req) body += chunk
        res.setHeader('content-type', 'application/json')
        try {
          const fn = (req.url ?? '').replace(/^\//, '').split('?')[0]
          const data = await callRpc(db, fn, JSON.parse(body || '{}'), req.headers['x-demo-guru'] ? DEMO_TEACHER : undefined, req.socket.remoteAddress)
          res.end(JSON.stringify(data ?? null))
        } catch (e) {
          res.statusCode = 400
          res.end(JSON.stringify({ message: (e as Error).message }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwindcss(), ...(env.VITE_SUPABASE_URL ? [] : [demoDb()])],
    server: { watch: { ignored: ['**/.demo-db/**'] } },
    build: { chunkSizeWarningLimit: 900 },
  }
})
