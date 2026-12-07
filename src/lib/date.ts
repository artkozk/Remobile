import type { RepairOrder } from '../types'

export function orderDay(order: RepairOrder) {
  const value = order.issuedAt || order.readyAt || order.createdAt
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
