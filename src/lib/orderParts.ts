import type { OrderItem } from '../types'

function workIndexBefore(items: OrderItem[], partIndex: number) {
  for (let index = partIndex - 1; index >= 0; index--) {
    if (items[index].kind === 'work') return index
  }
  return -1
}

/** Сохраняет согласованный итог работы: стоимость связанной детали входит в него. */
export function adjustWorkForPart(items: OrderItem[], partIndex: number, partTotalDelta: number): OrderItem[] {
  const workIndex = workIndexBefore(items, partIndex)
  if (workIndex < 0 || !partTotalDelta) return items
  return items.map((item, index) => index === workIndex
    ? { ...item, price: Math.max(0, item.price - partTotalDelta) }
    : item)
}

export function insertPartLine(items: OrderItem[], targetWorkId: string | null, line: OrderItem): OrderItem[] {
  let insertAt = items.length
  if (targetWorkId) {
    const workIndex = items.findIndex(item => item.id === targetWorkId && item.kind === 'work')
    if (workIndex >= 0) {
      insertAt = workIndex + 1
      while (insertAt < items.length && items[insertAt].kind === 'part') insertAt++
    }
  }
  const next = [...items]
  next.splice(insertAt, 0, line)
  return adjustWorkForPart(next, insertAt, line.price * line.qty)
}

export function updatePartQuantity(items: OrderItem[], lineId: string, qty: number): OrderItem[] {
  const partIndex = items.findIndex(item => item.id === lineId && item.kind === 'part')
  if (partIndex < 0) return items
  const previous = items[partIndex]
  const next = items.map(item => item.id === lineId ? { ...item, qty } : item)
  return adjustWorkForPart(next, partIndex, (qty - previous.qty) * previous.price)
}

export function updatePartPrice(items: OrderItem[], lineId: string, price: number): OrderItem[] {
  const partIndex = items.findIndex(item => item.id === lineId && item.kind === 'part')
  if (partIndex < 0) return items
  const previous = items[partIndex]
  const next = items.map(item => item.id === lineId ? { ...item, price } : item)
  return adjustWorkForPart(next, partIndex, (price - previous.price) * previous.qty)
}

export function removePartLine(items: OrderItem[], lineId: string): OrderItem[] {
  const partIndex = items.findIndex(item => item.id === lineId && item.kind === 'part')
  if (partIndex < 0) return items.filter(item => item.id !== lineId)
  const line = items[partIndex]
  const next = items.filter(item => item.id !== lineId)
  return adjustWorkForPart(next, partIndex, -line.price * line.qty)
}
