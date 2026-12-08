import type { DeviceType, OrderItem, Part, PricingSettings, RepairRule, SupplierPart } from '../types'
import { normalize } from './search'

export const roundRepairQuote = (rubles: number) => Math.ceil(Math.round(rubles * 100) / 50_000) * 500

export type PricePart = Part | SupplierPart | Pick<OrderItem, 'name' | 'cost'> | null

export interface WorkPrice {
  amount: number
  strategy: 'display-cost' | 'connector-type' | 'history'
  explanation: string
}

const partCost = (part?: PricePart) => {
  if (!part) return 0
  if ('purchasePrice' in part) return part.purchasePrice
  if ('price' in part) return part.price
  return part.cost
}

export function calculateWorkPrice(rule: RepairRule | undefined, pricing: PricingSettings, deviceType: DeviceType, part?: PricePart): WorkPrice {
  if (!rule) return { amount: 0, strategy: 'history', explanation: 'Цена задаётся вручную' }
  const tabletExtra = deviceType === 'Планшет' ? pricing.tabletWorkExtra : 0
  const category = normalize(rule.partCategory ?? '')
  const work = normalize(`${rule.issue} ${rule.workName}`)

  if (category === 'дисплеи' || /замена диспл/.test(work)) {
    const cost = partCost(part)
    const base = cost > pricing.displayExpensiveLimit ? pricing.displayExpensiveWork
      : cost > pricing.displayCheapLimit ? pricing.displayMediumWork : pricing.displayBaseWork
    const range = cost > pricing.displayExpensiveLimit ? `деталь дороже ${pricing.displayExpensiveLimit} ₽`
      : cost > pricing.displayCheapLimit ? `деталь ${pricing.displayCheapLimit + 1}–${pricing.displayExpensiveLimit} ₽`
        : part ? `деталь до ${pricing.displayCheapLimit} ₽` : 'базовая работа без выбранной детали'
    return {
      amount: base + tabletExtra,
      strategy: 'display-cost',
      explanation: `${base.toLocaleString('ru-RU')} ₽ — ${range}${tabletExtra ? `, планшет +${tabletExtra.toLocaleString('ru-RU')} ₽` : ''}`,
    }
  }

  if (category === 'разъемы' || category === 'разъёмы' || /замена разъем|замена разъём/.test(work)) {
    const text = normalize(`${part?.name ?? ''} ${rule.issue} ${rule.workName}`)
    const typeC = /type c|usb c|тайп си|тайпси/.test(text)
    const base = typeC ? pricing.connectorTypeCWork : pricing.connectorBaseWork
    return {
      amount: base + tabletExtra,
      strategy: 'connector-type',
      explanation: `${base.toLocaleString('ru-RU')} ₽ — ${typeC ? 'разъём Type‑C' : 'стандартная замена разъёма'}${tabletExtra ? `, планшет +${tabletExtra.toLocaleString('ru-RU')} ₽` : ''}`,
    }
  }

  return { amount: rule.fixedPrice, strategy: 'history', explanation: 'Цена из редактируемого прайса по фактическим заказам' }
}
