import type { CashState, Part, PaymentMethod, Sale } from '../types'
import { appendTransaction } from './finance'
import { applyStockMovement } from './inventory'

export interface Ledger {
  parts: Part[]
  cash: CashState
  sales: Sale[]
}

export interface SaleInput {
  id: string
  customer: string
  accountId: string
  method: PaymentMethod
  lines: { partId: string; quantity: number; price: number }[]
}

export function sellParts(ledger: Ledger, input: SaleInput, at: string): Ledger {
  if (ledger.sales.some(sale => sale.id === input.id)) return ledger
  if (!ledger.cash.accounts.some(account => account.id === input.accountId && !account.archived)) {
    throw new Error('Выберите действующую кассу')
  }
  if (!input.lines.length) throw new Error('Добавьте товар со склада')
  const number = `П-${String(ledger.sales.length + 1).padStart(6, '0')}`
  const updated = new Map<string, Part>()
  const lines = input.lines.map(line => {
    const part = updated.get(line.partId) ?? ledger.parts.find(item => item.id === line.partId)
    if (!part) throw new Error('Товар не найден на складе')
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) throw new Error('Количество должно быть целым и больше нуля')
    const priceInKopecks = Math.round(line.price * 100)
    if (!Number.isSafeInteger(priceInKopecks) || priceInKopecks < 1) throw new Error('Укажите цену продажи больше нуля')
    updated.set(part.id, applyStockMovement(part, -line.quantity, 'Продажа', { at, saleId: input.id, comment: number }))
    return { ...line, price: priceInKopecks / 100, name: part.name, code: part.code, cost: part.purchasePrice }
  })
  const totalInKopecks = lines.reduce((sum, line) => sum + Math.round(line.price * 100) * line.quantity, 0)
  if (!Number.isSafeInteger(totalInKopecks)) throw new Error('Проверьте итоговую сумму продажи')
  const sale: Sale = { ...input, number, at, customer: input.customer.trim(), lines, total: totalInKopecks / 100 }
  return {
    parts: ledger.parts.map(part => updated.get(part.id) ?? part),
    cash: appendTransaction(ledger.cash, {
      id: `sale-${sale.id}`, document: sale.number, at, accountId: sale.accountId,
      amount: sale.total, method: sale.method, category: 'Розничная продажа', saleId: sale.id, recipient: sale.customer,
    }),
    sales: [sale, ...ledger.sales],
  }
}

export function returnSale(ledger: Ledger, id: string, at: string): Ledger {
  const sale = ledger.sales.find(item => item.id === id)
  if (!sale) throw new Error('Продажа не найдена')
  if (sale.returnedAt) return ledger
  if (!ledger.cash.accounts.some(account => account.id === sale.accountId && !account.archived)) {
    throw new Error('Восстановите кассу продажи перед возвратом')
  }
  const quantities = new Map<string, number>()
  for (const line of sale.lines) quantities.set(line.partId, (quantities.get(line.partId) ?? 0) + line.quantity)
  const parts = ledger.parts.map(part => {
    const quantity = quantities.get(part.id)
    if (!quantity) return part
    quantities.delete(part.id)
    return applyStockMovement(part, quantity, 'Возврат продажи', { at, saleId: id, comment: sale.number })
  })
  if (quantities.size) throw new Error('Верните отсутствующие карточки товаров на склад перед возвратом')
  return {
    parts,
    cash: appendTransaction(ledger.cash, {
      id: `return-${sale.id}`, document: sale.number, at, accountId: sale.accountId,
      amount: -sale.total, method: sale.method, category: 'Возврат продажи', saleId: sale.id, recipient: sale.customer,
    }),
    sales: ledger.sales.map(item => item.id === id ? { ...item, returnedAt: at } : item),
  }
}
