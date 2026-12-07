import { load } from 'cheerio'
import { inferPart } from '../src/lib/domain'
import type { SupplierPart } from '../src/types'

const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36', 'Accept-Language': 'ru-RU,ru;q=0.9' }
const priceNumber = (value: string) => Number(value.replace(/[^\d,.]/g, '').replace(/\s/g, '').replace(',', '.')) || 0
const clean = (value: string) => value.replace(/\s+/g, ' ').trim()
const absolute = (url: string, base: string) => new URL(url, base).toString()

function canonicalModel(value: string) {
  return clean(value)
    .replace(/iphone/i, 'iPhone').replace(/ipad/i, 'iPad')
    .replace(/redmi/i, 'Redmi').replace(/poco/i, 'Poco').replace(/xiaomi/i, 'Xiaomi')
    .replace(/galaxy/i, 'Galaxy').replace(/dualsense/i, 'DualSense')
    .replace(/\b(pro|max|plus|mini|ultra|note)\b/gi, word => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .replace(/\b(\d)g\b/gi, match => match.toUpperCase())
}

export function supplierModels(name: string, compatibility = '') {
  const source = `${compatibility}, ${name}`
  const found = new Set<string>()
  const patterns = [
    /iPhone\s*\d{1,2}(?:\s*(?:Pro\s*Max|Pro|Plus|Mini))?/gi,
    /iPhone\s*SE(?:\s*\d)?/gi,
    /iPad\s*(?:Pro|Air|Mini)?\s*\d{0,2}(?:[.,]\d)?(?:\s*(?:Pro|Air|Mini))?/gi,
    /(?:Redmi|Poco)\s+[A-Z]?\d+[A-Z]?(?:\s+(?:Note|Pro\s*Max|Pro|Plus|Ultra|Max|5G|4G|Prime))+/gi,
    /(?:Redmi|Poco)\s+(?:Note\s+)?\d+[A-Z]?(?:\s+(?:Pro|Plus|Ultra|5G|4G))*/gi,
    /Galaxy\s+[A-Z]\d{1,3}[A-Z]?(?:\s+(?:Plus|Ultra|FE|5G|4G))*/gi,
    /DualSense\s*(?:PS5|Edge)?/gi,
    /JBL\s+(?:Charge|Flip|Go|Xtreme|Boombox)\s*\d*/gi,
  ]
  for (const pattern of patterns) for (const match of source.matchAll(pattern)) found.add(canonicalModel(match[0]))
  // Обозначения вида iPhone 12/13/14 — три разные совместимые модели.
  for (const match of source.matchAll(/iPhone\s*(\d{1,2})((?:\s*\/\s*\d{1,2})+)/gi)) {
    found.add(`iPhone ${match[1]}`)
    for (const suffix of match[2].matchAll(/\d{1,2}/g)) found.add(`iPhone ${suffix[0]}`)
  }
  return [...found]
}

function makePart(supplier: SupplierPart['supplier'], id: string, name: string, url: string, price: number, stock: number, availability: string, sku = '', retailPrice?: number, compatibility = ''): SupplierPart | null {
  if (!name || !url || !Number.isFinite(price) || price <= 0) return null
  const inferred = inferPart(name)
  const models = supplierModels(name, compatibility)
  const deviceTypes = /ipad|планшет/i.test(name) ? ['Планшет'] : inferred.deviceTypes
  const category = /диспл|экран|матрица/i.test(name) ? 'Дисплеи' : inferred.category
  return {
    id: `${supplier.toLowerCase()}-${id || sku || url}`, supplier, name, url, price, stock,
    availability: availability || (stock > 0 ? 'В наличии' : 'Нет в наличии'),
    sku: sku || undefined, retailPrice, category, deviceTypes, models,
    quality: /incell|oled|original|ориг|jk\b|zy\b|gx\b|dd\b/i.test(name) ? clean(name.match(/\(([^)]+)\)/g)?.slice(-1)[0]?.replace(/[()]/g, '') ?? '') : undefined,
    priceType: 'Публичная цена', updatedAt: new Date().toISOString(),
  }
}

