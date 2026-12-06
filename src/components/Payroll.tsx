import { useMemo, useState } from 'react'
import { ArrowDownToLine, BadgeRussianRuble, ChevronRight } from 'lucide-react'
import { employees } from '../data'
import { orderTotals } from '../lib/domain'
import { money, shortDate } from '../lib/search'
import type { CashAccount, CashTransaction, Employee, PaymentMethod, RepairOrder } from '../types'
import { Modal } from './Modal'
import { Select } from './Select'

const today = () => {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const orderDay = (order: RepairOrder) => (order.issuedAt || order.readyAt || order.createdAt).slice(0, 10)

export interface SalaryPayment {
  employee: Employee
  day: string
  amount: number
  accountId: string
  method: PaymentMethod
}

export function Payroll({ orders, accounts, transactions, onPay, onOpenOrder, onExport }: {
  orders: RepairOrder[]
  accounts: CashAccount[]
  transactions: CashTransaction[]
  onPay: (payment: SalaryPayment) => string
  onOpenOrder: (id: string) => void
  onExport: (name: string, rows: (string | number)[][]) => void
}) {
  const [day, setDay] = useState(today)
  const [selected, setSelected] = useState<string | null>(null)
  const [payment, setPayment] = useState<{ employee: Employee; accrued: number; paid: number } | null>(null)
  const rows = useMemo(() => employees.map(employee => {
    const own = orders.filter(order => order.master === employee.name && order.status !== 'Без ремонта' && orderDay(order) === day)
    const accrued = own.reduce((sum, order) => sum + orderTotals(order).payroll, 0)
    const paid = transactions.filter(transaction => transaction.category === 'Выплата заработной платы' && transaction.employeeId === employee.id && transaction.payrollKey === day).reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0)
    return { employee, own, accrued, paid, due: Math.max(0, accrued - paid) }
  }), [orders, transactions, day])
  const selectedRow = rows.find(row => row.employee.id === selected)

  return <>
    <div className="payroll-toolbar"><label>Период<input type="date" value={day} onChange={event => setDay(event.target.value)} /></label><div><strong>Итого к выплате: {money(rows.reduce((sum, row) => sum + row.due, 0))}</strong><span>Начислено: {money(rows.reduce((sum, row) => sum + row.accrued, 0))}</span></div><button className="secondary-button" onClick={() => onExport('remobile-payroll.csv', [['Дата', 'Сотрудник', 'Заказов', 'Начислено', 'Выплачено', 'К выплате'], ...rows.map(row => [day, row.employee.name, row.own.length, row.accrued, row.paid, row.due])])}><ArrowDownToLine size={15} />Экспорт</button></div>
    <section className="payroll-table-wrap"><table className="data-table payroll-table"><thead><tr><th>Сотрудник</th><th>Заказов</th><th>Начислено</th><th>Выплачено</th><th>К выплате</th><th></th></tr></thead><tbody>{rows.map(row => <tr key={row.employee.id}><td><button className="employee-name-button" onClick={() => setSelected(selected === row.employee.id ? null : row.employee.id)}>{row.employee.name}<ChevronRight size={15} /></button></td><td>{row.own.length}</td><td>{money(row.accrued)}</td><td>{money(row.paid)}</td><td><strong>{money(row.due)}</strong></td><td><button className="primary-button" disabled={row.due <= 0} onClick={() => setPayment({ employee: row.employee, accrued: row.accrued, paid: row.paid })}><BadgeRussianRuble size={15} />Выплатить</button></td></tr>)}</tbody></table></section>
    {selectedRow && <section className="payroll-details"><header><h2>{selectedRow.employee.name}</h2><span>Начисления за {shortDate(`${day}T12:00:00`)}</span></header>{selectedRow.own.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Заказ</th><th>Устройство</th><th>Работы</th><th>Начислено</th></tr></thead><tbody>{selectedRow.own.map(order => <tr key={order.id} onClick={() => onOpenOrder(order.id)}><td>{order.number}</td><td>{order.device.brand} {order.device.model}</td><td>{order.items.filter(item => item.kind === 'work').map(item => item.name).join(', ')}</td><td>{money(orderTotals(order).payroll)}</td></tr>)}</tbody></table></div> : <div className="empty-state">За выбранный день начислений нет.</div>}</section>}
    {payment && <SalaryDialog employee={payment.employee} day={day} due={Math.max(0, payment.accrued - payment.paid)} accounts={accounts} onClose={() => setPayment(null)} onPay={input => { const error = onPay(input); if (!error) setPayment(null); return error }} />}
  </>
}

function SalaryDialog({ employee, day, due, accounts, onClose, onPay }: { employee: Employee; day: string; due: number; accounts: CashAccount[]; onClose: () => void; onPay: (payment: SalaryPayment) => string }) {
  const available = accounts.filter(account => !account.archived)
  const [amount, setAmount] = useState(due)
  const [accountId, setAccountId] = useState(available[0]?.id ?? '')
  const [method, setMethod] = useState<PaymentMethod>('Наличными')
  const [error, setError] = useState('')
  return <Modal title="Выплата заработной платы" onClose={onClose}><div className="cash-operation"><div className="salary-dialog-person"><strong>{employee.name}</strong><span>{shortDate(`${day}T12:00:00`)} · к выплате {money(due)}</span></div><label>Сумма, ₽<input autoFocus type="number" min="0.01" max={due} step="0.01" value={amount || ''} onChange={event => setAmount(Number(event.target.value))} /></label><label>Касса<Select ariaLabel="Касса выплаты" value={accountId} onChange={setAccountId} options={available.map(account => ({ value: account.id, label: account.name }))} /></label><label>Способ выплаты<Select ariaLabel="Способ выплаты" value={method} onChange={value => setMethod(value as PaymentMethod)} options={['Наличными', 'Безналом']} /></label>{error && <p className="form-error" role="alert">{error}</p>}<footer><button className="primary-button" onClick={() => { if (amount <= 0 || amount > due + 0.001) { setError('Сумма должна быть больше нуля и не превышать начисленный остаток'); return }; const result = onPay({ employee, day, amount, accountId, method }); setError(result) }}>Выплатить {money(amount)}</button><button className="secondary-button" onClick={onClose}>Отмена</button></footer></div></Modal>
}
