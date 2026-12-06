import type { OrderStatus } from '../types'

export const orderStatuses: OrderStatus[] = ['Новый', 'На ремонте', 'На согласовании', 'Ждет запчасть', 'Готов', 'Без ремонта', 'Выдан']
export const statusClass = (status: string) => `status-${status.toLowerCase().replaceAll(' ', '-').replaceAll('ё', 'е')}`
