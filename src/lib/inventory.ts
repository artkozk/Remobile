import type { Part, RepairOrder, StockMovement } from '../types'

const movementId = () => `SM-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase()
const validQuantity = (value: number) => Number.isInteger(value) && value >= 0

export function applyStockMovement(
  part: Part,
  quantity: number,
  type: StockMovement['type'],
  details: { at?: string; orderId?: string; orderNumber?: string; saleId?: string; comment?: string } = {},
): Part {
  if (!Number.isInteger(quantity)) throw new Error('Количество должно быть целым числом')
  if (type !== 'Инвентаризация' && quantity === 0) throw new Error('Количество должно отличаться от нуля')
  const after = part.stock + quantity
  if (!validQuantity(after)) throw new Error(`Недостаточно товара «${part.name}». Доступно: ${part.stock} шт.`)
  const movement: StockMovement = {
    id: movementId(), at: details.at ?? new Date().toISOString(), type,
    quantity, before: part.stock, after, orderId: details.orderId, orderNumber: details.orderNumber, saleId: details.saleId,
    comment: details.comment?.trim() || undefined,
  }
  return { ...part, stock: after, movements: [movement, ...(part.movements ?? [])] }
}

export function createPartWithMovement(part: Part): Part {
  return part.stock > 0
    ? applyStockMovement({ ...part, stock: 0 }, part.stock, 'Поступление', { comment: 'Начальный остаток' })
    : part
}

function reservedByPart(order: RepairOrder | null, partId: string) {
  return order?.items
    .filter(item => item.kind === 'part' && item.source === 'stock' && item.refId === partId)
    .reduce((sum, item) => sum + item.qty, 0) ?? 0
}

/** Согласует все складские строки заказа одной транзакцией: при ошибке ничего не меняется. */
export function reconcileOrderStock(parts: Part[], previous: RepairOrder | null, next: RepairOrder): Part[] {
  const ids = new Set([
    ...(previous?.items ?? []).map(item => item.refId),
    ...next.items.map(item => item.refId),
  ].filter((id): id is string => Boolean(id)))
  const changes = new Map<string, number>()
  for (const id of ids) {
    const before = reservedByPart(previous, id)
    const after = reservedByPart(next, id)
    if (before !== after) changes.set(id, before - after)
  }
  if (!changes.size) return parts

  const at = new Date().toISOString()
  const changedParts = new Map<string, Part>()
  for (const [id, quantity] of changes) {
    const part = parts.find(item => item.id === id)
    if (!part) throw new Error('Связанный товар удалён со склада. Измените запчасть в заказе.')
    if (part.stock + quantity < 0) throw new Error(`Недостаточно товара «${part.name}». Доступно: ${part.stock} шт.`)
    changedParts.set(id, applyStockMovement(part, quantity, quantity < 0 ? 'Установка в заказ' : 'Возврат из заказа', {
      at, orderId: next.id, orderNumber: next.number,
      comment: quantity < 0 ? 'Запчасть установлена в ремонт' : 'Запчасть удалена или количество уменьшено',
    }))
  }
  return parts.map(part => changedParts.get(part.id) ?? part)
}

export function mergeImportedPartPrices(current: Part[], imported: Part[]): Part[] {
  const source = new Map(imported.map(part => [part.id, part]))
  return current.map(part => {
    const importedPart = source.get(part.id)
    if (!importedPart || !part.id.startsWith('ls-')) return part
    return {
      ...part,
      purchasePrice: importedPart.purchasePrice,
      repairPrice: importedPart.repairPrice,
      retailPrice: importedPart.retailPrice,
    }
  })
}
