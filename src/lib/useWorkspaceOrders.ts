import { startTransition, useEffect, useRef, useState } from 'react'
import type { OrderStatus, RepairOrder } from '../types'
import { readDatabaseValue, writeDatabaseValues } from './database'
import { inferDeviceType } from './domain'
import { joinOrders, orderNumber, splitOrders, type CurrentOrderData } from './orderArchive'
import type { WorkspaceWrite } from './useOperations'

const currentKey = 'orders-current-v2'
const archiveKey = 'orders-archive-v2'

export async function fetchWorkspaceSeed<T>(section: 'current' | 'archive' | 'operations'): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/livesklad-${section}.json`)
  if (!response.ok) throw new Error('Не удалось загрузить выгрузку LiveSklad')
  return response.json() as Promise<T>
}

const legacyStatuses: Record<string, OrderStatus> = {
  'Диагностика': 'Новый', 'В работе': 'На ремонте', 'Согласование': 'На согласовании',
  'Ожидает запчасть': 'Ждет запчасть', 'Отказ': 'Без ремонта',
}

function normalizeOrders(value: RepairOrder[]) {
  const ids = new Set<string>()
  return value.map((order, index) => {
    const baseId = order.id || `order-${index}`
    const id = ids.has(baseId) ? `${baseId}-${index}` : baseId
    ids.add(id)
    return {
      ...order, id,
      device: { ...order.device, type: inferDeviceType(order.device.type, order.device.brand, order.device.model) },
      number: order.number.replace(/^R(?=\d)/, 'A'),
      dueDate: order.dueDate || '',
      items: order.items || [],
      master: ['Артемий Кожакин', 'Кожакин Артемий'].includes(order.master) ? 'Кожакин Артемий' : ['Данил Баннов', 'Баннов Данил'].includes(order.master) ? 'Данил Баннов' : order.master,
      history: (order.history || []).filter(entry => entry.text !== 'Импортировано из LiveSklad'),
      status: legacyStatuses[order.status] ?? order.status,
    }
  })
}

interface OrderWorkspace extends CurrentOrderData {
  currentReady: boolean
  archiveReady: boolean
}

export function useWorkspaceOrders() {
  const [workspace, setWorkspace] = useState<OrderWorkspace>({
    orders: [], maxNumber: 3008, currentReady: false, archiveReady: false,
  })
  const latest = useRef(workspace)
  const archiveIds = useRef(new Set<string>())
  const pending = useRef(Promise.resolve())
  const [loadError, setLoadError] = useState('')
  const [archiveError, setArchiveError] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    let active = true
    let frame = 0
    let timer = 0

    async function loadArchive(migrated?: RepairOrder[]) {
      try {
        const saved = migrated ?? await readDatabaseValue<RepairOrder[]>(archiveKey)
        const archive = saved ?? normalizeOrders(await fetchWorkspaceSeed<RepairOrder[]>('archive'))
        if (!active) return
        const currentIds = new Set(latest.current.orders.map(order => order.id))
        archiveIds.current = new Set(archive.filter(order => !currentIds.has(order.id)).map(order => order.id))
        const next = { ...latest.current, orders: joinOrders(latest.current.orders, archive), archiveReady: true }
        latest.current = next
        startTransition(() => setWorkspace(next))
      } catch {
        if (active) setArchiveError('Архив не загрузился. Обновите страницу, чтобы повторить.')
      }
    }

    async function loadCurrent() {
      try {
        let current = await readDatabaseValue<CurrentOrderData>(currentKey)
        let migratedArchive: RepairOrder[] | undefined
        if (!current) {
          const legacy = await readDatabaseValue<RepairOrder[]>('orders')
          if (legacy) {
            const migrated = splitOrders(normalizeOrders(legacy))
            current = migrated.current
            migratedArchive = migrated.archive
            await writeDatabaseValues([[currentKey, current], [archiveKey, migratedArchive]])
          }
        }
        if (!current) {
          const seed = await fetchWorkspaceSeed<CurrentOrderData>('current')
          current = { ...seed, orders: normalizeOrders(seed.orders) }
        }
        if (!active) return
        const next = { ...current, currentReady: true, archiveReady: false }
        latest.current = next
        setWorkspace(next)
        frame = requestAnimationFrame(() => {
          timer = window.setTimeout(() => { void loadArchive(migratedArchive) }, 120)
        })
      } catch {
        if (active) setLoadError('Актуальные заказы не загрузились. Проверьте выгрузку и обновите страницу.')
      }
    }
    void loadCurrent()
    return () => { active = false; cancelAnimationFrame(frame); clearTimeout(timer) }
  }, [])

  function updateOrders(update: (orders: RepairOrder[]) => RepairOrder[]) {
    const previous = latest.current
    const orders = update(previous.orders)
    const maxNumber = orders.reduce((max, order) => Math.max(max, orderNumber(order)), previous.maxNumber)
    const next = { ...previous, orders, maxNumber }
    latest.current = next
    setWorkspace(next)
    const split = previous.archiveReady ? splitOrders(orders) : undefined
    const values: [string, unknown][] = [[currentKey, { orders: split?.current.orders ?? orders, maxNumber }]]
    if (split) values.push([archiveKey, split.archive])
    pending.current = pending.current.then(() => writeDatabaseValues(values)).then(
      () => setSaveError(''),
      () => setSaveError('Не удалось сохранить заказ в браузере.'),
    )
  }

  function commitOrder(previous: RepairOrder | undefined, order: RepairOrder, commit: (write: WorkspaceWrite) => Promise<string>) {
    const saved = pending.current.then(async () => {
      const snapshot = latest.current
      const actual = snapshot.orders.find(item => item.id === order.id)
      if (previous !== actual) return 'Заказ изменился. Проверьте данные и повторите операцию.'
      const maxNumber = Math.max(snapshot.maxNumber, orderNumber(order))
      const error = await commit({
        keys: [currentKey, archiveKey],
        write(values) {
          const current = values[currentKey] as CurrentOrderData | undefined
          const archive = values[archiveKey] as RepairOrder[] | undefined
          const currentOrders = current?.orders ?? snapshot.orders.filter(item => !archiveIds.current.has(item.id))
          const archiveOrders = archive ?? snapshot.orders.filter(item => archiveIds.current.has(item.id))
          const inArchive = archiveOrders.some(item => item.id === order.id)
          const stored = currentOrders.find(item => item.id === order.id) ?? archiveOrders.find(item => item.id === order.id)
          if (stored && JSON.stringify(stored) !== JSON.stringify(previous)) throw new Error('Заказ изменился в другой вкладке. Обновите страницу и повторите операцию.')
          if (!previous && orderNumber(order) <= (current?.maxNumber ?? snapshot.maxNumber)) throw new Error('Номер заказа уже занят. Обновите страницу и повторите приём.')
          const replace = (items: RepairOrder[]) => items.map(item => item.id === order.id ? order : item)
          if (inArchive && stored && !currentOrders.some(item => item.id === order.id)) return [[archiveKey, replace(archiveOrders)]]
          const orders = stored ? replace(currentOrders) : [order, ...currentOrders]
          return [[currentKey, { orders, maxNumber: Math.max(current?.maxNumber ?? 0, maxNumber) }]]
        },
      })
      if (error) return error
      const state = latest.current
      const next = { ...state, orders: previous ? state.orders.map(item => item.id === order.id ? order : item) : [order, ...state.orders], maxNumber }
      latest.current = next
      setWorkspace(next)
      return ''
    })
    pending.current = saved.then(() => undefined, () => undefined)
    return saved
  }

  return { ...workspace, updateOrders, commitOrder, loadError, archiveError, saveError }
}
