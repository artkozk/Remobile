import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { splitOrders } from '../src/lib/orderArchive'
import type { CashState, Part, RepairOrder } from '../src/types'

export function workspaceSeed(): Plugin {
  const source = resolve(process.env.REMOBILE_LOCAL_SEED || 'public/data/livesklad.json')
  let cached: { version: number; files: Promise<Map<string, string>> } | undefined

  async function files() {
    const mtimeMs = await stat(source).then(file => file.mtimeMs).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return -1
      throw error
    })
    if (cached?.version !== mtimeMs) {
      cached = {
        version: mtimeMs,
        files: (mtimeMs === -1 ? Promise.resolve('{"orders":[],"parts":[]}') : readFile(source, 'utf8')).then(text => {
          const { orders, parts, cash } = JSON.parse(text.replace(/^\uFEFF/, '')) as { orders: RepairOrder[]; parts: Part[]; cash?: CashState }
          const { current, archive } = splitOrders(orders)
          return new Map([
            ['data/livesklad-current.json', JSON.stringify(current)],
            ['data/livesklad-archive.json', JSON.stringify(archive)],
            ['data/livesklad-operations.json', JSON.stringify({ parts, cash })],
          ])
        }),
      }
    }
    return cached.files
  }

  return {
    name: 'remobile-workspace-seed',
    configureServer(server) {
      void files().catch(() => { /* Report a missing export when requested. */ })
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0]?.slice(1) ?? ''
        if (!/^data\/livesklad-(current|archive|operations)\.json$/.test(name)) return next()
        void files().then(data => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache')
          res.end(data.get(name))
        }, next)
      })
    },
    async generateBundle() {
      for (const [fileName, source] of await files()) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
