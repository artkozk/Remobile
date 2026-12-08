import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowRight, BadgeRussianRuble, Bell, Box, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Columns3, LayoutDashboard, Menu, Package, PackagePlus, Plus, ReceiptText, RefreshCw, Search, Settings, ShoppingCart, SlidersHorizontal, Store, Upload, Users, WalletCards, Wrench, X } from 'lucide-react'
import { initialSettings } from './data'
import { inferPart, orderTotals, ruleFor } from './lib/domain'
import { useWorkspaceOrders } from './lib/useWorkspaceOrders'
import { useOperations } from './lib/useOperations'
import { returnSale, sellParts, type SaleInput } from './lib/sales'
import { fuzzyFilter, money, normalize, shortDate } from './lib/search'
import type { AppSettings, CashState, OrderStatus, Page, Part, PaymentMethod, RepairOrder, RepairRule } from './types'
import { StatusControl } from './components/StatusControl'
import type { DocumentType } from './components/PrintDocument'
import type { SalaryPayment } from './components/Payroll'
import { orderDay } from './lib/date'
import { appendTransaction, transactionId } from './lib/finance'
import { createPartWithMovement, reconcileOrderStock } from './lib/inventory'
import { applyOrderAction, isClosedOrder, postOrderTenders, type OrderAction } from './lib/orderClosure'
import type { ClosureMode } from './components/OrderClosureDialog'
import { PeriodReport } from './components/PeriodReport'
import { mergeSupplierParts, pricedSupplierPart, requestSupplierParts, useSupplierCatalog } from './lib/useSuppliers'
import { parseSupplierPriceFile } from './lib/supplierImport'
import type { SupplierImportOptions } from './components/SupplierImportDialog'
import './App.css'

const PriceSettings = lazy(() => import('./components/PriceSettings').then(module => ({ default: module.PriceSettings })))
const NewOrder = lazy(() => import('./components/NewOrder').then(module => ({ default: module.NewOrder })))
const OrderDetails = lazy(() => import('./components/OrderDetails').then(module => ({ default: module.OrderDetails })))
const WarehouseForm = lazy(() => import('./components/WarehouseForm').then(module => ({ default: module.WarehouseForm })))
const WarehouseDetails = lazy(() => import('./components/WarehouseDetails').then(module => ({ default: module.WarehouseDetails })))
const Finance = lazy(() => import('./components/Finance').then(module => ({ default: module.Finance })))
const Payroll = lazy(() => import('./components/Payroll').then(module => ({ default: module.Payroll })))
const Sales = lazy(() => import('./components/Sales').then(module => ({ default: module.Sales })))
const SupplierImportDialog = lazy(() => import('./components/SupplierImportDialog').then(module => ({ default: module.SupplierImportDialog })))
const PrintDocument = lazy(() => import('./components/PrintDocument').then(module => ({ default: module.PrintDocument })))

function useStored<T>(key: string, initial: T, normalize?: (value: T) => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      const stored = saved ? JSON.parse(saved) as T : initial
      return normalize ? normalize(stored) : stored
    } catch { return initial }
  })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)) }, [key, value])
  return [value, setValue] as const
}

const orderDate = (value: string) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).replace(', ', ' - ')
}

const nav: { page: Page; label: string; icon: typeof Box }[] = [
  { page: 'dashboard', label: 'Главная', icon: LayoutDashboard }, { page: 'orders', label: 'Заказы', icon: ClipboardList },
  { page: 'sales', label: 'Продажи', icon: ReceiptText }, { page: 'warehouse', label: 'Склад', icon: Box }, { page: 'customers', label: 'Клиенты', icon: Users },
  { page: 'suppliers', label: 'Поставщики', icon: ShoppingCart }, { page: 'payroll', label: 'Зарплата', icon: BadgeRussianRuble },
  { page: 'finance', label: 'Финансы', icon: WalletCards }, { page: 'settings', label: 'Настройки', icon: Settings },
]
const titles: Record<Page, [string, string]> = {
  dashboard: ['Главная', 'Всё важное по сервисному центру'], orders: ['Заказы', 'Приём, ремонт и выдача устройств'],
  sales: ['Продажи', 'Розница со склада, оплата и возвраты'], warehouse: ['Склад', 'Остатки, совместимость и автоматические группы'], customers: ['Клиенты', 'Контакты и история обращений'],
  suppliers: ['Поставщики', 'Smart48 и Liberty Project в одном поиске'], payroll: ['Зарплата', 'Начисления мастерам за выполненные работы'],
  finance: ['Финансы', 'Касса, оплаты и валовая прибыль'], settings: ['Настройки', 'Компания, цены и правила автоматизации'],
}

function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = '\ufeff' + rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(';')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url)
}

