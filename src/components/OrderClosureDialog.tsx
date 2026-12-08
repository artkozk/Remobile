import { useRef, useState, type FormEvent } from 'react'
import type { CashAccount, CashTransaction, PaymentMethod, RepairOrder } from '../types'
import { orderTotals } from '../lib/domain'
import { orderMoney, roundMoney, type OrderAction, type Tender } from '../lib/orderClosure'
import type { DocumentType } from './PrintDocument'

export type ClosureMode = 'issue' | 'return' | 'refund'
const titles = { issue: 'Выдача заказа', return: 'Возврат без ремонта', refund: 'Возврат средств' }
const buttons = { issue: 'Подтвердить выдачу', return: 'Подтвердить возврат устройства', refund: 'Провести возврат' }
const issueDocuments: DocumentType[] = ['Акт выполненных работ', 'Гарантийный талон', 'Товарный чек']

export function OrderClosureDialog({ mode, order, accounts, recentPayment, onClose, onSubmit }: {
  mode: ClosureMode
  order: RepairOrder
  accounts: CashAccount[]
  recentPayment?: Pick<CashTransaction, 'accountId' | 'method'>
  onClose: () => void
  onSubmit: (order: RepairOrder, action: OrderAction, documents: DocumentType[]) => Promise<string>
}) {
  const available = accounts.filter(account => !account.archived)
  const firstAccount = available.find(account => account.id === recentPayment?.accountId)?.id ?? available[0]?.id ?? ''
  const totals = orderTotals(order)
  const balance = Math.max(0, roundMoney(totals.balance))
  const paid = Math.max(0, roundMoney(order.prepayment))
  const [paymentType, setPaymentType] = useState<PaymentMethod | 'Смешанная'>(recentPayment?.method ?? 'Наличными')
  const [amount, setAmount] = useState(mode === 'issue' ? balance : paid)
  const [card, setCard] = useState(0)
  const [received, setReceived] = useState('')
  const [account, setAccount] = useState(firstAccount)
  const [cardAccount, setCardAccount] = useState(firstAccount)
  const [allowCredit, setAllowCredit] = useState(false)
  const [completed, setCompleted] = useState(order.status === 'Готов')
  const [reason, setReason] = useState('')
  const [documents, setDocuments] = useState<DocumentType[]>(mode === 'issue' ? issueDocuments.slice(0, 2) : mode === 'return' ? ['Отказной лист'] : [])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const issuing = mode === 'issue'
  const cashAmount = paymentType === 'Безналом' ? 0 : amount
  const cardAmount = paymentType === 'Безналом' ? amount : paymentType === 'Смешанная' ? card : 0
  const change = Math.max(0, roundMoney(Number(received || cashAmount) - cashAmount))
  const debt = Math.max(0, roundMoney(balance - cashAmount - cardAmount))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (pending.current) return
    const payment: Tender = { accountId: account, method: paymentType === 'Безналом' ? 'Безналом' : 'Наличными', amount }
    const payments: Tender[] = [
      { accountId: account, method: 'Наличными', amount: cashAmount },
      { accountId: paymentType === 'Смешанная' ? cardAccount : account, method: 'Безналом', amount: cardAmount },
    ]
    let action: OrderAction = { kind: 'refund', payment, reason }
    if (issuing) action = { kind: 'issue', payments: payments.filter(item => item.amount !== 0), completed, onCredit: allowCredit, receivedCash: Number(received || cashAmount) }
    if (mode === 'return') action = { kind: 'return', reason, refund: amount ? payment : undefined }
    pending.current = true
    setSaving(true)
    setError(await onSubmit(order, action, documents))
    pending.current = false
    setSaving(false)
  }

  const close = () => { if (!pending.current) onClose() }
  const accountsSelect = (id: string, setId: (id: string) => void) => <select value={id} onChange={event => setId(event.target.value)} required>
    {!available.length && <option value="">Нет действующих касс</option>}
    {available.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select>
  const toggleDocument = (type: DocumentType) => setDocuments(current => current.includes(type) ? current.filter(item => item !== type) : [...current, type])
  const moneyInput = (value: number, max: number, update: (value: number) => void) =>
    <input type="number" min="0" max={max} step=".01" value={value} onChange={event => update(Number(event.target.value))} />

  return <div className="inner-overlay" onMouseDown={event => event.target === event.currentTarget && close()} onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); close() }
  }}>
    <section className="order-payment-dialog order-closure-dialog" role="dialog" aria-modal="true" aria-label={titles[mode]}>
      <header><div><h3>{titles[mode]}</h3><small>{order.number} · {order.device.brand} {order.device.model}</small></div><button type="button" className="icon-button" onClick={close} aria-label="Закрыть операцию">×</button></header>
      <form className="cash-operation" onSubmit={submit}>
        <dl className="closure-summary">
          {issuing && <div><dt>Стоимость</dt><dd>{orderMoney(totals.total)}</dd></div>}
          <div><dt>{issuing ? 'Уже оплачено' : 'Доступно к возврату'}</dt><dd>{orderMoney(paid)}</dd></div>
          {issuing && <div><dt>Остаток к оплате</dt><dd>{orderMoney(balance)}</dd></div>}
        </dl>
        {issuing && order.status !== 'Готов' && <label className="closure-check"><input type="checkbox" checked={completed} onChange={event => setCompleted(event.target.checked)} required /> Ремонт завершён, устройство готово к выдаче</label>}
        {!issuing && <label>Причина возврата<textarea autoFocus required value={reason} onChange={event => setReason(event.target.value)} /></label>}
        {!issuing && paid > 0 && <label>Сумма возврата, ₽{moneyInput(amount, paid, setAmount)}</label>}
        {(issuing ? balance > 0 : amount > 0) && <label>{issuing ? 'Способ расчёта' : 'Способ возврата'}
          <select value={paymentType} onChange={event => {
            const value = event.target.value as PaymentMethod | 'Смешанная'
            setPaymentType(value); setReceived(''); setCard(value === 'Смешанная' ? roundMoney(balance - amount) : 0)
          }}><option>Наличными</option><option>Безналом</option>{issuing && <option>Смешанная</option>}</select></label>}
        {issuing && balance > 0 && <>
          <div className="closure-fields">
            <label>{paymentType === 'Безналом' ? 'Безналом, ₽' : 'Наличными, ₽'}{moneyInput(amount, balance, value => {
              setAmount(value)
              if (paymentType === 'Смешанная' && !allowCredit) setCard(Math.max(0, roundMoney(balance - value)))
            })}</label>
            {paymentType === 'Смешанная' && <label>Безналом, ₽{moneyInput(card, balance, value => {
              setCard(value)
              if (!allowCredit) setAmount(Math.max(0, roundMoney(balance - value)))
            })}</label>}
          </div>
          {(amount > 0 || cardAmount > 0) && <div className="closure-fields">
            {amount > 0 && <label>{paymentType === 'Смешанная' ? 'Касса для наличных' : 'Касса'}{accountsSelect(account, setAccount)}</label>}
            {paymentType === 'Смешанная' && cardAmount > 0 && <label>Касса для безнала{accountsSelect(cardAccount, setCardAccount)}</label>}
          </div>}
          {cashAmount > 0 && <div className="closure-fields">
            <label>Получено наличными, ₽<input type="number" min={cashAmount} step=".01" value={received} placeholder={String(cashAmount)} onChange={event => setReceived(event.target.value)} /></label>
            <label>Сдача<strong className="closure-change">{orderMoney(change)}</strong></label>
          </div>}
          <label className="closure-check"><input type="checkbox" checked={allowCredit} onChange={event => setAllowCredit(event.target.checked)} /> Выдать с долгом{debt ? ` ${orderMoney(debt)}` : ''}</label>
        </>}
        {!issuing && amount > 0 && <label>Касса возврата{accountsSelect(account, setAccount)}</label>}
        {mode === 'return' && paid > amount && <p className="closure-note">Будет удержано за диагностику {orderMoney(roundMoney(paid - amount))}</p>}
        {mode === 'return' && order.items.some(item => item.kind === 'part' && item.source === 'stock') && <p className="closure-note">Запчасти из заказа вернутся на склад.</p>}
        {mode !== 'refund' && <fieldset className="closure-documents"><legend>Открыть для печати после сохранения</legend>
          {(issuing ? issueDocuments : ['Отказной лист'] as DocumentType[]).map(type => <label className="closure-check" key={type}><input type="checkbox" checked={documents.includes(type)} onChange={() => toggleDocument(type)} />{type}</label>)}
        </fieldset>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Сохраняем…' : buttons[mode]}</button><button type="button" className="secondary-button" disabled={saving} onClick={close}>Отмена</button></footer>
      </form>
    </section>
  </div>
}
