import { useDeferredValue, useMemo, useRef, useState, type FormEvent } from 'react'
import { Plus, Search, Trash2 } from 'lucide-react'
import type { CashAccount, Part, PaymentMethod, Sale } from '../types'
import { fuzzyFilter, shortDate } from '../lib/search'
import type { SaleInput } from '../lib/sales'
import { Modal } from './Modal'

const formatSalePrice = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 })
const money = (value: number) => formatSalePrice.format(value)

interface Props {
  parts: Part[]
  accounts: CashAccount[]
  sales: Sale[]
  onSale: (input: SaleInput) => Promise<string>
  onReturn: (id: string) => Promise<string>
}

export function Sales({ parts, accounts, sales, onSale, onReturn }: Props) {
  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const deferred = useDeferredValue(query)
  const filtered = useMemo(() => fuzzyFilter(sales, deferred, sale => `${sale.number} ${sale.customer} ${sale.lines.map(line => `${line.name} ${line.code}`).join(' ')}`), [sales, deferred])
  const selected = sales.find(sale => sale.id === selectedId)
  const pageCount = Math.max(1, Math.ceil(filtered.length / 25))
  const currentPage = Math.min(page, pageCount)

  return <>
    <div className="toolbar">
      <div className="input-with-icon toolbar-search"><Search size={17} /><input aria-label="Поиск по продажам" placeholder="Номер, покупатель или товар…" value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} /></div>
      <button className="primary-button" onClick={() => setCreating(true)}><Plus size={17} />Новая продажа</button>
    </div>
    <section className="panel table-panel">
      {filtered.length ? <>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Продажа</th><th>Дата</th><th>Покупатель</th><th>Оплата</th><th>Сумма</th><th>Статус</th></tr></thead>
          <tbody>{filtered.slice((currentPage - 1) * 25, currentPage * 25).map(sale => <tr key={sale.id}>
            <td><button className="table-link" onClick={() => setSelectedId(sale.id)}>{sale.number}</button></td><td>{shortDate(sale.at)}</td>
            <td>{sale.customer || 'Розничный покупатель'}</td><td>{sale.method}</td><td><strong>{money(sale.total)}</strong></td>
            <td>{sale.returnedAt ? 'Возврат' : 'Проведена'}</td>
          </tr>)}</tbody>
        </table></div>
        <footer className="table-footer">
          <span>Продаж найдено {filtered.length}</span>
          <div className="pagination"><button className="secondary-button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Назад</button><span>{currentPage} / {pageCount}</span><button className="secondary-button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>Далее</button></div>
        </footer>
      </> : <div className="empty-state">{sales.length ? 'Продажи не найдены.' : 'Здесь появятся продажи, оформленные в ReMobile.'}</div>}
    </section>
    {creating && <NewSale parts={parts} accounts={accounts.filter(account => !account.archived)} onSale={onSale} onClose={() => setCreating(false)} />}
    {selected && <SaleDetails key={selected.id} sale={selected} account={accounts.find(account => account.id === selected.accountId)} onReturn={onReturn} onClose={() => setSelectedId('')} />}
  </>
}

