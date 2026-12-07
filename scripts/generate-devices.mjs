import fs from 'node:fs'

const database = JSON.parse(fs.readFileSync('public/data/livesklad.json', 'utf8'))
const models = new Map()
for (const order of database.orders ?? []) {
  const brand = String(order.device?.brand ?? '').replace(/\s+/g, ' ').trim()
  const model = String(order.device?.model ?? '').replace(/\s+/g, ' ').trim()
  const type = String(order.device?.type ?? 'Другое').trim() || 'Другое'
  if (!brand || !model) continue
  const key = `${brand}\0${model}`.toLocaleLowerCase('ru-RU')
  if (!models.has(key)) models.set(key, { brand, model, type })
}
const items = [...models.values()].sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'ru'))
const source = `import type { DeviceModel } from '../data'\n\n// Только марки, модели и типы устройств; клиентские данные сюда не входят.\nexport const importedDeviceModels: DeviceModel[] = ${JSON.stringify(items, null, 2)}\n`
fs.writeFileSync('src/generated/deviceModels.ts', source)
console.log(JSON.stringify({ models: items.length }))
