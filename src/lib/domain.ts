import type { DeviceType, Part, PartCategory, RepairRule, SupplierPart } from '../types'
import { modelsMatch, normalize } from './search'

export function ruleSupportsDevice(rule: RepairRule, type: DeviceType, model: string): boolean {
  if (rule.enabled === false) return false
  if (['Геймпад', 'Игровая приставка'].includes(type) && rule.partCategory === 'Дисплеи') return false
  return rule.deviceTypes.includes(type) || (type === 'Игровая приставка' && isPs5Model(model) && rule.deviceTypes.includes('Геймпад'))
}

export function ruleFor(rules: RepairRule[], issue: string, type: DeviceType, model: string): RepairRule | undefined {
  const requested = normalize(issue)
  if (!requested) return undefined
  return rules
    .filter(rule => {
      const names = [rule.issue, rule.workName, ...(rule.aliases ?? [])].map(normalize)
      return names.includes(requested) && ruleSupportsDevice(rule, type, model)
    })
    .map(rule => {
      const matchingPatterns = rule.modelPatterns.filter(pattern => pattern && model && modelsMatch([pattern], model))
      const general = rule.modelPatterns.includes('')
      const specificity = matchingPatterns.length ? Math.max(...matchingPatterns.map(pattern => normalize(pattern).length)) : general ? 0 : -1
      return { rule, specificity }
    })
    .filter(candidate => candidate.specificity >= 0)
    .sort((a, b) => b.specificity - a.specificity || (b.rule.sampleCount ?? 0) - (a.rule.sampleCount ?? 0))[0]?.rule
}

export const isPs5Model = (value: string) => /\bps5\b|\bplaystation 5\b|\bplay station 5\b/.test(normalize(value))

export function inferDeviceType(current: DeviceType, brand: string, model: string): DeviceType {
  if (!['', 'Другое', 'Смартфон'].includes(current)) return current
  const value = normalize(`${brand} ${model}`)
  if (isPs5Model(value) || /\bps4\b|\bplaystation 4\b/.test(value)) {
    return /dualsense|dualshock|controller|геймпад|джойстик/.test(value) ? 'Геймпад' : 'Игровая приставка'
  }
  if (/xbox/.test(value)) return 'Геймпад'
  if (/jbl/.test(value)) return 'Колонка'
  return current
}

export function compatiblePart(part: Part | SupplierPart, type: DeviceType, model: string, category?: PartCategory): boolean {
  const ps5Model = isPs5Model(model)
  const deviceMatches = part.deviceTypes.includes(type) || (ps5Model && type === 'Игровая приставка' && part.deviceTypes.includes('Геймпад'))
  if (!deviceMatches) return false
  if (category && part.category !== category && inferPart(part.name).category !== category) return false
  if (ps5Model && (isPs5Model(part.name) || part.models.some(isPs5Model))) return true
  if (part.models.length) return modelsMatch(part.models, model)
  const name = normalize(part.name)
  const needle = normalize(model)
  if (!needle) return false
  if (name.includes(needle)) return true
  const modelTokens = needle
    .replace(/\b(apple|iphone|xiaomi|redmi|samsung|galaxy|sony|microsoft|dualsense|dualshock|controller)\b/g, ' ')
    .split(' ')
    .filter(token => token.length > 1 || /\d/.test(token))
  const nameTokens = new Set(name.split(' '))
  return modelTokens.length > 0 && modelTokens.every(token => nameTokens.has(token))
}

export function inferPart(name: string): { brand: string; category: PartCategory; deviceTypes: DeviceType[]; models: string[] } {
  const value = normalize(name)
  const brand = value.includes('xiaomi') || value.includes('redmi') || value.includes('poco') || value.includes('сяоми') ? 'Xiaomi'
    : value.includes('iphone') || value.includes('apple') ? 'Apple'
    : value.includes('samsung') || value.includes('galaxy') ? 'Samsung'
    : value.includes('ps5') || value.includes('playstation') || value.includes('dualsense') ? 'Sony'
    : value.includes('xbox') ? 'Microsoft'
    : value.includes('jbl') ? 'JBL' : 'Универсальное'
  const category: PartCategory = /диспл|экран|тачскрин/.test(value) ? 'Дисплеи'
    : /аккумулятор|батаре|акб/.test(value) ? 'Аккумуляторы'
    : /разъем|разъём|usb|зарядки/.test(value) ? 'Разъёмы'
    : /аналог|потенциометр|стик/.test(value) ? '3D-аналоги'
    : /грибок|ремкомплект|пружин/.test(value) ? 'Ремкомплекты и грибки'
    : /кнопк/.test(value) ? 'Кнопки'
    : /шлейф/.test(value) ? 'Шлейфы'
    : /камер/.test(value) ? 'Камеры'
    : /колонк|jbl/.test(value) ? 'Запчасти для колонок' : 'Прочее'
  const deviceTypes: DeviceType[] = category === '3D-аналоги' || category === 'Ремкомплекты и грибки' ? ['Геймпад']
    : category === 'Запчасти для колонок' ? ['Колонка']
    : brand === 'Sony' && /playstation|ps5/.test(value) && !/dualsense/.test(value) ? ['Игровая приставка'] : ['Смартфон']
  const knownModels = ['iPhone 14 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'Redmi Note 13 Pro Plus', 'Redmi Note 14 Pro 5G', 'Redmi Note 13', 'Poco X7', 'DualSense PS5', 'Xbox Series X|S Controller', 'JBL Charge 5']
  const models = knownModels.filter(model => normalize(value).includes(normalize(model)))
  if (category === 'Дисплеи' && /redmi note 13 pro plus|redmi note 14 pro 5g|poco x7/.test(value)) {
    return { brand, category, deviceTypes, models: ['Redmi Note 13 Pro Plus', 'Redmi Note 14 Pro 5G', 'Poco X7'] }
  }
  return { brand, category, deviceTypes, models }
}

export function orderTotals(order: { items: { kind: string; price: number; cost: number; qty: number; salaryPercent: number }[]; prepayment: number; refundedAfterIssue?: number; totalOverride?: number | null; costOverride?: number | null }) {
  const total = !order.items.length && order.totalOverride != null ? order.totalOverride : order.items.reduce((sum, line) => sum + line.price * line.qty, 0)
  const cost = !order.items.length && order.costOverride != null ? order.costOverride : order.items.reduce((sum, line) => sum + line.cost * line.qty, 0)
  const payroll = order.items.reduce((sum, line) => sum + (line.kind === 'work' ? line.price * line.salaryPercent / 100 : 0) * line.qty, 0)
  return { total, cost, gross: total - cost, payroll, balance: total - order.prepayment - (order.refundedAfterIssue ?? 0) }
}
