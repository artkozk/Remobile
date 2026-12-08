import type { DeviceModel } from '../data'
import { fuzzyFilter, normalize } from './search'

const brandAliases: Record<string, string> = {
  apple: 'Apple', aple: 'Apple', iphon: 'Apple', iphone: 'Apple', айфон: 'Apple', эпл: 'Apple',
  'apple iphone': 'Apple', 'apple iphon': 'Apple', 'apple watch': 'Apple', 'apple ipad': 'Apple',
  samsung: 'Samsung', samsug: 'Samsung', samsng: 'Samsung', самсунг: 'Samsung', самсун: 'Samsung',
  infinix: 'Infinix', infnix: 'Infinix', инфиникс: 'Infinix',
  xiaomi: 'Xiaomi', сяоми: 'Xiaomi', ксяоми: 'Xiaomi',
  honor: 'Honor', хонор: 'Honor', huawei: 'Huawei', хуавей: 'Huawei',
  realme: 'Realme', реалми: 'Realme', poco: 'POCO', поко: 'POCO',
}

export function canonicalBrand(value: string) {
  return brandAliases[normalize(value)] ?? value.trim().replace(/\s+/g, ' ')
}

export function canonicalModel(value: string) {
  return value.trim().replace(/\s+/g, ' ').replace(/^(?:iphon(?:e)?|айфон)(?=\s|\d|$)/iu, 'iPhone')
    .replace(/^iPhone(?=\d)/, 'iPhone ')
}

export function uniqueDeviceModels(input: DeviceModel[]) {
  const models = new Map<string, DeviceModel>()
  for (const item of input) {
    const brand = canonicalBrand(item.brand)
    const withoutBrand = item.model.trim().replace(/^([^\s]+)\s+(.+)$/, (full, first: string, rest: string) =>
      normalize(canonicalBrand(first)) === normalize(brand) && !/^iphon|^айфон/iu.test(first) ? rest : full)
    let model = canonicalModel(withoutBrand)
    if (brand === 'Samsung' && /^[asmfz]\s?\d/i.test(model)) model = `Galaxy ${model}`
    const key = `${normalize(brand)}\0${normalize(model).replace(/\s+/g, '')}\0${item.type}`
    models.set(key, { ...item, brand, model })
  }
  return [...models.values()]
}

export function suggestBrands(catalog: readonly DeviceModel[], value: string) {
  const brands = [...new Map(catalog.map(item => [normalize(item.brand), item.brand])).values()]
  return fuzzyFilter(brands, canonicalBrand(value), brand => brand).slice(0, 7)
}
