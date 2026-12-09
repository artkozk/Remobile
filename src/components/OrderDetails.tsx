import { useMemo, useRef, useState } from 'react'
import advertisingSources from '../../public/remobile/advertising-sources.json'
import { Box, Clock3, FileText, History, LogOut, Minus, Package, Pencil, Plus, Printer, Search, Trash2, User, WalletCards, Wrench } from 'lucide-react'
import { employees } from '../data'
import { compatiblePart, inferDeviceType, orderTotals, ruleFor, ruleSupportsDevice } from '../lib/domain'
import { calculateWorkPrice } from '../lib/pricing'
import { insertPartLine, removePartLine, updatePartPrice, updatePartQuantity } from '../lib/orderParts'
import { isClosedOrder, orderMoney, type OrderAction } from '../lib/orderClosure'
import { fuzzyFilter, money, shortDate } from '../lib/search'
import { mergeSupplierParts, pricedSupplierPart, useSupplierSearch } from '../lib/useSuppliers'
import type { AppSettings, CashAccount, CashTransaction, OrderItem, OrderStatus, Part, PaymentMethod, RepairOrder, RepairRule, SupplierPart } from '../types'
import { Modal } from './Modal'
import type { DocumentType } from './PrintDocument'
import { StatusControl } from './StatusControl'
import { Select } from './Select'
import { OrderClosureDialog, type ClosureMode } from './OrderClosureDialog'
import { WarehouseForm } from './WarehouseForm'

const documents: DocumentType[] = ['Квитанция о приёме', 'Акт выполненных работ', 'Гарантийный талон', 'Товарный чек', 'Счёт-фактура', 'Отказной лист']
const uid = () => Math.random().toString(36).slice(2, 9)
const dateTimeInput = (value: string) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

type ItemGroup = { work: OrderItem | null; parts: OrderItem[] }

type RecordPayment = (order: RepairOrder, amount: number, accountId: string, method: PaymentMethod) => Promise<string>

