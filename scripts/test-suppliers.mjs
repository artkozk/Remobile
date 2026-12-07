import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import fs from 'node:fs'

const output = resolve('tmp-supplier-test.cjs')
try {
  await build({ entryPoints: ['server/suppliers.ts'], bundle: true, format: 'cjs', platform: 'node', outfile: output, logLevel: 'silent' })
  const { searchSuppliers } = createRequire(import.meta.url)(output)
  const report = await searchSuppliers('iPhone 13 дисплей')
  const counts = Object.fromEntries(['Smart48', 'Liberty'].map(supplier => [supplier, report.items.filter(item => item.supplier === supplier).length]))
  if (!counts.Smart48 || !counts.Liberty) throw new Error(`Каталог не вернул товары: ${JSON.stringify({ counts, errors: report.errors })}`)
  if (report.items.some(item => !item.name || !item.url || item.price <= 0)) throw new Error('В каталоге есть неполная карточка')
  if (!report.items.some(item => item.models.includes('iPhone 13'))) throw new Error('Не определена совместимость с iPhone 13')
  console.log(JSON.stringify({ tests: 'passed', counts, total: report.items.length, errors: report.errors }, null, 2))
} finally {
  fs.rmSync(output, { force: true })
}