async function getHtml(url: string) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.text()
}

export async function searchSmart48(query: string): Promise<SupplierPart[]> {
  const url = `https://smart-48.ru/index.php?route=product/search&search=${encodeURIComponent(query)}`
  const $ = load(await getHtml(url))
  const result: SupplierPart[] = []
  $('.product-layout').each((_, element) => {
    const card = $(element)
    const link = card.find('.product-name a').first()
    const name = clean(link.text())
    const href = link.attr('href') ?? ''
    const id = clean(card.find('.aval-product-id').first().text())
    const sku = clean(card.find('.product_model').first().text()).replace(/^код\s*:/i, '')
    const price = priceNumber(card.find('.left-caption .regular-price .price').first().text())
    const stock = Number(clean(card.find('.aval-product-quantity').first().text())) || 0
    const availability = clean(card.find('.text-available').first().text())
    let productUrl = absolute(href, 'https://smart-48.ru')
    if (id) productUrl = `https://smart-48.ru/index.php?route=product/product&product_id=${encodeURIComponent(id)}`
    const part = makePart('Smart48', id, name, productUrl, price, stock, availability, sku)
    if (part) result.push(part)
  })
  return result
}

export async function searchLiberty(query: string): Promise<SupplierPart[]> {
  const url = `https://liberti.ru/search/?q=${encodeURIComponent(query)}`
  const $ = load(await getHtml(url))
  const result: SupplierPart[] = []
  $('.product-list-item').each((_, element) => {
    const card = $(element)
    const link = card.find('.product-list-item__name-link').first()
    const name = clean(link.text())
    const href = link.attr('href') ?? ''
    const sku = clean(card.find('.product-list-item__article').first().text()).replace(/^Артикул\s*:/i, '')
    const price = priceNumber(card.find('.product-list-item__price--main .product-list-item__price-value').first().text())
    const retailPrice = priceNumber(card.find('.product-list-item__price--other').filter((_, node) => /Розничная/i.test($(node).text())).find('.product-list-item__price-value').first().text()) || undefined
    const text = clean(card.text())
    const stockMatch = text.match(/В наличии\s+(\d+)\s*шт/i)
    const stock = /Нет в наличии/i.test(text) ? 0 : stockMatch ? Number(stockMatch[1]) : /более\s+100\s*шт/i.test(text) ? 100 : 1
    const availability = /Нет в наличии/i.test(text) ? 'Нет в наличии' : stockMatch ? `В наличии ${stock} шт.` : /более\s+100\s*шт/i.test(text) ? 'Более 100 шт.' : 'В наличии'
    const compatibility = clean(card.find('.product-list-item__props').first().text()).replace(/^.*Совместимость\s*:/i, '')
    const part = makePart('Liberty', sku || href, name, absolute(href, 'https://liberti.ru'), price, stock, availability, sku, retailPrice, compatibility)
    if (part) result.push(part)
  })
  return result
}

export interface SupplierSearchResult {
  items: SupplierPart[]
  errors: { supplier: string; message: string }[]
  updatedAt: string
}

export async function searchSuppliers(query: string): Promise<SupplierSearchResult> {
  const searches = [
    { supplier: 'Smart48', run: () => searchSmart48(query) },
    { supplier: 'Liberty', run: () => searchLiberty(query) },
  ] as const
  const settled = await Promise.allSettled(searches.map(search => search.run()))
  const items: SupplierPart[] = []
  const errors: { supplier: string; message: string }[] = []
  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') items.push(...result.value)
    else errors.push({ supplier: searches[index].supplier, message: result.reason instanceof Error ? result.reason.message : 'Каталог временно недоступен' })
  })
  return { items, errors, updatedAt: new Date().toISOString() }
}
