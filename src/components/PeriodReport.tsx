import { useMemo, useState } from 'react'
import { ArrowDownToLine } from 'lucide-react'
import type { CashTransaction, RepairOrder } from '../types'
import { orderTotals } from '../lib/domain'
import { orderMoney } from '../lib/orderClosure'

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' })
export function reportDay(value?: string) {
  if (!value) return ''
  const at = Date.parse(value)
  return Number.isFinite(at) ? calendar.format(at) : ''
}
const dateName = (value: string) => value.split('-').reverse().join('.')
const monthLabel = (value: string) => new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T12:00:00Z`))
const monthEnd = (value: string) => {
  if (!/^\d{4}-\d{2}$/.test(value)) return ''
  const [year, month] = value.split('-').map(Number)
  return `${value}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`
}
const empty = () => ({ accepted: 0, issued: 0, unrepaired: 0, repairTotal: 0, repairCost: 0, received: 0, spent: 0, refunds: 0, operations: 0 })
type ReportRow = ReturnType<typeof empty>
type Range = 'current' | 'month' | 'year' | 'custom'

export function PeriodReport({ orders, transactions, ready, details = false, onExport }: {
  orders: RepairOrder[]
  transactions: CashTransaction[]
  ready: boolean
  details?: boolean
  onExport?: (name: string, rows: (string | number)[][]) => void
}) {
  const month = reportDay(new Date().toISOString()).slice(0, 7)
  const [period, setPeriod] = useState<Range>('current')
  const [chosenMonth, setChosenMonth] = useState(month)
  const [customFrom, setCustomFrom] = useState(`${month}-01`)
  const [customTo, setCustomTo] = useState(monthEnd(month))
  const [year, monthIndex] = month.split('-').map(Number)
  const previousYear = new Date(Date.UTC(year, monthIndex - 12, 1)).toISOString().slice(0, 10)
  const from = period === 'custom' ? customFrom : period === 'year' ? previousYear : period === 'month' ? chosenMonth && `${chosenMonth}-01` : `${month}-01`
  const to = period === 'custom' ? customTo : monthEnd(period === 'month' ? chosenMonth : month)
  const valid = Boolean(from && to && from <= to)
  const groupMonthly = period === 'year' || from.slice(0, 7) !== to.slice(0, 7)
  const { totals, rows } = useMemo(() => {
    const totals = empty()
    const buckets = new Map<string, ReportRow>()
    function add(date: string, change: (row: ReportRow) => void) {
      if (!valid || date < from || date > to) return
      const key = groupMonthly ? date.slice(0, 7) : date
      const row = buckets.get(key) ?? empty()
      change(row)
      change(totals)
      buckets.set(key, row)
    }
    if (ready) {
      for (const order of orders) {
        add(reportDay(order.createdAt), row => row.accepted++)
        if (order.status === 'Выдан') {
          add(reportDay(order.issuedAt || order.readyAt || order.createdAt), row => {
            const value = orderTotals(order)
            row.issued++
            row.repairTotal += value.total
            row.repairCost += value.cost
          })
        }
        if (order.status === 'Без ремонта') add(reportDay(order.returnedAt || order.createdAt), row => row.unrepaired++)
      }
      for (const item of transactions) {
        if (!item.amount || item.transferId || /^Перемещение денег (?:из|в)/i.test(item.category)) continue
        add(reportDay(item.at), row => {
          row.operations++
          row.received += Math.max(0, item.amount)
          row.spent += Math.max(0, -item.amount)
          if (item.amount < 0 && /возврат/i.test(item.category)) row.refunds -= item.amount
        })
      }
    }
    return { totals, rows: [...buckets.entries()].sort(([a], [b]) => b.localeCompare(a)) }
  }, [orders, transactions, ready, valid, from, to, groupMonthly])
  const metrics = [
    ['Принято', String(totals.accepted)],
    ['Выдано', String(totals.issued)],
    ['Возвраты без ремонта', String(totals.unrepaired)],
    ['Поступления', orderMoney(totals.received)],
    ['Списания', orderMoney(totals.spent)],
    ['Денежный поток', orderMoney(totals.received - totals.spent)],
  ]
  const headers = [groupMonthly ? 'Месяц' : 'Дата', 'Принято', 'Выдано', 'Без ремонта', 'Поступления', 'Списания', 'Возвраты средств', 'Поток', 'Операции', 'Выданные ремонты', 'Себестоимость']

  return <section className="panel period-report">
    <header className="panel-header">
      <div><h2>{details ? 'Статистика заказов и финансов' : 'Статистика'}</h2>{valid && <p>{dateName(from)} – {dateName(to)}</p>}</div>
      <div className="period-filters">
        <label>Период<select value={period} onChange={event => setPeriod(event.target.value as Range)}>
          <option value="current">Текущий месяц</option><option value="month">Выбрать месяц</option>
          <option value="year">Последние 12 месяцев</option><option value="custom">Свой период</option>
        </select></label>
        {period === 'month' && <label>Месяц<input type="month" value={chosenMonth} onChange={event => setChosenMonth(event.target.value)} /></label>}
        {period === 'custom' && <>
          <label>С даты<input type="date" value={customFrom} onChange={event => setCustomFrom(event.target.value)} /></label>
          <label>По дату<input type="date" min={customFrom} value={customTo} onChange={event => setCustomTo(event.target.value)} /></label>
        </>}
      </div>
    </header>
    {ready && valid ? <div className="period-metrics">{metrics.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div> :
      <p className="workspace-status" role="status">{valid ? 'Загружаются данные для статистики…' : 'Укажите корректный период.'}</p>}
    {details && ready && valid && <>
      <div className="period-breakdown-heading"><span>Выданные ремонты {orderMoney(totals.repairTotal)} · Себестоимость {orderMoney(totals.repairCost)} · Валовая прибыль {orderMoney(totals.repairTotal - totals.repairCost)}</span>
        {onExport && <button type="button" className="secondary-button" disabled={!rows.length} onClick={() => onExport('remobile-statistics.csv', [headers, ...rows.map(([day, row]) => [day, row.accepted, row.issued, row.unrepaired, row.received, row.spent, row.refunds, row.received - row.spent, row.operations, row.repairTotal, row.repairCost])])}><ArrowDownToLine size={15} />Экспорт</button>}
      </div>
      {rows.length ? <div className="table-wrap"><table className="data-table period-table">
        <thead><tr>{headers.map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(([day, row]) => <tr key={day}>
          <th scope="row">{groupMonthly ? monthLabel(day) : dateName(day)}</th><td>{row.accepted}</td><td>{row.issued}</td><td>{row.unrepaired}</td>
          <td>{orderMoney(row.received)}</td><td>{orderMoney(row.spent)}</td><td>{orderMoney(row.refunds)}</td><td>{orderMoney(row.received - row.spent)}</td>
          <td>{row.operations}</td><td>{orderMoney(row.repairTotal)}</td><td>{orderMoney(row.repairCost)}</td>
        </tr>)}</tbody>
      </table></div> : <p className="empty-state">За выбранный период операций и заказов нет.</p>}
    </>}
  </section>
}