export default function App() {
  const { orders, updateOrders: setOrders, commitOrder, maxNumber, currentReady, archiveReady, loadError, archiveError, saveError } = useWorkspaceOrders()
  const { parts, cash: cashState, sales, ready: operationsReady, error: operationsError, change: changeOperations, setParts, setCashState } = useOperations(currentReady)
  const [settings, setSettings] = useStored<AppSettings>('remobile-settings-v1', initialSettings, value => ({ ...initialSettings, ...value, pricing: { ...initialSettings.pricing, ...value?.pricing } }))
  const [savedPriceRules, setPriceRules] = useStored<RepairRule[] | null>('remobile-repair-rules-v1', null)
  const [baseRules, setBaseRules] = useState<RepairRule[] | null>(null)
  const [pricingError, setPricingError] = useState('')
  const priceRules = savedPriceRules ?? baseRules ?? []
  const { parts: catalogParts, save: saveCatalog, ready: catalogReady, error: catalogError } = useSupplierCatalog(currentReady)
  const [page, setPage] = useState<Page>('orders')
  const [newOrder, setNewOrder] = useState(false)
  const [orderPreset, setOrderPreset] = useState<{ brand: string; model: string; issue: string; partId: string } | null>(null)
  const [warehouseForm, setWarehouseForm] = useState(false)
  const [warehouseEdit, setWarehouseEdit] = useState<Part | null>(null)
  const [selectedWarehousePartId, setSelectedWarehousePartId] = useState<string | null>(null)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [print, setPrint] = useState<{ types: DocumentType[]; order: RepairOrder } | null>(null)
  const [closure, setClosure] = useState<{ orderId: string; mode: ClosureMode } | null>(null)
  const [query, setQuery] = useState('')
  const [globalQuery, setGlobalQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const deferredGlobalQuery = useDeferredValue(globalQuery)
  const [statusFilter, setStatusFilter] = useState('Актуальные')
  const [category, setCategory] = useState('Все группы')
  const [lowStock, setLowStock] = useState(false)
  const [supplier, setSupplier] = useState('Все')
  const [supplierPage, setSupplierPage] = useState(1)
  const [availableOnly, setAvailableOnly] = useState(false)
  const [showSupplierImport, setShowSupplierImport] = useState(false)
  const [supplierLoading, setSupplierLoading] = useState(false)
  const [supplierError, setSupplierError] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [toast, setToast] = useState('')
  const [orderPage, setOrderPage] = useState(1)
  const [warehousePage, setWarehousePage] = useState(1)
  const [customerPage, setCustomerPage] = useState(1)
  const [showOrderFilters, setShowOrderFilters] = useState(false)
  const [showTableSettings, setShowTableSettings] = useState(false)
  const [deviceFilter, setDeviceFilter] = useState('Все типы')
  const [compactRows, setCompactRows] = useState(false)
  const selectedWarehousePart = parts.find(part => part.id === selectedWarehousePartId)

  useEffect(() => {
    if (!currentReady) return
    let active = true
    void import('./generated/repairPrices').then(({ inferredRepairRules }) => {
      if (active) setBaseRules(inferredRepairRules)
    }, () => {
      if (active) setPricingError('Прайс работ не загрузился. Обновите страницу.')
    })
    return () => { active = false }
  }, [currentReady])
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(''), 3000); return () => clearTimeout(id) } }, [toast])
  useEffect(() => { setOrderPage(1); setWarehousePage(1); setCustomerPage(1) }, [query, statusFilter, category, lowStock, deviceFilter])

  const pricedOrders = useMemo(() => {
    if (!baseRules) return orders
    const byName = new Map<string, RepairRule[]>()
    for (const rule of baseRules) {
      for (const name of new Set([rule.issue, rule.workName, ...(rule.aliases ?? [])].map(normalize))) {
        const rules = byName.get(name)
        if (rules) rules.push(rule)
        else byName.set(name, [rule])
      }
    }
    const rates = new Map<string, number>()
    return orders.map(order => ({
      ...order,
      items: order.items.map(item => {
        if (item.kind !== 'work' || item.salaryPercent) return item
        const key = JSON.stringify([item.name, order.device.type, order.device.model])
        let salaryPercent = rates.get(key)
        if (salaryPercent === undefined) {
          const candidates = byName.get(normalize(item.name)) ?? []
          salaryPercent = ruleFor(candidates, item.name, order.device.type, order.device.model)?.salaryPercent ?? 20
          rates.set(key, salaryPercent)
        }
        return { ...item, salaryPercent }
      }),
    }))
  }, [orders, baseRules])
  const activeOrders = useMemo(() => orders.filter(o => !['Выдан', 'Без ремонта'].includes(o.status)), [orders])
  const readyOrders = useMemo(() => orders.filter(o => o.status === 'Готов'), [orders])
  const lowParts = useMemo(() => parts.filter(p => p.stock <= p.minStock), [parts])
  const nextNumber = `A${String(maxNumber + 1).padStart(6, '0')}`
  const selectedOrder = pricedOrders.find(order => order.id === selectedOrderId)
  const canCreateOrder = operationsReady && Boolean(baseRules)
  const hasReports = archiveReady && Boolean(baseRules)
  const openNewOrder = () => { if (canCreateOrder) setNewOrder(true) }

  const navigate = (target: Page) => { setPage(target); setMobileNav(false); setSelectedOrderId(null); setClosure(null); setQuery(''); setGlobalQuery('') }
  const openClosure = (order: RepairOrder, mode: ClosureMode) => {
    setSelectedOrderId(order.id)
    setClosure({ orderId: order.id, mode })
  }
  const executeOrderAction = async (order: RepairOrder, action: OrderAction, documents: DocumentType[] = []) => {
    const previous = orders.find(item => item.id === order.id)
    if (!previous) return 'Заказ не найден'
    const at = new Date().toISOString()
    try {
      const result = applyOrderAction(order, action, at)
      const error = await commitOrder(previous, result.order, write => changeOperations(ledger => {
        const cash = postOrderTenders(ledger.cash, result.order, result.events, at, result.comment, action.kind !== 'pay')
        const parts = action.kind === 'return' ? reconcileOrderStock(ledger.parts, previous, result.order) : ledger.parts
        return { ...ledger, parts, cash }
      }, write))
      if (error) return error
      setToast(result.note.split(' · ')[0])
      setClosure(null)
      if (documents.length) setPrint({ types: documents, order: result.order })
      return ''
    } catch (error) {
      return error instanceof Error ? error.message : 'Операцию не удалось провести'
    }
  }
  const recordOrderPayment = (order: RepairOrder, amount: number, accountId: string, method: PaymentMethod) =>
    executeOrderAction(order, { kind: 'pay', payment: { amount, accountId, method } })
  const saveStockPart = async (part: Part) => {
    const error = await changeOperations(ledger => {
      if (ledger.parts.some(item => item.code.toLowerCase() === part.code.toLowerCase())) throw new Error('Товар с таким кодом уже есть на складе')
      return { ...ledger, parts: [createPartWithMovement(part), ...ledger.parts] }
    })
    if (!error) setToast(`Товар «${part.name}» добавлен на склад`)
    return error
  }
  const createOrder = async (order: RepairOrder, printReceipt = false, payment?: { accountId: string; method: PaymentMethod }): Promise<string> => {
    const error = await commitOrder(undefined, order, write => changeOperations(ledger => {
      const nextParts = reconcileOrderStock(ledger.parts, null, order)
      const cash = payment && order.prepayment > 0 ? postOrderTenders(ledger.cash, order, [{ ...payment, amount: order.prepayment }], order.createdAt, 'Предоплата при приёме') : ledger.cash
      return nextParts === ledger.parts && cash === ledger.cash ? ledger : { ...ledger, parts: nextParts, cash }
    }, write))
    if (error) return error
    navigate('orders')
    setStatusFilter('Актуальные')
    setOrderPage(1)
    setNewOrder(false); setOrderPreset(null); setSelectedOrderId(order.id); setToast(`Заказ ${order.number} создан, остатки обновлены`)
    if (printReceipt) setPrint({ types: ['Квитанция о приёме'], order })
    return ''
  }
  const updateOrder = async (next: RepairOrder): Promise<string> => {
    const previous = orders.find(o => o.id === next.id)
    if (!previous) return 'Заказ не найден'
    const priorItems = pricedOrders.find(o => o.id === next.id)?.items ?? previous.items
    const itemsChanged = JSON.stringify(priorItems) !== JSON.stringify(next.items)
    if (isClosedOrder(previous) && itemsChanged) return 'Позиции закрытого заказа доступны для просмотра'
    const savedOrder = itemsChanged ? { ...next, totalOverride: null, costOverride: null } : next
    const error = await commitOrder(previous, savedOrder, write => changeOperations(ledger => {
      const nextParts = reconcileOrderStock(ledger.parts, previous, savedOrder)
      return nextParts === ledger.parts ? ledger : { ...ledger, parts: nextParts }
    }, write))
    if (error) { setToast(error); return error }
    setToast('Заказ сохранён')
    return ''
  }
  const paySalary = (payment: SalaryPayment): string => {
    const dayOrders = pricedOrders.filter(order => order.master === payment.employee.name && order.status !== 'Без ремонта' && orderDay(order) === payment.day)
    const accrued = dayOrders.reduce((sum, order) => sum + orderTotals(order).payroll, 0)
    const paid = cashState.transactions.filter(transaction => transaction.category === 'Выплата заработной платы' && transaction.employeeId === payment.employee.id && transaction.payrollKey === payment.day).reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0)
    const due = Math.max(0, accrued - paid)
    if (payment.amount <= 0 || payment.amount > due + 0.001) return 'Выплата уже проведена или превышает остаток начислений'
    if (!cashState.accounts.some(account => account.id === payment.accountId && !account.archived)) return 'Выберите действующую кассу'
    setCashState(current => appendTransaction(current, { id: transactionId(), document: '', at: new Date().toISOString(), accountId: payment.accountId, amount: -payment.amount, method: payment.method, category: 'Выплата заработной платы', employeeId: payment.employee.id, employeeName: payment.employee.name, recipient: payment.employee.name, payrollKey: payment.day, comment: `Период ${shortDate(`${payment.day}T12:00:00`)}` }))
    setToast(`Зарплата: ${payment.employee.name} · ${money(payment.amount)}`)
    return ''
  }

  const globalResults = useMemo(() => {
    if (!deferredGlobalQuery.trim()) return []
    const orderResults = fuzzyFilter(orders, deferredGlobalQuery, o => `${o.number} ${o.customer.name} ${o.customer.phone} ${o.device.brand} ${o.device.model} ${o.problem}`).slice(0, 4).map(o => ({ kind: 'order' as const, order: o, title: `${o.device.brand} ${o.device.model}`, subtitle: `${o.number} · ${o.customer.name}` }))
    const partResults = fuzzyFilter(parts, deferredGlobalQuery, p => `${p.code} ${p.name} ${p.brand} ${p.models.join(' ')} ${p.category}`).slice(0, 3).map(p => ({ kind: 'part' as const, part: p, title: p.name, subtitle: `${p.category} · ${p.stock} шт.` }))
    return [...orderResults, ...partResults]
  }, [deferredGlobalQuery, orders, parts])

  const changeOrderStatus = (order: RepairOrder, status: OrderStatus) => {
    if (!operationsReady) { setToast('Склад и касса ещё загружаются'); return '' }
    const current = pricedOrders.find(item => item.id === order.id) ?? order
    if (status === 'Выдан' || status === 'Без ремонта') {
      if (isClosedOrder(current)) { setToast('Заказ уже закрыт'); return '' }
      openClosure(current, status === 'Выдан' ? 'issue' : 'return')
      return ''
    }
    const at = new Date().toISOString()
    return updateOrder({
      ...current,
      status,
      readyAt: status === 'Готов' ? at : undefined,
      issuedAt: isClosedOrder(current) ? undefined : current.issuedAt,
      returnedAt: isClosedOrder(current) ? undefined : current.returnedAt,
      history: [...current.history, { id: crypto.randomUUID(), at, text: `Статус изменён на «${status}»` }],
    })
  }

  const orderTable = (rows: RepairOrder[]) => <div className="table-wrap orders-table-wrap"><table className={`data-table orders-table ${compactRows ? 'compact-rows' : ''}`}><thead><tr><th>Заказ</th><th>Быстрые фильтры</th><th>Статус</th><th>Крайний срок</th><th>Тип заказа</th><th>Тип устройства</th><th>Устройство</th><th>Неисправность</th><th>Контрагент</th><th>Сумма</th></tr></thead><tbody>{rows.map(order => <tr key={order.id} onClick={() => setSelectedOrderId(order.id)} tabIndex={0} onKeyDown={e => e.currentTarget === e.target && e.key === 'Enter' && setSelectedOrderId(order.id)}>
    <td><strong>{order.number}</strong><small>{orderDate(order.createdAt)}</small></td>
    <td className="quick-filter-cell" aria-label="Быстрые фильтры" />
    <td><StatusControl value={order.status} onChange={status => changeOrderStatus(order, status)} onSettings={() => navigate('settings')} /></td>
    <td>{orderDate(order.dueDate)}</td><td>{order.orderType || 'Платный'}</td><td>{order.device.type === 'Другое' ? '' : order.device.type}</td>
    <td><strong>{order.device.brand} {order.device.model}</strong></td><td title={order.problem}>{order.problem}</td>
    <td><strong>{order.customer.name}</strong><small>{order.customer.phone}</small></td><td><strong>{orderTotals(order).total ? money(orderTotals(order).total) : ''}</strong></td>
  </tr>)}</tbody></table>{!rows.length && <div className="empty-state"><Search size={24} /><strong>Ничего не найдено</strong><span>Измените запрос или фильтр.</span></div>}</div>

  const renderDashboard = () => <>
    <PeriodReport orders={pricedOrders} transactions={cashState.transactions} ready={hasReports && operationsReady} />
    <div className="dashboard-grid"><section className="panel"><header className="panel-header"><div><h2>Устройства в работе</h2><p>Быстрый доступ к текущим заказам</p></div><button className="text-button" onClick={() => navigate('orders')}>Все заказы <ArrowRight size={16} /></button></header>{orderTable(activeOrders.slice(0, 5))}</section><aside className="dashboard-side"><section className="panel"><header className="panel-header"><div><h2>Требуют внимания</h2><p>Склад и выдача</p></div></header><div className="attention-list">{readyOrders.map(o => <button key={o.id} onClick={() => setSelectedOrderId(o.id)}><span className="attention-icon green"><CheckCircle2 size={18} /></span><span><strong>{o.device.model}</strong><small>{o.number} · готов к выдаче</small></span><ChevronRight size={16} /></button>)}{lowParts.map(p => <button key={p.id} onClick={() => { setPage('warehouse'); setSelectedWarehousePartId(p.id) }}><span className="attention-icon amber"><Package size={18} /></span><span><strong>{p.name}</strong><small>Осталось {p.stock} шт. · минимум {p.minStock}</small></span><ChevronRight size={16} /></button>)}{!readyOrders.length && !lowParts.length && <div className="empty-state">Всё под контролем.</div>}</div></section><section className="panel quick-panel"><span className="quick-icon"><Plus size={23} /></span><h3>Новое устройство</h3><p>Модель и поломка сразу подставят цену и подходящие запчасти.</p><button className="primary-button full" disabled={!canCreateOrder} onClick={openNewOrder}>Принять в ремонт</button></section></aside></div>
  </>

  const renderOrders = () => {
    const filters = ['Актуальные', 'Все заказы', 'Готовые', 'Выданные', 'В работе', 'Без ремонта']
    const inWork = (order: RepairOrder) => ['Новый', 'На ремонте', 'На согласовании', 'Ждет запчасть'].includes(order.status)
    const matchesTab = (order: RepairOrder) => statusFilter === 'Все заказы'
      || (statusFilter === 'Актуальные' && !['Выдан', 'Без ремонта'].includes(order.status))
      || (statusFilter === 'Готовые' && order.status === 'Готов')
      || (statusFilter === 'Выданные' && order.status === 'Выдан')
      || (statusFilter === 'В работе' && inWork(order))
      || (statusFilter === 'Без ремонта' && order.status === 'Без ремонта')
    const filtered = fuzzyFilter(orders.filter(o => matchesTab(o) && (deviceFilter === 'Все типы' || o.device.type === deviceFilter)), deferredQuery, o => `${o.number} ${o.customer.name} ${o.customer.phone} ${o.device.brand} ${o.device.model} ${o.problem} ${o.master}`)
    const pageRows = filtered.slice((orderPage - 1) * 20, orderPage * 20)
    const tabCount = (filter: string) => filter === 'Актуальные' ? activeOrders.length : filter === 'Готовые' ? readyOrders.length : filter === 'В работе' ? orders.filter(inWork).length : null
    return <>
      <header className="page-heading orders-heading"><h1>Заказы</h1><div className="page-actions"><button className="secondary-button export-button" disabled={!archiveReady} onClick={() => downloadCsv('remobile-orders.csv', [['Номер', 'Статус', 'Устройство', 'Клиент', 'Сумма'], ...filtered.map(o => [o.number, o.status, `${o.device.brand} ${o.device.model}`, o.customer.name, orderTotals(o).total])])}><ArrowDownToLine size={16} />Экспорт</button><button className="primary-button" disabled={!canCreateOrder} onClick={openNewOrder}><Plus size={17} />Создать</button></div></header>
      {!currentReady && <p className="workspace-status" role="status">{loadError || 'Загружаются актуальные заказы…'}</p>}
      {currentReady && !archiveReady && <p className="workspace-status" role="status">{archiveError || 'Архив подгружается в фоне. Доступны актуальные и последние заказы.'}</p>}
      <div className="order-search input-with-icon"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Поиск…" aria-label="Поиск по заказам" /></div>
      <div className="orders-controls"><div className="filter-chips">{filters.map(filter => <button className={statusFilter === filter ? 'active' : ''} key={filter} onClick={() => setStatusFilter(filter)}>{filter}{tabCount(filter) !== null && <span>{tabCount(filter)}</span>}</button>)}</div><div className="table-actions"><button className="text-button" onClick={() => { setShowOrderFilters(!showOrderFilters); setShowTableSettings(false) }}><SlidersHorizontal size={16} />Фильтры</button><button className="icon-button" onClick={() => { setShowTableSettings(!showTableSettings); setShowOrderFilters(false) }} aria-label="Настройка таблицы" title="Настройка таблицы"><Columns3 size={18} /></button></div></div>
      {showOrderFilters && <div className="inline-settings"><label>Тип устройства<select value={deviceFilter} onChange={e => setDeviceFilter(e.target.value)}><option>Все типы</option>{[...new Set(orders.map(o => o.device.type))].filter(Boolean).sort().map(type => <option key={type}>{type}</option>)}</select></label><button className="text-button" onClick={() => { setDeviceFilter('Все типы'); setQuery('') }}>Сбросить</button></div>}
      {showTableSettings && <div className="inline-settings"><label className="checkbox-label"><input type="checkbox" checked={compactRows} onChange={e => setCompactRows(e.target.checked)} />Компактные строки</label></div>}
      <section className="panel table-panel">{orderTable(pageRows)}<footer className="table-footer order-summary-footer"><span>Всего заказов: <b>{orders.length}</b> Новые <b>{orders.filter(o => o.status === 'Новый').length}</b> В работе <b>{orders.filter(o => o.status !== 'Новый' && inWork(o)).length}</b> Отложенные <b>0</b> Готовые <b>{orders.filter(o => o.status === 'Готов').length}</b></span><Pagination page={orderPage} total={filtered.length} pageSize={20} onChange={setOrderPage} /></footer></section>
    </>
  }

  const renderWarehouse = () => {
    const categories = ['Все группы', ...new Set(parts.map(p => p.category))]
    const filtered = fuzzyFilter(parts.filter(p => (category === 'Все группы' || p.category === category) && (!lowStock || p.stock <= p.minStock)), query, p => `${p.code} ${p.name} ${p.brand} ${p.category} ${p.group || ''} ${p.models.join(' ')} ${p.supplier}`)
    const pageRows = filtered.slice((warehousePage - 1) * 50, warehousePage * 50)
    return <><div className="toolbar"><div className="input-with-icon toolbar-search"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Название, код, модель или группа…" /></div><button className={`secondary-button ${lowStock ? 'selected-filter' : ''}`} onClick={() => setLowStock(!lowStock)}><SlidersHorizontal size={17} />Заканчиваются <span className="button-count">{lowParts.length}</span></button><button className="primary-button" onClick={() => setWarehouseForm(true)}><PackagePlus size={18} />Добавить товар</button></div><div className="warehouse-layout"><aside className="group-tree panel"><h3>Группы</h3>{categories.map(c => <button className={category === c ? 'active' : ''} key={c} onClick={() => setCategory(c)}><span>{c}</span><b>{c === 'Все группы' ? parts.length : parts.filter(p => p.category === c).length}</b></button>)}</aside><section className="panel table-panel"><div className="table-wrap"><table className="data-table warehouse-table"><thead><tr><th>Наименование</th><th>Группа</th><th>Совместимость</th><th>Остаток</th><th>Закупка</th><th>Ремонтная</th><th>Розничная</th></tr></thead><tbody>{pageRows.map(part => <tr key={part.id} onClick={() => setSelectedWarehousePartId(part.id)} tabIndex={0} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedWarehousePartId(part.id) } }} aria-label={`Открыть товар ${part.name}`}><td><strong>{part.name}</strong><small>Код: {part.code} · {part.brand}</small></td><td><span className="category-badge">{part.group?.split('/').filter(Boolean).join(' / ') || part.category}</span></td><td>{part.models.length ? part.models.slice(0, 2).join(', ') : 'Уточняется'}{part.models.length > 2 && <small> + ещё {part.models.length - 2}</small>}</td><td><span className={`stock ${part.stock <= part.minStock ? 'low' : ''}`}>{part.stock} шт.</span></td><td>{money(part.purchasePrice)}</td><td>{money(part.repairPrice)}</td><td><strong>{money(part.retailPrice)}</strong></td></tr>)}</tbody></table>{!filtered.length && <div className="empty-state">Товары не найдены.</div>}</div><footer className="table-footer"><span>{filtered.length} наименований · {filtered.reduce((s, p) => s + p.stock, 0)} единиц</span><Pagination page={warehousePage} total={filtered.length} pageSize={50} onChange={setWarehousePage} /></footer></section></div></>
  }

  const renderCustomers = () => {
    const customers = [...new Map(orders.map(o => [o.customer.phone || o.customer.name, o.customer])).values()]
    const filtered = fuzzyFilter(customers, query, c => `${c.name} ${c.phone}`)
    const pageRows = filtered.slice((customerPage - 1) * 48, customerPage * 48)
    return <><div className="toolbar"><div className="input-with-icon toolbar-search"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Имя или телефон…" /></div><button className="primary-button" disabled={!canCreateOrder} onClick={openNewOrder}><Plus size={18} />Новый заказ</button></div><div className="customer-grid">{pageRows.map(c => { const history = orders.filter(o => (o.customer.phone || o.customer.name) === (c.phone || c.name)); return <button className="customer-card" key={c.phone || c.name} onClick={() => { setPage('orders'); setQuery(c.phone || c.name); setStatusFilter('Все заказы') }}><span className="avatar">{c.name.split(' ').map(x => x[0]).join('').slice(0, 2)}</span><div><strong>{c.name}</strong><span>{c.phone}</span><small>{history.length} {history.length === 1 ? 'заказ' : 'заказа'} · {money(history.reduce((s, o) => s + orderTotals(o).total, 0))}</small></div><ChevronRight size={18} /></button>})}</div><Pagination page={customerPage} total={filtered.length} pageSize={48} onChange={setCustomerPage} /></>
  }

  const refreshSupplierCatalog = async () => {
    if (query.trim().length < 2) { setSupplierError('Введите модель или название запчасти для обновления цен.'); return }
    setSupplierLoading(true); setSupplierError('')
    try {
      const result = await requestSupplierParts(query.trim())
      if (result.items.length) await saveCatalog(current => mergeSupplierParts(current, result.items))
      setSupplierError(result.errors.map(item => `${item.supplier}: ${item.message}`).join(' · '))
      if (result.items.length || !result.errors.length) setToast(`В открытых каталогах найдено товаров: ${result.items.length}`)
    } catch (cause) {
      setSupplierError(cause instanceof Error ? cause.message : 'Не удалось обновить каталоги')
    } finally { setSupplierLoading(false) }
  }
  const importSupplierCatalog = async (file: File, options: SupplierImportOptions) => {
    const bytes = await file.arrayBuffer()
    let contents: string
    try {
      contents = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch { contents = new TextDecoder('windows-1251').decode(bytes) }
    const imported = parseSupplierPriceFile(contents, options.supplier).map(part => ({
      ...part, priceBasis: options.basis, priceType: options.basis === 'personal' ? 'Персональная цена из файла' : 'Базовая цена из файла',
    }))
    if (imported.some(part => part.supplier !== options.supplier)) throw new Error('Файл содержит позиции другого поставщика')
    await saveCatalog(current => mergeSupplierParts(options.full ? current.filter(part => part.supplier !== options.supplier) : current, imported))
    setSupplier(options.supplier)
    setSupplierPage(1)
    setQuery('')
    setAvailableOnly(false)
    setSupplierError('')
    setToast(`Импортировано товаров: ${imported.length}`)
  }
  const filteredSuppliers = useMemo(() => page === 'suppliers'
    ? fuzzyFilter(catalogParts.filter(part => (supplier === 'Все' || part.supplier === supplier) && (!availableOnly || part.stock > 0)),
      deferredQuery, part => `${part.name} ${part.supplier} ${part.sku ?? ''} ${part.quality ?? ''} ${part.models.join(' ')} ${part.category}`)
    : [], [page, catalogParts, supplier, availableOnly, deferredQuery])
  const renderSuppliers = () => {
    const suppliers = ['Smart48', 'Liberty'] as const
    const pageSize = 24
    const shownPage = Math.min(supplierPage, Math.max(1, Math.ceil(filteredSuppliers.length / pageSize)))
    const visible = filteredSuppliers.slice((shownPage - 1) * pageSize, shownPage * pageSize)
    return <>
      <div className="toolbar supplier-toolbar">
        <div className="input-with-icon toolbar-search"><Search size={18} /><input value={query} onChange={e => { setQuery(e.target.value); setSupplierPage(1) }} placeholder="Модель, запчасть или артикул…" aria-label="Поиск у поставщиков" /></div>
        <div className="segmented">{['Все', ...suppliers].map(s => <button key={s} className={supplier === s ? 'active' : ''} onClick={() => { setSupplier(s); setSupplierPage(1) }}>{s === 'Liberty' ? 'Liberty Project' : s}</button>)}</div>
        <button className="secondary-button" disabled={!catalogReady || supplierLoading} onClick={() => void refreshSupplierCatalog()}><RefreshCw size={16} className={supplierLoading ? 'spinning' : ''} />{supplierLoading ? 'Обновление…' : 'Обновить цены'}</button>
        <button className="secondary-button" disabled={!catalogReady} onClick={() => setShowSupplierImport(true)}><Upload size={16} />Импорт прайса</button>
      </div>
      <div className="supplier-options">
        <label className="supplier-option"><input type="checkbox" checked={availableOnly} onChange={event => { setAvailableOnly(event.target.checked); setSupplierPage(1) }} />Только в наличии</label>
        {suppliers.map(name => <label className="supplier-option" key={name}>Скидка {name === 'Liberty' ? 'Liberty Project' : name}, %<input type="number" min="0" max="99" step="0.1" value={settings.supplierDiscounts?.[name] ?? 0} onChange={event => {
          const discount = Math.max(0, Math.min(99, Number(event.target.value) || 0))
          setSettings(current => ({ ...current, supplierDiscounts: { ...current.supplierDiscounts, [name]: discount } }))
        }} /></label>)}
      </div>
      {(supplierError || catalogError) && <p className="supplier-search-status error" role="alert">{supplierError || catalogError}</p>}
      <p className="supplier-search-status">Найдено товаров: {filteredSuppliers.length}. Скидка применяется к базовым и публичным ценам.</p>
      <div className="supplier-grid">{visible.map(p => <article className="supplier-card" key={p.id}>
        <header><span className={`supplier-logo ${p.supplier.toLowerCase()}`}>{p.supplier === 'Smart48' ? 'S48' : 'LB'}</span>{p.url && <a href={p.url} target="_blank" rel="noreferrer">{p.sku || 'Карточка товара'}</a>}</header>
        <span className="category-badge">{p.category}</span><h3>{p.name}</h3><p>{p.models.join(' · ')}{p.quality ? ` · ${p.quality}` : ''}</p>
        <footer><div><strong>{money(pricedSupplierPart(p, settings.supplierDiscounts).price)}</strong><span>{pricedSupplierPart(p, settings.supplierDiscounts).priceType} · {p.availability}</span><span>Проверено {shortDate(p.updatedAt)}</span>{p.retailPrice && <span>Розничная {money(p.retailPrice)}</span>}</div><button className="secondary-button" disabled={!canCreateOrder} onClick={() => {
          const inferred = inferPart(p.name)
          const issue = p.category === 'Дисплеи' ? 'Замена дисплейного модуля' : p.category === 'Аккумуляторы' ? 'Замена аккумулятора' : p.category === 'Разъёмы' ? 'Замена разъема' : p.category === '3D-аналоги' ? 'Дрейф стика' : ''
          if (!canCreateOrder) return
          setOrderPreset({ brand: inferred.brand === 'Универсальное' ? '' : inferred.brand, model: p.models[0] ?? inferred.models[0] ?? '', issue, partId: p.id }); setNewOrder(true)
        }}>В заказ <ArrowRight size={16} /></button></footer>
      </article>)}</div>
      {!visible.length && <div className="empty-state">Товары не найдены.</div>}
      {visible.length > 0 && <footer className="table-footer supplier-catalog-footer"><Pagination page={shownPage} total={filteredSuppliers.length} pageSize={pageSize} onChange={setSupplierPage} /></footer>}
      {showSupplierImport && <SupplierImportDialog initialSupplier={supplier === 'Liberty' ? 'Liberty' : 'Smart48'} onImport={importSupplierCatalog} onClose={() => setShowSupplierImport(false)} />}
    </>
  }

  const renderPayroll = () => <Payroll orders={pricedOrders} accounts={cashState.accounts} transactions={cashState.transactions} onPay={paySalary} onOpenOrder={setSelectedOrderId} onExport={downloadCsv} />

  const updateFinance = (next: CashState) => {
    const payments = (state: CashState) => state.transactions.reduce((result, transaction) => {
      if (transaction.orderId) result.set(transaction.orderId, (result.get(transaction.orderId) ?? 0) + transaction.amount)
      return result
    }, new Map<string, number>())
    const before = payments(cashState)
    const after = payments(next)
    setCashState(next)
    setOrders(current => current.map(order => {
      const previousAmount = before.get(order.id) ?? 0
      const nextAmount = after.get(order.id) ?? 0
      const difference = Math.round((nextAmount - previousAmount) * 100) / 100
      if (!difference) return order
      return {
        ...order,
        prepayment: Math.max(0, Math.round((order.prepayment + difference) * 100) / 100),
        history: [...order.history, {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          text: nextAmount === 0 ? `Кассовая оплата ${money(previousAmount)} удалена` : `Оплата изменена через журнал: ${difference > 0 ? '+' : '−'}${money(Math.abs(difference))}`,
        }],
      }
    }))
  }

  const renderFinance = () => <Finance state={cashState} orders={pricedOrders} reportReady={hasReports} onChange={updateFinance} onOpenOrder={setSelectedOrderId} onNotify={setToast} onExport={downloadCsv} />

  const renderSettings = () => <div className="settings-layout">
    <section className="panel settings-section"><header><span><Store size={20} /></span><div><h2>Реквизиты и печать</h2><p>Используются в квитанциях, актах и гарантийных талонах.</p></div></header><div className="simple-form"><label>Название компании<input value={settings.company} onChange={e => setSettings({ ...settings, company: e.target.value })} /></label><label>Адрес<input value={settings.address} onChange={e => setSettings({ ...settings, address: e.target.value })} /></label><div className="form-grid two"><label>Телефон<input value={settings.phone} onChange={e => setSettings({ ...settings, phone: e.target.value })} /></label><label>Бесплатное хранение, дней<input type="number" min="0" value={settings.storageDays} onChange={e => setSettings({ ...settings, storageDays: Number(e.target.value) })} /></label></div></div></section>
    <section className="panel settings-section pricing-chain-settings"><header><span><SlidersHorizontal size={20} /></span><div><h2>Автоматический расчёт</h2><p>Работа и стоимость детали складываются в итог. Любое значение можно изменить.</p></div></header><div className="simple-form">
      <label>Наценка на деталь поставщика, %<input type="number" min="0" value={settings.supplierMarkup} onChange={e => setSettings({ ...settings, supplierMarkup: Number(e.target.value) })} /></label>
      <div className="pricing-chain-grid">
        <label>Дешёвый дисплей до, ₽<input type="number" min="0" value={settings.pricing.displayCheapLimit} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, displayCheapLimit: Number(e.target.value) } })} /></label>
        <label>Работа с дешёвым дисплеем, ₽<input type="number" min="0" value={settings.pricing.displayBaseWork} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, displayBaseWork: Number(e.target.value) } })} /></label>
        <label>Дорогой дисплей от, ₽<input type="number" min="0" value={settings.pricing.displayExpensiveLimit} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, displayExpensiveLimit: Number(e.target.value) } })} /></label>
        <label>Работа в среднем диапазоне, ₽<input type="number" min="0" value={settings.pricing.displayMediumWork} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, displayMediumWork: Number(e.target.value) } })} /></label>
        <label>Работа с очень дорогим дисплеем, ₽<input type="number" min="0" value={settings.pricing.displayExpensiveWork} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, displayExpensiveWork: Number(e.target.value) } })} /></label>
        <label>Надбавка для планшета, ₽<input type="number" min="0" value={settings.pricing.tabletWorkExtra} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, tabletWorkExtra: Number(e.target.value) } })} /></label>
        <label>Замена обычного разъёма, ₽<input type="number" min="0" value={settings.pricing.connectorBaseWork} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, connectorBaseWork: Number(e.target.value) } })} /></label>
        <label>Замена разъёма Type‑C, ₽<input type="number" min="0" value={settings.pricing.connectorTypeCWork} onChange={e => setSettings({ ...settings, pricing: { ...settings.pricing, connectorTypeCWork: Number(e.target.value) } })} /></label>
      </div>
    </div></section>
    <PriceSettings rules={priceRules} onChange={setPriceRules} onExport={rules => downloadCsv('remobile-price-list.csv', [['Работа', 'Модель', 'Тип устройства', 'Цена работы', 'Минимум', 'Медиана', 'Максимум', 'Наблюдений', 'За 180 дней', 'Причина разброса', 'Включено'], ...rules.map(rule => [rule.workName, rule.modelPatterns.filter(Boolean).join(', ') || 'Любая модель', rule.deviceTypes.join(', '), rule.fixedPrice, rule.minPrice ?? '', rule.medianPrice ?? '', rule.maxPrice ?? '', rule.sampleCount ?? 0, rule.recentCount ?? 0, rule.reason ?? '', rule.enabled === false ? 'Нет' : 'Да'])])} />
    <section className="panel settings-section supplier-settings"><header><span><ShoppingCart size={20} /></span><div><h2>Smart48 и Liberty</h2><p>Сейчас доступны публичные цены; персональные цены загружаются после авторизации.</p></div></header><div className="connection-row"><div><span className="connection-dot" /><strong>Smart48</strong><small>Публичный каталог</small></div><div><span className="connection-dot" /><strong>Liberty</strong><small>Публичный каталог · Липецк</small></div></div></section>
    <button className="primary-button settings-save" onClick={() => setToast('Настройки сохранены')}>Сохранить настройки</button>
  </div>

  const submitSale = (input: SaleInput) => changeOperations(ledger => sellParts(ledger, input, new Date().toISOString()))
  const refundSale = (id: string) => changeOperations(ledger => returnSale(ledger, id, new Date().toISOString()))
  const operationsPending = <p className="workspace-status" role="status">{operationsError || 'Загружаются склад и касса…'}</p>
  const loadingSection = <p className="workspace-status" role="status">Загрузка раздела…</p>

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'mobile-open' : ''}`}><div className="brand"><span className="brand-mark"><Wrench size={21} /></span><span><strong>Remobile</strong><small>управление сервисом</small></span><button className="icon-button mobile-close" onClick={() => setMobileNav(false)} aria-label="Закрыть меню"><X size={19} /></button></div><nav>{nav.map(item => { const Icon = item.icon; return <button key={item.page} className={page === item.page ? 'active' : ''} onClick={() => navigate(item.page)}><Icon size={19} /><span>{item.label}</span>{item.page === 'orders' && <b>{activeOrders.length}</b>}{item.page === 'warehouse' && lowParts.length > 0 && <b className="warning-count">{lowParts.length}</b>}</button>})}</nav><div className="sidebar-bottom"><div className="sync-status"><span /><div><strong>Локальное рабочее пространство</strong><small>Изменения сохраняются на устройстве</small></div></div><div className="user-card"><span className="avatar">ДБ</span><div><strong>Данил Баннов</strong><small>Владелец</small></div></div></div></aside>
    {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label="Закрыть меню" />}
    <main className="main-area"><header className="topbar"><button className="icon-button menu-button" onClick={() => setMobileNav(true)} aria-label="Открыть меню"><Menu size={21} /></button><div className="global-search"><Search size={18} /><input value={globalQuery} onChange={e => setGlobalQuery(e.target.value)} placeholder="Поиск по заказам и складу…" aria-label="Глобальный поиск" />{globalQuery && <button className="icon-button" onClick={() => setGlobalQuery('')} aria-label="Очистить"><X size={16} /></button>}{globalResults.length > 0 && <div className="global-results">{globalResults.map(result => <button key={result.kind === 'order' ? result.order.id : result.part.id} onClick={() => { if (result.kind === 'order') setSelectedOrderId(result.order.id); else { setPage('warehouse'); setSelectedWarehousePartId(result.part.id) }; setGlobalQuery('') }}><span>{result.kind === 'order' ? <ClipboardList size={17} /> : <Package size={17} />}</span><div><strong>{result.title}</strong><small>{result.subtitle}</small></div><ChevronRight size={16} /></button>)}</div>}</div><button className="icon-button notification-button" onClick={() => { navigate('dashboard'); setToast(`${readyOrders.length + lowParts.length} событий требуют внимания`) }} aria-label="Уведомления"><Bell size={19} />{readyOrders.length + lowParts.length > 0 && <span />}</button><button className="primary-button top-create" disabled={!canCreateOrder} onClick={openNewOrder}><Plus size={18} />Новый заказ</button></header>
      <div className="page-content"><Suspense fallback={loadingSection}>{page !== 'orders' && <header className="page-heading"><div><h1>{titles[page][0]}</h1><p>{titles[page][1]}</p></div></header>}{(operationsError || pricingError || saveError) && <p className="workspace-status workspace-error" role="alert">{operationsError || pricingError || saveError}</p>}{page === 'dashboard' && renderDashboard()}{page === 'orders' && renderOrders()}{page === 'sales' && (operationsReady ? <Sales parts={parts} accounts={cashState.accounts} sales={sales} onSale={submitSale} onReturn={refundSale} /> : operationsPending)}{page === 'warehouse' && (operationsReady ? renderWarehouse() : operationsPending)}{page === 'customers' && renderCustomers()}{page === 'suppliers' && renderSuppliers()}{page === 'payroll' && (operationsReady && hasReports ? renderPayroll() : <p className="workspace-status" role="status">{operationsError || archiveError || pricingError || 'Загружаются данные для начислений…'}</p>)}{page === 'finance' && (operationsReady ? renderFinance() : operationsPending)}{page === 'settings' && (baseRules ? renderSettings() : <p className="workspace-status" role="status">{pricingError || 'Загружается прайс работ…'}</p>)}</Suspense></div>
    </main>
    <Suspense fallback={null}>
    {newOrder && <NewOrder parts={parts} catalogParts={catalogParts} rules={priceRules} settings={settings} accounts={cashState.accounts} nextNumber={nextNumber} preset={orderPreset} onClose={() => { setNewOrder(false); setOrderPreset(null) }} onCreate={createOrder} onSaveStock={saveStockPart} />}
    {selectedOrder && !canCreateOrder && <div className="workspace-status" role="status">{operationsError || pricingError || 'Загружаются данные заказа…'}</div>}
    {selectedOrder && canCreateOrder && <OrderDetails key={selectedOrder.id} order={selectedOrder} parts={parts} catalogParts={catalogParts} rules={priceRules} settings={settings} accounts={cashState.accounts}
      recentPayment={cashState.transactions.find(transaction => transaction.orderId === selectedOrder.id && transaction.amount > 0)}
      closureMode={closure?.orderId === selectedOrder.id ? closure.mode : undefined}
      onOpenClosure={mode => openClosure(selectedOrder, mode)} onCloseClosure={() => setClosure(null)} onClosure={executeOrderAction} onSaveStock={saveStockPart}
      onClose={() => { setSelectedOrderId(null); setClosure(null) }} onUpdate={updateOrder} onStatus={status => changeOrderStatus(selectedOrder, status)}
      onPrint={(type, order) => setPrint({ types: [type], order })} onPayment={recordOrderPayment} />}
    {warehouseForm && <WarehouseForm onClose={() => setWarehouseForm(false)} onSave={async part => { const error = await saveStockPart(part); if (!error) setWarehouseForm(false); return error }} />}
    {selectedWarehousePart && <WarehouseDetails part={selectedWarehousePart} onClose={() => setSelectedWarehousePartId(null)} onChange={part => { setParts(current => current.map(item => item.id === part.id ? part : item)); setToast(`Остаток «${part.name}»: ${part.stock} шт.`) }} onEdit={() => { setWarehouseEdit(selectedWarehousePart); setSelectedWarehousePartId(null) }} onOpenOrder={id => { setSelectedWarehousePartId(null); setPage('orders'); setSelectedOrderId(id) }} />}
    {warehouseEdit && <WarehouseForm part={warehouseEdit} onClose={() => setWarehouseEdit(null)} onSave={part => { setParts(current => current.map(item => item.id === part.id ? part : item)); setWarehouseEdit(null); setSelectedWarehousePartId(part.id); setToast('Товар обновлён') }} />}
    {print && <PrintDocument types={print.types} order={print.order} settings={settings} onClose={() => setPrint(null)} />}
    </Suspense>
    {toast && <div className="toast" role="status"><CheckCircle2 size={18} />{toast}<button onClick={() => setToast('')} aria-label="Закрыть"><X size={15} /></button></div>}
  </div>
}

function Pagination({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(page, pages)
  return <div className="pagination"><span>{total ? (current - 1) * pageSize + 1 : 0}–{Math.min(current * pageSize, total)} из {total}</span><button className="icon-button" onClick={() => onChange(current - 1)} disabled={current <= 1} aria-label="Предыдущая страница"><ChevronLeft size={17} /></button><span>{current} / {pages}</span><button className="icon-button" onClick={() => onChange(current + 1)} disabled={current >= pages} aria-label="Следующая страница"><ChevronRight size={17} /></button></div>
}