function NewSale({ parts, accounts, onSale, onClose }: Pick<Props, 'parts' | 'accounts' | 'onSale'> & { onClose: () => void }) {
  const [lines, setLines] = useState<SaleInput['lines']>([])
  const [query, setQuery] = useState('')
  const [customer, setCustomer] = useState('')
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '')
  const [method, setMethod] = useState<PaymentMethod>('Наличными')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const [id] = useState(() => crypto.randomUUID())
  const available = useMemo(() => parts.filter(part => part.stock > 0), [parts])
  const match = useMemo(() => query.trim() ? fuzzyFilter(available, query, part => `${part.code} ${part.name} ${part.models.join(' ')}`).slice(0, 8) : [], [available, query])
  const partsById = useMemo(() => new Map(parts.map(part => [part.id, part])), [parts])
  const total = lines.reduce((sum, line) => sum + Math.round(line.price * 100) * line.quantity, 0) / 100

  function add(part: Part) {
    const line = lines.find(item => item.partId === part.id)
    if (line && line.quantity >= part.stock) { setError(`Доступно ${part.stock} шт.`); return }
    setLines(line ? lines.map(item => item === line ? { ...item, quantity: item.quantity + 1 } : item) : [
      ...lines, { partId: part.id, quantity: 1, price: part.retailPrice },
    ])
    setError('')
    setQuery('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    busy.current = true
    setSaving(true)
    const result = await onSale({ id, customer, accountId, method, lines })
    busy.current = false
    setSaving(false)
    if (result) setError(result)
    else onClose()
  }

  return <Modal title="Новая продажа" wide onClose={() => { if (!busy.current) onClose() }}>
    <form className="form-content sale-form" onSubmit={event => void submit(event)}>
      <label>Товар со склада<input autoFocus value={query} placeholder="Название, модель или артикул" onChange={event => setQuery(event.target.value)} /></label>
      {query.trim() && <div className="picker-results sale-results">{match.length ? match.map(part => <button type="button" key={part.id} onClick={() => add(part)}>
        <span><strong>{part.name}</strong><small>{part.code} · {part.stock} шт.</small></span><b>{money(part.retailPrice)}</b>
      </button>) : <div className="empty-state">Товар с доступным остатком не найден.</div>}</div>}
      {lines.map(line => {
        const part = partsById.get(line.partId)
        return <div className="sale-line" key={line.partId}>
          <span><strong>{part?.name ?? line.partId}</strong><small>Доступно {part?.stock ?? 0} шт.</small></span>
          <label>Количество<input type="number" min="1" max={part?.stock ?? 0} step="1" required value={line.quantity || ''} onChange={event => setLines(items => items.map(item => item === line ? { ...item, quantity: Number(event.target.value) } : item))} /></label>
          <label>Цена за шт., ₽<input type="number" min="0.01" step="0.01" required value={line.price || ''} onChange={event => setLines(items => items.map(item => item === line ? { ...item, price: Number(event.target.value) } : item))} /></label>
          <button type="button" aria-label={`Убрать ${part?.name ?? 'товар'}`} className="icon-button" onClick={() => setLines(items => items.filter(item => item !== line))}><Trash2 size={16} /></button>
        </div>
      })}
      <div className="form-grid two">
        <label>Покупатель<input value={customer} placeholder="По желанию" onChange={event => setCustomer(event.target.value)} /></label>
        <label>Касса<select required value={accountId} onChange={event => setAccountId(event.target.value)}>{!accounts.length && <option value="">Нет действующих касс</option>}{accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
        <label>Оплата<select value={method} onChange={event => setMethod(event.target.value as PaymentMethod)}><option>Наличными</option><option>Безналом</option></select></label>
      </div>
      {error && <p className="supplier-search-status error" role="alert">{error}</p>}
      <footer className="sale-actions"><strong>Итого {money(total)}</strong><button className="primary-button" disabled={saving || !lines.length || !accountId} type="submit">{saving ? 'Сохранение…' : 'Провести продажу'}</button></footer>
    </form>
  </Modal>
}

function SaleDetails({ sale, account, onReturn, onClose }: { sale: Sale; account?: CashAccount; onReturn: Props['onReturn']; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  async function refund() {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    const result = await onReturn(sale.id)
    busy.current = false
    setSaving(false)
    setError(result)
    if (!result) setConfirming(false)
  }

  return <Modal wide title={`Продажа ${sale.number}`} onClose={() => { if (!busy.current) onClose() }}>
    <div className="form-content sale-form">
      <p>{shortDate(sale.at)} · {sale.customer || 'Розничный покупатель'} · {account?.name ?? 'Касса'} · {sale.method}</p>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Товар</th><th>Количество</th><th>Цена</th></tr></thead>
        <tbody>{sale.lines.map((line, index) => <tr key={`${line.partId}-${index}`}><td>{line.name}<small>{line.code}</small></td><td>{line.quantity}</td><td>{money(line.price)}</td></tr>)}</tbody>
      </table></div>
      {confirming && !sale.returnedAt && <p>Товары вернутся на склад. Из кассы будет списано {money(sale.total)}.</p>}
      {error && <p className="supplier-search-status error" role="alert">{error}</p>}
      <footer className="sale-actions"><strong>{sale.returnedAt && !saving ? `Возврат ${shortDate(sale.returnedAt)} · ` : ''}{money(sale.total)}</strong>
        {(!sale.returnedAt || saving) && (confirming
          ? <div className="page-actions"><button className="secondary-button" disabled={saving} onClick={() => setConfirming(false)}>Отмена</button><button className="primary-button" disabled={saving} onClick={() => void refund()}>Подтвердить возврат</button></div>
          : <button className="secondary-button" onClick={() => setConfirming(true)}>Полный возврат</button>)}
      </footer>
    </div>
  </Modal>
}
