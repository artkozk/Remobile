import type { SupplierPart } from '../types'
import { inferPart } from './domain'
import { normalize } from './search'

const numberValue = (value: unknown, fallback = 0) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback
  const parsed = Number(String(value ?? '').replace(/[^\d,.-]/g, '').replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : fallback
}
const textValue = (value: unknown) => String(value ?? '').trim()
const supplierValue = (value: unknown, fallback: 'Smart48' | 'Liberty') => /libert/i.test(textValue(value)) ? 'Liberty' : /smart/i.test(textValue(value)) ? 'Smart48' : fallback

function normalizePart(source: Record<string, unknown>, index: number, fallbackSupplier: 'Smart48' | 'Liberty'): SupplierPart | null {
  const row = Object.fromEntries(Object.entries(source).map(([key, value]) => [normalize(key), value]))
  const pick = (...keys: string[]) => keys.map(key => row[normalize(key)]).find(value => value !== undefined && value !== null && value !== '')
  const name = textValue(pick('name', 'Название', 'Наименование', 'Товар'))
  const price = numberValue(pick('price', 'Ваша цена', 'Цена со скидкой', 'Цена', 'Оптовая цена', 'Цена руб'))
  if (!name || price <= 0) return null
  const supplier = supplierValue(pick('supplier', 'Поставщик'), fallbackSupplier)
  const inferred = inferPart(name)
  const sku = textValue(pick('sku', 'Артикул', 'Код', 'Код товара'))
  const rawModels = pick('models', 'Совместимость', 'Модели')
  const models = Array.isArray(rawModels) ? rawModels.map(textValue).filter(Boolean) : textValue(rawModels).split(/[,;]/).map(value => value.trim()).filter(Boolean)
  const stockText = textValue(pick('stock', 'Остаток', 'Количество', 'Доступно', 'Наличие'))
  const availability = textValue(pick('availability', 'Наличие'))
  const stock = /нет|отсутств|под заказ/i.test(stockText) ? 0 : Math.max(0, Math.floor(numberValue(stockText, /^(?:да|в наличии|есть)$/i.test(stockText) ? 1 : 0)))
  const url = textValue(pick('url', 'Ссылка'))
  return {
    id: textValue(pick('id')) || `${supplier.toLowerCase()}-import-${sku || index}`,
    supplier, name, price, sku: sku || undefined, url: /^https?:\/\//i.test(url) ? url : undefined,
    stock, availability: availability || (stock > 0 ? `${stock} шт. по прайсу` : stockText ? 'Нет в наличии' : 'Остаток не указан'),
    priceType: 'Импортированный прайс', updatedAt: new Date().toISOString(),
    retailPrice: numberValue(pick('retailPrice', 'Розничная цена')) || undefined,
    category: textValue(pick('category', 'Категория', 'Группа')) || inferred.category,
    deviceTypes: inferred.deviceTypes, models: models.length ? models : inferred.models,
  }
}

function parseCsv(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0]
  const delimiter = firstLine.includes('\t') ? '\t' : (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { cell += '"'; index++ } else quoted = !quoted
    } else if (char === delimiter && !quoted) { row.push(cell); cell = '' }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index++
      row.push(cell); if (row.some(value => value.trim())) rows.push(row); row = []; cell = ''
    } else cell += char
  }
  row.push(cell); if (row.some(value => value.trim())) rows.push(row)
  if (rows.length < 2) return []
  const headers = rows[0].map(value => value.replace(/^\ufeff/, '').trim())
  return rows.slice(1).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])))
}

export function parseSupplierPriceFile(text: string, fallbackSupplier: 'Smart48' | 'Liberty') {
  let rows: Record<string, unknown>[]
  try {
    if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
      const data = JSON.parse(text) as { items?: Record<string, unknown>[] } | Record<string, unknown>[]
      rows = Array.isArray(data) ? data : data.items ?? []
    } else rows = parseCsv(text)
  } catch { throw new Error('Не удалось прочитать файл. Используйте JSON или CSV с заголовками.') }
  const parts = rows.map((row, index) => row && typeof row === 'object' ? normalizePart(row, index, fallbackSupplier) : null).filter((part): part is SupplierPart => Boolean(part))
  const unique = [...new Map(parts.map(part => [part.id, part])).values()]
  if (!unique.length) throw new Error('Не найдены товары с названием и ценой. Нужны колонки «Название», «Цена», необязательно «Артикул», «Остаток», «Совместимость».')
  return unique
}
