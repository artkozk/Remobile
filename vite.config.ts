import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'
import { searchSuppliers } from './server/suppliers'
import { workspaceSeed } from './server/workspaceSeed'

function supplierApi(): Plugin {
  const cache = new Map<string, { at: number; result: Awaited<ReturnType<typeof searchSuppliers>> }>()
  const handler = async (req: { url?: string; method?: string }, res: { statusCode: number; setHeader: (name: string, value: string) => void; end: (body: string) => void }, next: () => void) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== '/api/suppliers/search') return next()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    if (req.method !== 'GET') { res.statusCode = 405; res.end(JSON.stringify({ error: 'Метод не поддерживается' })); return }
    const query = (url.searchParams.get('q') ?? '').trim().slice(0, 120)
    if (query.length < 2) { res.statusCode = 400; res.end(JSON.stringify({ error: 'Введите минимум два символа' })); return }
    try {
      const cached = cache.get(query.toLocaleLowerCase('ru'))
      const result = cached && Date.now() - cached.at < 5 * 60_000 ? cached.result : await searchSuppliers(query)
      cache.set(query.toLocaleLowerCase('ru'), { at: Date.now(), result })
      res.statusCode = 200
      res.end(JSON.stringify(result))
    } catch (cause) {
      res.statusCode = 502
      res.end(JSON.stringify({ error: cause instanceof Error ? cause.message : 'Не удалось обновить каталоги' }))
    }
  }
  return {
    name: 'remobile-supplier-api',
    configureServer: server => { server.middlewares.use(handler) },
    configurePreviewServer: server => { server.middlewares.use(handler) },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [inspectAttr(), react(), supplierApi(), workspaceSeed()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
