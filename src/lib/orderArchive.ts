import type { RepairOrder } from '../types'

export interface CurrentOrderData {
  orders: RepairOrder[]
  maxNumber: number
}

export const orderNumber = (order: RepairOrder) => Number(order.number.replace(/\D/g, '')) || 0

export function splitOrders(orders: RepairOrder[]) {
  const current: CurrentOrderData = { orders: [], maxNumber: 3008 }
  const archive: RepairOrder[] = []
  orders.forEach((order, index) => {
    current.maxNumber = Math.max(current.maxNumber, orderNumber(order))
    const closed = ['Выдан', 'Без ремонта', 'Отказ'].includes(order.status)
    if (index < 20 || !closed) current.orders.push(order)
    else archive.push(order)
  })
  return { current, archive }
}

export function joinOrders(current: RepairOrder[], archive: RepairOrder[]) {
  return [...new Map([...archive, ...current].map(order => [order.id, order])).values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || orderNumber(b) - orderNumber(a))
}