export function OrderDetails({ order, parts, catalogParts, rules, settings, accounts, recentPayment, closureMode, onClose, onUpdate, onStatus, onPrint, onPayment, onOpenClosure, onCloseClosure, onClosure, onSaveStock }: {
  order: RepairOrder
  parts: Part[]
  catalogParts: SupplierPart[]
  rules: RepairRule[]
  settings: AppSettings
  accounts: CashAccount[]
  recentPayment?: CashTransaction
  closureMode?: ClosureMode
  onClose: () => void
  onUpdate: (order: RepairOrder) => Promise<string>
  onStatus: (status: OrderStatus) => void
  onPrint: (type: DocumentType, order: RepairOrder) => void
  onPayment: RecordPayment
  onOpenClosure: (mode: ClosureMode) => void
  onCloseClosure: () => void
  onClosure: (order: RepairOrder, action: OrderAction, documents: DocumentType[]) => Promise<string>
  onSaveStock: (part: Part) => Promise<string>
}) {
  const [tab, setTab] = useState<'items' | 'info' | 'history'>('items')
  const [adding, setAdding] = useState<'work' | 'part' | null>(null)
  const [newStock, setNewStock] = useState(false)
  const [partTarget, setPartTarget] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState('')
  const [customName, setCustomName] = useState('')
  const [customPrice, setCustomPrice] = useState(1000)
  const [showPrint, setShowPrint] = useState(false)
  const [paying, setPaying] = useState(false)
  const [recommendations, setRecommendations] = useState(order.recommendations)
  const [editing, setEditing] = useState(false)
  const [actionError, setActionError] = useState('')
  const [draft, setDraft] = useState(order)
  const effectiveType = inferDeviceType(order.device.type, order.device.brand, order.device.model)
  const totals = orderTotals(order)
  const closed = isClosedOrder(order)

  const groups = useMemo(() => {
    const result: ItemGroup[] = []
    let current: ItemGroup = { work: null, parts: [] }
    order.items.forEach(line => {
      if (line.kind === 'work') {
        current = { work: line, parts: [] }
        result.push(current)
      } else current.parts.push(line)
    })
    if (current.work === null && current.parts.length) result.unshift(current)
    return result
  }, [order.items])

  const works = useMemo(() => {
    const names = [...new Set(rules.filter(rule => ruleSupportsDevice(rule, effectiveType, order.device.model)).map(rule => rule.workName))]
    return fuzzyFilter(names, query, name => name)
  }, [rules, query, effectiveType, order.device.model])
  const availableParts = useMemo(() => fuzzyFilter(parts.filter(part => part.stock > 0 && compatiblePart(part, effectiveType, order.device.model)), query, part => `${part.name} ${part.brand} ${part.models.join(' ')} ${part.category}`), [parts, query, effectiveType, order.device.model])
  const liveSuppliers = useSupplierSearch(`${order.device.model} ${query}`.trim(), adding === 'part')
  const availableSupplierParts = useMemo(() => fuzzyFilter(
    mergeSupplierParts(catalogParts, liveSuppliers.items).filter(part => part.stock > 0 && compatiblePart(part, effectiveType, order.device.model)),
    query, part => `${part.name} ${part.models.join(' ')} ${part.category}`,
  ).map(part => pricedSupplierPart(part, settings.supplierDiscounts)),
  [query, effectiveType, order.device.model, liveSuppliers.items, catalogParts, settings.supplierDiscounts])

  const updating = useRef(false)
  const change = async (next: Partial<RepairOrder>, history?: string) => {
    if (updating.current) return 'Дождитесь сохранения предыдущего изменения'
    updating.current = true
    const error = await onUpdate({ ...order, ...next, history: history ? [...order.history, { id: uid(), at: new Date().toISOString(), text: history }] : order.history })
    updating.current = false
    setActionError(error)
    return error
  }
  const startEditing = () => {
    setDraft({ ...order, customer: { ...order.customer }, device: { ...order.device } })
    setEditing(true)
    setTab('info')
  }
  const saveEditing = async () => {
    const error = await change({ ...draft, device: { ...draft.device, type: inferDeviceType(draft.device.type, draft.device.brand, draft.device.model) } }, 'Заказ отредактирован')
    if (!error) setEditing(false)
  }

  const removeItem = (line: OrderItem) => {
    if (line.kind === 'part') {
      change({ items: removePartLine(order.items, line.id) }, `Удалена запчасть «${line.name}». Цена работы восстановлена.${line.source === 'stock' ? ' Остаток возвращён на склад.' : ''}`)
      return
    }
    const ids = [line.id]
    const start = order.items.findIndex(item => item.id === line.id)
    for (let index = start + 1; index < order.items.length && order.items[index].kind === 'part'; index++) ids.push(order.items[index].id)
    if (ids.length > 1 && !window.confirm(`Удалить работу вместе с ${ids.length - 1} вложенными запчастями?`)) return
    change({ items: order.items.filter(item => !ids.includes(item.id)) }, `Удалена работа «${line.name}» и связанные запчасти`)
  }

  const changeQuantity = (line: OrderItem, input: HTMLInputElement) => {
    const qty = Math.max(1, Math.floor(Number(input.value) || 1))
    input.value = String(qty)
    if (qty === line.qty) return
    change({ items: line.kind === 'part' ? updatePartQuantity(order.items, line.id, qty) : order.items.map(item => item.id === line.id ? { ...item, qty } : item) }, `Количество «${line.name}» изменено: ${line.qty} → ${qty}`)
  }

  const changePrice = (line: OrderItem, input: HTMLInputElement) => {
    const price = Math.max(0, Number(input.value) || 0)
    if (price === line.price) return
    change({ items: line.kind === 'part' ? updatePartPrice(order.items, line.id, price) : order.items.map(item => item.id === line.id ? { ...item, price } : item) }, `Цена «${line.name}» изменена: ${money(line.price)} → ${money(price)}`)
  }

  const openPicker = (kind: 'work' | 'part', workId?: string) => {
    setAdding(kind)
    setPartTarget(kind === 'part' ? workId ?? [...order.items].reverse().find(item => item.kind === 'work')?.id ?? null : null)
    setQuery('')
  }

  const addPart = (part: Part | SupplierPart) => {
    const stock = 'purchasePrice' in part
    const price = stock ? part.repairPrice : Math.ceil(part.price * (1 + settings.supplierMarkup / 100) / 10) * 10
    const line: OrderItem = { id: uid(), kind: 'part', refId: stock ? part.id : undefined, code: stock ? part.code : part.sku, name: part.name, qty: 1, price, cost: stock ? part.purchasePrice : part.price, warranty: stock ? `${part.warrantyDays} дн.` : '30 дн.', salaryPercent: 0, source: stock ? 'stock' : 'supplier', supplier: stock ? 'Склад' : part.supplier }
    const targetWork = partTarget ? order.items.find(item => item.id === partTarget && item.kind === 'work') : undefined
    const nextItems = insertPartLine(order.items, partTarget, line)
    change({ items: nextItems }, `Добавлена запчасть «${part.name}», ${money(price)}${targetWork ? '. Цена вычтена из стоимости связанной работы' : ''}`)
    setAdding(null)
    setQuery('')
  }

  const addWork = (name: string, price?: number) => {
    const rule = ruleFor(rules, name, effectiveType, order.device.model)
    const value = price ?? (calculateWorkPrice(rule, settings.pricing, effectiveType).amount || customPrice)
    const line: OrderItem = { id: uid(), kind: 'work', name, qty: 1, price: value, cost: 0, warranty: rule?.warrantyMonths ? `${rule.warrantyMonths} мес.` : '1 мес.', salaryPercent: rule?.salaryPercent ?? 20, source: 'custom' }
    change({ items: [...order.items, line] }, `Добавлена работа «${name}», ${money(value)}`)
    setAdding(null)
    setQuery('')
    setCustomName('')
  }

  const toggleGroup = (id: string) => setCollapsed(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  const itemRow = (line: OrderItem, nested = false) => <tr key={line.id} className={nested ? 'part-row' : 'work-row'}>
    <td><div className={`item-name ${nested ? 'nested-item' : 'work-name'}`}>
      {!nested && <div className="item-tree-actions"><button type="button" disabled={closed} onClick={() => openPicker('part', line.id)} aria-label={`Добавить запчасть к ${line.name}`}><Plus size={14} /></button><button type="button" disabled={!groups.find(group => group.work?.id === line.id)?.parts.length} onClick={() => toggleGroup(line.id)} aria-label={collapsed.has(line.id) ? `Показать запчасти ${line.name}` : `Скрыть запчасти ${line.name}`}><Minus size={14} /></button></div>}
      {line.kind === 'work' ? <Wrench size={16} /> : <Package size={16} />}<span><strong>{line.name}</strong><small>Сотрудник: {order.master}</small></span>
    </div></td>
    <td><input className="quantity-input" key={`${line.id}-${line.qty}`} type="number" min="1" step="1" defaultValue={line.qty} readOnly={closed} aria-label={`Количество ${line.name}`} onBlur={event => changeQuantity(line, event.currentTarget)} onKeyDown={event => event.key === 'Enter' && event.currentTarget.blur()} /></td>
    <td>{line.warranty}</td><td><input className="price-input" key={`${line.id}-${line.price}`} type="number" min="0" step="1" defaultValue={line.price} readOnly={closed} aria-label={`Цена ${line.name}`} onBlur={event => changePrice(line, event.currentTarget)} onKeyDown={event => event.key === 'Enter' && event.currentTarget.blur()} /></td><td><strong>{money(line.price * line.qty)}</strong></td>
    <td><button type="button" className="icon-button danger" disabled={closed} onClick={() => removeItem(line)} aria-label={`Удалить ${line.name}`}><Trash2 size={16} /></button></td>
  </tr>

  return <><Modal title={`Заказ № ${order.number}`} onClose={onClose} wide>
    <div className="order-detail-top">
      <div><strong>{order.device.brand} {order.device.model}</strong><span>{order.problem}</span></div>
      <div className="detail-actions">
        {!closed && <button type="button" className="primary-button issue-button" onClick={() => onOpenClosure('issue')}><LogOut size={16} />Выдать</button>}
        <button type="button" className="secondary-button" onClick={() => editing ? setEditing(false) : startEditing()}><Pencil size={16} />{editing ? 'Отмена' : 'Редактировать'}</button>
        {order.status !== 'Без ремонта' && <button type="button" className="secondary-button" disabled={totals.balance <= 0} onClick={() => setPaying(true)}><WalletCards size={16} />Оплата</button>}
        <StatusControl value={order.status} onChange={onStatus} />
        <div className="print-menu"><button type="button" className="secondary-button" onClick={() => setShowPrint(!showPrint)}><Printer size={17} />Печать</button>{showPrint && <div className="dropdown">{documents.map(document => <button type="button" key={document} onClick={() => { onPrint(document, order); setShowPrint(false) }}><FileText size={16} />{document}</button>)}</div>}</div>
      </div>
    </div>
    {(!closed || order.prepayment > 0) && <div className="order-secondary-actions">
      {!closed && <button type="button" className="secondary-button" onClick={() => onOpenClosure('return')}>Вернуть без ремонта</button>}
      {order.prepayment > 0 && <button type="button" className="secondary-button" onClick={() => onOpenClosure('refund')}>Возврат средств</button>}
    </div>}
    {actionError && <p className="form-error order-action-error" role="alert">{actionError}</p>}
    <div className="client-strip"><div><User size={17} /><span><strong>{order.customer.name}</strong><small>{order.customer.phone}</small></span></div><div><Clock3 size={17} /><span><strong>Срок: {shortDate(order.dueDate)}</strong><small>Создан {shortDate(order.createdAt)}</small></span></div><label>Мастер<Select ariaLabel="Мастер заказа" value={employees.some(employee => employee.name === order.master) ? order.master : ''} onChange={value => change({ master: value }, `Назначен мастер ${value}`)} options={employees.map(employee => employee.name)} /></label></div>
    <div className="detail-tabs"><button type="button" className={tab === 'items' ? 'active' : ''} onClick={() => setTab('items')}><Box size={17} />Работы и материалы <span>{order.items.length}</span></button><button type="button" className={tab === 'info' ? 'active' : ''} onClick={() => setTab('info')}><FileText size={17} />Информация о заказе</button><button type="button" className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}><History size={17} />История <span>{order.history.length}</span></button></div>
    {tab === 'items' && <div className="detail-body">{!closed && <div className="line-actions"><button type="button" className="primary-button" onClick={() => openPicker('work')}><Plus size={17} />Добавить работу</button><button type="button" className="secondary-button" onClick={() => openPicker('part')}><Plus size={17} />Добавить запчасть</button></div>}
      <div className="table-wrap"><table className="data-table items-table"><thead><tr><th>Наименование</th><th>Кол-во</th><th>Гарантия</th><th>Цена</th><th>Сумма</th><th></th></tr></thead>{groups.map(group => <tbody key={group.work?.id ?? 'ungrouped'}>{group.work && itemRow(group.work)}{(!group.work || !collapsed.has(group.work.id)) && group.parts.map(part => itemRow(part, Boolean(group.work)))}</tbody>)}</table>{!order.items.length && <div className="empty-state">{closed ? 'Позиции отсутствуют' : 'Добавьте работу или совместимую запчасть.'}</div>}</div>
      <div className="order-totals"><dl><div><dt>Итого для клиента</dt><dd>{money(totals.total)}</dd></div><div><dt>Себестоимость</dt><dd>{money(totals.cost)}</dd></div><div className="positive"><dt>Валовая прибыль</dt><dd>{money(totals.gross)}</dd></div><div><dt>Зарплата мастера</dt><dd>{money(totals.payroll)}</dd></div><div><dt>Внесено</dt><dd>{orderMoney(order.prepayment + (order.refundedAfterIssue ?? 0))}</dd></div>{Boolean(order.refundedAfterIssue) && <div><dt>Возвращено</dt><dd>{orderMoney(order.refundedAfterIssue ?? 0)}</dd></div>}<div className="balance"><dt>Остаток оплаты</dt><dd>{orderMoney(Math.max(0, totals.balance))}</dd></div></dl></div>
    </div>}
    {tab === 'info' && editing && <div className="detail-body order-edit-form"><div className="form-grid two">
      <label>Тип заказа<Select ariaLabel="Тип заказа" value={draft.orderType || 'Платный'} onChange={value => setDraft({ ...draft, orderType: value })} options={['Платный', 'Гарантийный']} /></label>
      <label>Крайний срок<input type="datetime-local" value={dateTimeInput(draft.dueDate)} onChange={event => setDraft({ ...draft, dueDate: event.target.value ? new Date(event.target.value).toISOString() : '' })} /></label>
      <label>Имя клиента<input value={draft.customer.name} onChange={event => setDraft({ ...draft, customer: { ...draft.customer, name: event.target.value } })} /></label>
      <label>Телефон<input value={draft.customer.phone} onChange={event => setDraft({ ...draft, customer: { ...draft.customer, phone: event.target.value } })} /></label>
      <label>Тип устройства<Select ariaLabel="Тип устройства" value={draft.device.type} onChange={value => setDraft({ ...draft, device: { ...draft.device, type: value } })} options={['Смартфон', 'Планшет', 'Геймпад', 'Игровая приставка', 'Ноутбук', 'Колонка', 'Другое']} /></label>
      <label>Серийный номер / IMEI<input value={draft.device.serial} onChange={event => setDraft({ ...draft, device: { ...draft.device, serial: event.target.value } })} /></label>
      <label>Марка<input autoComplete="off" spellCheck={false} value={draft.device.brand} onChange={event => setDraft({ ...draft, device: { ...draft.device, brand: event.target.value } })} /></label>
      <label>Модель<input autoComplete="off" spellCheck={false} value={draft.device.model} onChange={event => setDraft({ ...draft, device: { ...draft.device, model: event.target.value } })} /></label>
      <label>Цвет<input value={draft.device.color} onChange={event => setDraft({ ...draft, device: { ...draft.device, color: event.target.value } })} /></label>
      <label>Комплектация<input value={draft.device.kit} onChange={event => setDraft({ ...draft, device: { ...draft.device, kit: event.target.value } })} /></label>
      <label>Внешний вид<input value={draft.device.appearance} onChange={event => setDraft({ ...draft, device: { ...draft.device, appearance: event.target.value } })} /></label>
      <label>Пароль<input value={draft.device.password} onChange={event => setDraft({ ...draft, device: { ...draft.device, password: event.target.value } })} /></label>
      <label>Мастер<Select ariaLabel="Мастер при редактировании" value={employees.some(employee => employee.name === draft.master) ? draft.master : ''} onChange={value => setDraft({ ...draft, master: value })} options={employees.map(employee => employee.name)} /></label>
      <label>Рекламный источник<Select ariaLabel="Рекламный источник заказа" value={draft.advertisingSource ?? ''} onChange={value => setDraft({ ...draft, advertisingSource: value })} options={[{ value: '', label: 'Не указан' }, ...advertisingSources, ...(draft.advertisingSource && !advertisingSources.includes(draft.advertisingSource) ? [draft.advertisingSource] : [])]} /></label>
      <label>Предоплата<input type="number" min="0" value={draft.prepayment} disabled title="Изменяется через оплату заказа или кассовую операцию" /></label>
      {!draft.items.length && <><label>Стоимость заказа<input type="number" min="0" value={draft.totalOverride ?? 0} onChange={event => setDraft({ ...draft, totalOverride: Number(event.target.value) })} /></label><label>Себестоимость<input type="number" min="0" value={draft.costOverride ?? 0} onChange={event => setDraft({ ...draft, costOverride: Number(event.target.value) })} /></label></>}
      <label className="field-full">Неисправность со слов клиента<input value={draft.problem} onChange={event => setDraft({ ...draft, problem: event.target.value })} /></label>
      <label className="field-full">Комментарий приёмщика<textarea value={draft.comment} onChange={event => setDraft({ ...draft, comment: event.target.value })} /></label>
    </div><button type="button" className="primary-button" onClick={saveEditing}>Сохранить изменения</button></div>}
    {tab === 'info' && !editing && <div className="detail-body info-grid"><dl className="info-list"><div><dt>Тип устройства</dt><dd>{order.device.type}</dd></div><div><dt>Марка / модель</dt><dd>{order.device.brand} {order.device.model}</dd></div><div><dt>Серийный номер / IMEI</dt><dd>{order.device.serial || 'Не указан'}</dd></div><div><dt>Комплектация</dt><dd>{order.device.kit}</dd></div><div><dt>Внешний вид</dt><dd>{order.device.appearance}</dd></div><div><dt>Неисправность со слов клиента</dt><dd>{order.problem}</dd></div><div><dt>Комментарий приёмщика</dt><dd>{order.comment || 'Нет комментария'}</dd></div><div><dt>Рекламный источник</dt><dd>{order.advertisingSource || 'Не указан'}</dd></div></dl><div><label>Вердикт / рекомендации клиенту<textarea value={recommendations} onChange={event => setRecommendations(event.target.value)} placeholder="Результаты диагностики, причина отказа…" /></label><button type="button" className="primary-button" onClick={() => change({ recommendations }, 'Обновлены рекомендации клиенту')}>Сохранить рекомендации</button></div></div>}
    {tab === 'history' && <div className="detail-body timeline">{[...order.history].reverse().map(entry => <div key={entry.id}><span className="timeline-dot" /><time>{shortDate(entry.at)}</time><p>{entry.text}</p></div>)}</div>}
    {adding && <div className="inner-overlay" onMouseDown={event => event.target === event.currentTarget && setAdding(null)}><section className="picker-dialog" role="dialog" aria-modal="true" aria-label={adding === 'work' ? 'Добавить работу' : 'Добавить запчасть'}><header><div><h3>{adding === 'work' ? 'Добавить работу' : 'Добавить запчасть'}</h3></div><button type="button" className="icon-button" onClick={() => setAdding(null)} aria-label="Закрыть">×</button></header><div className="input-with-icon picker-search"><Search size={17} /><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Быстрый поиск…" /></div>{adding === 'part' && <div className="picker-stock-action"><button type="button" className="secondary-button" onClick={() => setNewStock(true)}><Plus size={15} />Новая запчасть на складе</button></div>}<div className="picker-results">{adding === 'work' ? <>{works.map(name => <button type="button" key={name} onClick={() => addWork(name)}><Wrench size={18} /><span><strong>{name}</strong><small>Работа · без запчастей</small></span><b>{money(calculateWorkPrice(ruleFor(rules, name, effectiveType, order.device.model), settings.pricing, effectiveType).amount)}</b></button>)}<div className="custom-line"><input value={customName} onChange={event => setCustomName(event.target.value)} placeholder="Другая работа" /><input type="number" min="0" value={customPrice} onChange={event => setCustomPrice(Number(event.target.value))} aria-label="Стоимость" /><button type="button" className="primary-button" disabled={!customName.trim()} onClick={() => addWork(customName, customPrice)}>Добавить</button></div></> : <>{availableParts.map(part => <button type="button" key={part.id} onClick={() => addPart(part)}><Package size={18} /><span><strong>{part.name}</strong><small>Склад · {part.stock} шт. · {part.category}</small></span><b>{money(part.repairPrice)}</b></button>)}{availableSupplierParts.map(part => <button type="button" key={part.id} onClick={() => addPart(part)}><Package size={18} /><span><strong>{part.name}</strong><small>{part.supplier} · {part.quality || part.availability} · {part.availability}</small></span><b>{money(part.price)}</b></button>)}{liveSuppliers.loading && <div className="supplier-search-status" role="status">Ищем совместимые запчасти у Smart48 и Liberty…</div>}{liveSuppliers.error && <div className="supplier-search-status" role="status">Онлайн-каталог недоступен. Показаны сохранённые цены.</div>}{!availableParts.length && !availableSupplierParts.length && !liveSuppliers.loading && <div className="empty-state">Запчасти не найдены</div>}</>}</div></section></div>}
    {paying && <OrderPaymentDialog order={order} accounts={accounts} onClose={() => setPaying(false)} onPayment={onPayment} />}
    {closureMode && <OrderClosureDialog key={closureMode} mode={closureMode} order={order} accounts={accounts} recentPayment={recentPayment} onClose={onCloseClosure} onSubmit={onClosure} />}
  </Modal>
  {newStock && <WarehouseForm preset={{ brand: order.device.brand, model: order.device.model, type: effectiveType }}
    onClose={() => setNewStock(false)} onSave={async part => {
      const error = await onSaveStock(part)
      if (!error) { setQuery(''); setNewStock(false) }
      return error
    }} />}
  </>
}

function OrderPaymentDialog({ order, accounts, onClose, onPayment }: { order: RepairOrder; accounts: CashAccount[]; onClose: () => void; onPayment: RecordPayment }) {
  const available = accounts.filter(account => !account.archived)
  const [amount, setAmount] = useState(orderTotals(order).balance)
  const [accountId, setAccountId] = useState(available[0]?.id ?? '')
  const [method, setMethod] = useState<PaymentMethod>('Наличными')
  const [error, setError] = useState('')
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    const error = await onPayment(order, amount, accountId, method)
    pending.current = false
    if (error) { setError(error); setSaving(false) }
    else onClose()
  }
  return <div className="inner-overlay" onMouseDown={event => event.target === event.currentTarget && onClose()}><section className="order-payment-dialog" role="dialog" aria-modal="true" aria-label="Принять оплату"><header><h3>Оплата заказа {order.number}</h3><button className="icon-button" onClick={onClose} aria-label="Закрыть оплату">×</button></header><div className="cash-operation"><p>Остаток оплаты: <strong>{orderMoney(orderTotals(order).balance)}</strong></p><label>Сумма, ₽<input autoFocus type="number" min="0.01" max={orderTotals(order).balance} step="0.01" value={amount || ''} onChange={event => setAmount(Number(event.target.value))} /></label><label>Касса<Select ariaLabel="Касса оплаты заказа" value={accountId} onChange={setAccountId} options={available.map(account => ({ value: account.id, label: account.name }))} /></label><label>Способ оплаты<Select ariaLabel="Способ оплаты заказа" value={method} onChange={value => setMethod(value as PaymentMethod)} options={['Наличными', 'Безналом']} /></label>{error && <p className="form-error" role="alert">{error}</p>}<footer><button className="primary-button" disabled={saving} onClick={() => void submit()}>Принять {orderMoney(amount)}</button><button className="secondary-button" onClick={onClose}>Отмена</button></footer></div></section></div>
}
