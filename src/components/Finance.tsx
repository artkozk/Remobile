import { useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowLeftRight, ArrowDown, ArrowUp, Home, Pencil, Plus, ReceiptText, RotateCcw, Trash2, WalletCards } from 'lucide-react'
import { employees } from '../data'
import { appendTransaction, removeTransaction, transactionId, transferMoney, updateTransaction, updateTransfer } from '../lib/finance'
import { orderTotals } from '../lib/domain'
import { fuzzyFilter, money, shortDate } from '../lib/search'
import type { CashAccount, CashState, CashTransaction, PaymentMethod, RepairOrder } from '../types'
import { Modal } from './Modal'
import { Select } from './Select'

const methods: PaymentMethod[] = ['Наличными', 'Безналом']
const withdrawalTypes = ['Выдача денежных средств из кассы работнику', 'Выдача денежных средств из кассы учредителю', 'Инкассация', 'Оплата за товар поставщику', 'Прочее']
const depositTypes = ['Взнос денежных средств учредителем', 'Возврат от поставщика', 'Прочее']
const cashMoney = (value: number) => `${value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽`
const toDateTimeInput = (value?: string) => {
  const date = value ? new Date(value) : new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

type OperationKind = 'withdraw' | 'deposit' | 'transfer'
type OperationRequest = { kind: OperationKind; accountId: string; transaction?: CashTransaction }

export function Finance({ state, orders, onChange, onOpenOrder, onNotify, onExport }: {
  state: CashState
  orders: RepairOrder[]
  onChange: (state: CashState) => void
  onOpenOrder: (id: string) => void
  onNotify: (message: string) => void
  onExport: (name: string, rows: (string | number)[][]) => void
}) {
  const [tab, setTab] = useState<'cash' | 'transactions' | 'report'>('cash')
  const [dialog, setDialog] = useState<OperationRequest | null>(null)
  const [deleting, setDeleting] = useState<CashTransaction | null>(null)
  const [accountEditor, setAccountEditor] = useState<{ account?: CashAccount } | null>(null)
  const [showArchive, setShowArchive] = useState(false)
  const [query, setQuery] = useState('')
  const [accountFilter, setAccountFilter] = useState('Все')
  const [methodFilter, setMethodFilter] = useState('Все')
  const [categoryFilter, setCategoryFilter] = useState('Все')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const accounts = state.accounts.filter(account => account.archived === showArchive)
  const activeAccounts = state.accounts.filter(account => !account.archived)
  const transactions = useMemo(() => {
    const rows = state.transactions.filter(transaction => {
      const day = transaction.at.slice(0, 10)
      return (accountFilter === 'Все' || transaction.accountId === accountFilter)
        && (methodFilter === 'Все' || transaction.method === methodFilter)
        && (categoryFilter === 'Все' || transaction.category === categoryFilter)
        && (!from || day >= from) && (!to || day <= to)
    })
    return fuzzyFilter(rows, query, transaction => {
      const account = state.accounts.find(item => item.id === transaction.accountId)
      return `${transaction.document} ${transaction.category} ${transaction.employeeName ?? ''} ${transaction.recipient ?? ''} ${transaction.comment ?? ''} ${account?.name ?? ''}`
    })
  }, [state, query, accountFilter, methodFilter, categoryFilter, from, to])
  const pages = Math.max(1, Math.ceil(transactions.length / 50))
  const currentPage = Math.min(page, pages)
  const visibleTransactions = transactions.slice((currentPage - 1) * 50, currentPage * 50)
  const orderReport = useMemo(() => orders.slice(0, 100), [orders])
  const totals = useMemo(() => orders.reduce((result, order) => {
    const value = orderTotals(order)
    result.revenue += value.total
    result.cost += value.cost
    if (order.status === 'Выдан') result.paid += value.total
    return result
  }, { revenue: 0, cost: 0, paid: 0 }), [orders])
  const filtersActive = Boolean(query || from || to || accountFilter !== 'Все' || methodFilter !== 'Все' || categoryFilter !== 'Все')

  const openOperation = (kind: OperationKind, accountId = activeAccounts[0]?.id ?? '') => {
    if (!activeAccounts.length) {
      onNotify('Сначала добавьте действующую кассу')
      return
    }
    setDialog({ kind, accountId })
  }
  const openEditor = (transaction: CashTransaction) => {
    const outgoing = transaction.transferId
      ? state.transactions.find(item => item.transferId === transaction.transferId && item.amount < 0) ?? transaction
      : transaction
    setDialog({
      kind: transaction.transferId ? 'transfer' : transaction.amount > 0 ? 'deposit' : 'withdraw',
      accountId: outgoing.accountId,
      transaction,
    })
  }
  const saveOperation = (next: CashState) => {
    const editing = Boolean(dialog?.transaction)
    const kind = dialog?.kind
    onChange(next)
    setDialog(null)
    onNotify(editing ? 'Операция обновлена, остатки пересчитаны' : kind === 'transfer' ? 'Перевод выполнен' : kind === 'deposit' ? 'Деньги внесены' : 'Деньги выданы')
  }
  const deleteOperation = () => {
    if (!deleting) return
    try {
      onChange(removeTransaction(state, deleting.id))
      onNotify(deleting.transferId ? 'Перевод и связанная операция удалены' : 'Операция удалена, остатки пересчитаны')
      setDeleting(null)
    } catch (cause) {
      onNotify(cause instanceof Error ? cause.message : 'Не удалось удалить операцию')
    }
  }
  const saveAccount = (name: string, cashBalance: number, bankBalance: number) => {
    if (!name.trim()) return
    if (accountEditor?.account) {
      onChange({ ...state, accounts: state.accounts.map(account => account.id === accountEditor.account?.id ? { ...account, name: name.trim(), cashBalance, bankBalance } : account) })
      onNotify('Касса обновлена')
    } else {
      onChange({ ...state, accounts: [...state.accounts, { id: transactionId(), name: name.trim(), cashBalance, bankBalance, archived: false }] })
      onNotify('Касса добавлена')
    }
    setAccountEditor(null)
  }

  return <div className="finance-workspace">
    <div className="finance-tabs">
      <button className={tab === 'cash' ? 'active' : ''} onClick={() => setTab('cash')}><WalletCards size={16} />Кассы</button>
      <button className={tab === 'transactions' ? 'active' : ''} onClick={() => setTab('transactions')}><ReceiptText size={16} />Транзакции</button>
      <button className={tab === 'report' ? 'active' : ''} onClick={() => setTab('report')}>Отчёт по заказам</button>
    </div>

    {tab === 'cash' && <>
      <div className="cash-heading-actions"><button className="secondary-button" onClick={() => setShowArchive(!showArchive)}>{showArchive ? 'Действующие кассы' : 'Архив'}</button></div>
      <div className="cash-grid">{accounts.map(account => <section className="cash-card" key={account.id}>
        <header><h2>{account.name}</h2><button className="icon-button" onClick={() => setAccountEditor({ account })} aria-label={`Изменить кассу ${account.name}`}><Pencil size={16} /></button><Home size={18} /></header>
        <dl>
          <div><dt>Денег наличными в кассе:</dt><dd>{cashMoney(account.cashBalance)}</dd></div>
          <div><dt>Денег на счёте:</dt><dd>{cashMoney(account.bankBalance)}</dd></div>
          <button onClick={() => { setAccountFilter(account.id); setTab('transactions'); setPage(1) }}><dt>Всего денег:</dt><dd>{cashMoney(account.cashBalance + account.bankBalance)}</dd></button>
        </dl>
        <div className="cash-actions">
          <button className="primary-button" disabled={showArchive} onClick={() => openOperation('withdraw', account.id)}><ArrowUp size={15} />Выдача</button>
          <button className="primary-button" disabled={showArchive} onClick={() => openOperation('deposit', account.id)}><ArrowDown size={15} />Внесение</button>
          <button className="primary-button" disabled={showArchive} onClick={() => openOperation('transfer', account.id)}><ArrowLeftRight size={15} />Перевод</button>
        </div>
        {showArchive && <button className="text-button" onClick={() => { onChange({ ...state, accounts: state.accounts.map(item => item.id === account.id ? { ...item, archived: false } : item) }); onNotify('Касса восстановлена') }}>Восстановить</button>}
      </section>)}
      {!showArchive && <button className="add-cash-card" onClick={() => setAccountEditor({})}><Plus size={18} />Добавить кассу</button>}</div>
      {!accounts.length && showArchive && <div className="empty-state">В архиве нет касс.</div>}
    </>}

    {tab === 'transactions' && <section className="transactions-panel">
      <div className="transaction-create-actions">
        <button className="secondary-button" disabled={!activeAccounts.length} onClick={() => openOperation('deposit')}><ArrowDown size={15} />Внесение</button>
        <button className="secondary-button" disabled={!activeAccounts.length} onClick={() => openOperation('withdraw')}><ArrowUp size={15} />Выдача</button>
        <button className="secondary-button" disabled={!activeAccounts.length} onClick={() => openOperation('transfer')}><ArrowLeftRight size={15} />Перевод</button>
      </div>
      <div className="transaction-filters">
        <input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Поиск…" aria-label="Поиск транзакций" />
        <Select ariaLabel="Касса транзакций" value={accountFilter} onChange={value => { setAccountFilter(value); setPage(1) }} options={[{ value: 'Все', label: 'Все кассы' }, ...state.accounts.map(account => ({ value: account.id, label: account.name }))]} />
        <Select ariaLabel="Способ оплаты" value={methodFilter} onChange={value => { setMethodFilter(value); setPage(1) }} options={['Все', ...methods]} />
        <Select ariaLabel="Статья транзакции" value={categoryFilter} onChange={value => { setCategoryFilter(value); setPage(1) }} options={['Все', ...new Set(state.transactions.map(transaction => transaction.category))]} />
        <label>От<input type="date" value={from} onChange={event => { setFrom(event.target.value); setPage(1) }} /></label>
        <label>До<input type="date" value={to} onChange={event => { setTo(event.target.value); setPage(1) }} /></label>
        <button className="secondary-button" onClick={() => onExport('remobile-transactions.csv', [['Документ', 'Дата', 'Сумма', 'Оплата', 'Статья', 'Касса', 'Остаток', 'Сотрудник', 'Получатель', 'Примечание'], ...transactions.map(transaction => [transaction.document, shortDate(transaction.at), transaction.amount, transaction.method, transaction.category, state.accounts.find(account => account.id === transaction.accountId)?.name ?? '', transaction.balanceAfter, transaction.employeeName ?? '', transaction.recipient ?? '', transaction.comment ?? ''])])}><ArrowDownToLine size={15} />Экспорт</button>
      </div>
      {filtersActive && <button className="text-button reset-transaction-filters" onClick={() => { setQuery(''); setAccountFilter('Все'); setMethodFilter('Все'); setCategoryFilter('Все'); setFrom(''); setTo(''); setPage(1) }}><RotateCcw size={14} />Сбросить фильтры</button>}
      <div className="table-wrap"><table className="data-table transaction-table">
        <thead><tr><th>Документ</th><th>Дата</th><th>Сумма</th><th>Оплата</th><th>Статья</th><th>Касса</th><th>Остаток</th><th>Сотрудник</th><th>Получатель</th><th>Примечание</th><th></th></tr></thead>
        <tbody>{visibleTransactions.map(transaction => <tr key={transaction.id} onClick={() => openEditor(transaction)} tabIndex={0} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openEditor(transaction) } }} aria-label={`Изменить операцию от ${shortDate(transaction.at)} на ${cashMoney(Math.abs(transaction.amount))}`}>
          <td>{transaction.orderId ? <button className="table-link" onClick={event => { event.stopPropagation(); onOpenOrder(transaction.orderId!) }}>{transaction.document}</button> : transaction.document || '—'}</td>
          <td>{shortDate(transaction.at)}</td>
          <td className={transaction.amount > 0 ? 'money-in' : 'money-out'}>{transaction.amount > 0 ? '+' : '−'}{cashMoney(Math.abs(transaction.amount))}</td>
          <td>{transaction.method}</td><td>{transaction.category}</td>
          <td>{state.accounts.find(account => account.id === transaction.accountId)?.name ?? '—'}</td>
          <td>{cashMoney(transaction.balanceAfter)}</td><td>{transaction.employeeName ?? '—'}</td>
          <td>{transaction.recipient ?? (transaction.relatedAccountId ? state.accounts.find(account => account.id === transaction.relatedAccountId)?.name : '') ?? '—'}</td>
          <td>{transaction.comment ?? ''}</td>
          <td><div className="transaction-row-actions">
            <button className="icon-button" aria-label={`Изменить транзакцию ${transaction.id}`} onClick={event => { event.stopPropagation(); openEditor(transaction) }}><Pencil size={15} /></button>
            <button className="icon-button danger-icon" aria-label={`Удалить транзакцию ${transaction.id}`} onClick={event => { event.stopPropagation(); setDeleting(transaction) }}><Trash2 size={15} /></button>
          </div></td>
        </tr>)}</tbody>
      </table>{!transactions.length && <div className="empty-state">Транзакции не найдены.</div>}</div>
      <footer className="table-footer transaction-footer"><span>{transactions.length} операций · поступления {cashMoney(transactions.filter(item => item.amount > 0).reduce((sum, item) => sum + item.amount, 0))} · выдачи {cashMoney(Math.abs(transactions.filter(item => item.amount < 0).reduce((sum, item) => sum + item.amount, 0)))}</span><div><button className="secondary-button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Назад</button><span>{currentPage} / {pages}</span><button className="secondary-button" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Далее</button></div></footer>
    </section>}

    {tab === 'report' && <><div className="finance-metrics"><div><span>Оплачено по выданным</span><strong>{money(totals.paid)}</strong></div><div><span>Оборот</span><strong>{money(totals.revenue)}</strong></div><div><span>Себестоимость</span><strong>{money(totals.cost)}</strong></div><div className="positive-card"><span>Валовая прибыль</span><strong>{money(totals.revenue - totals.cost)}</strong></div></div><section className="panel table-panel"><header className="panel-header"><div><h2>Последние 100 заказов</h2></div><button className="secondary-button" onClick={() => onExport('remobile-finance.csv', [['Дата', 'Заказ', 'Статус', 'Сумма', 'Себестоимость', 'Прибыль'], ...orders.map(order => [shortDate(order.createdAt), order.number, order.status, orderTotals(order).total, orderTotals(order).cost, orderTotals(order).gross])])}><ArrowDownToLine size={15} />Экспорт</button></header><div className="table-wrap"><table className="data-table"><thead><tr><th>Дата</th><th>Заказ</th><th>Клиент</th><th>Статус</th><th>Сумма</th><th>Себестоимость</th><th>Прибыль</th></tr></thead><tbody>{orderReport.map(order => { const value = orderTotals(order); return <tr key={order.id} onClick={() => onOpenOrder(order.id)}><td>{shortDate(order.createdAt)}</td><td>{order.number}</td><td>{order.customer.name}</td><td>{order.status}</td><td>{money(value.total)}</td><td>{money(value.cost)}</td><td>{money(value.gross)}</td></tr> })}</tbody></table></div></section></>}

    {dialog && <OperationDialog key={dialog.transaction?.id ?? `${dialog.kind}-${dialog.accountId}`} state={state} operation={dialog} onClose={() => setDialog(null)} onSave={saveOperation} onDelete={transaction => { setDialog(null); setDeleting(transaction) }} />}
    {deleting && <Modal title={deleting.transferId ? 'Удалить перевод' : 'Удалить операцию'} onClose={() => setDeleting(null)}><div className="cash-operation"><p>Будет удалена операция на <strong>{cashMoney(Math.abs(deleting.amount))}</strong> от {shortDate(deleting.at)}.</p>{deleting.transferId && <p className="field-hint">Обе стороны перевода будут удалены.</p>}{deleting.orderId && <p className="field-hint">Внесённая оплата в заказе {deleting.document} будет уменьшена автоматически.</p>}<p className="field-hint">Остатки этой и последующих операций будут пересчитаны.</p><footer><button className="danger-button" onClick={deleteOperation}><Trash2 size={15} />Подтвердить удаление</button><button className="secondary-button" onClick={() => setDeleting(null)}>Отмена</button></footer></div></Modal>}
    {accountEditor && <AccountDialog account={accountEditor.account} onClose={() => setAccountEditor(null)} onSave={saveAccount} onArchive={accountEditor.account ? () => { onChange({ ...state, accounts: state.accounts.map(account => account.id === accountEditor.account?.id ? { ...account, archived: true } : account) }); setAccountEditor(null); onNotify('Касса перемещена в архив') } : undefined} />}
  </div>
}

function OperationDialog({ state, operation, onClose, onSave, onDelete }: {
  state: CashState
  operation: OperationRequest
  onClose: () => void
  onSave: (state: CashState) => void
  onDelete: (transaction: CashTransaction) => void
}) {
  const editing = operation.transaction
  const pair = editing?.transferId ? state.transactions.filter(item => item.transferId === editing.transferId) : []
  const outgoing = pair.find(item => item.amount < 0)
  const incoming = pair.find(item => item.amount > 0)
  const source = operation.kind === 'transfer' ? outgoing ?? editing : editing
  const available = state.accounts.filter(account => !account.archived || account.id === source?.accountId || account.id === incoming?.accountId)
  const [amount, setAmount] = useState(Math.abs(source?.amount ?? 0))
  const [accountId, setAccountId] = useState(source?.accountId ?? operation.accountId)
  const [category, setCategory] = useState(editing?.category ?? (operation.kind === 'withdraw' ? withdrawalTypes[0] : depositTypes[0]))
  const [recipient, setRecipient] = useState(editing?.recipient ?? '')
  const [comment, setComment] = useState(source?.comment ?? '')
  const [method, setMethod] = useState<PaymentMethod>(source?.method ?? 'Наличными')
  const [toAccountId, setToAccountId] = useState(incoming?.accountId ?? available.find(item => item.id !== operation.accountId)?.id ?? operation.accountId)
  const [toMethod, setToMethod] = useState<PaymentMethod>(incoming?.method ?? 'Безналом')
  const [at, setAt] = useState(toDateTimeInput(source?.at))
  const [error, setError] = useState('')
  const account = state.accounts.find(item => item.id === accountId)
  const title = operation.kind === 'transfer' ? 'Перевод' : operation.kind === 'deposit' ? 'Внесение' : 'Выдача'
  const linkedOrder = Boolean(editing?.orderId)
  const linkedPayroll = editing?.category === 'Выплата заработной платы'
  const categoryOptions = [...(operation.kind === 'withdraw' ? withdrawalTypes : depositTypes)]
  if (!categoryOptions.includes(category)) categoryOptions.push(category)

  const submit = () => {
    try {
      if (!Number.isFinite(amount) || amount <= 0) throw new Error('Введите сумму больше нуля')
      if (!accountId) throw new Error('Выберите кассу')
      if (operation.kind === 'withdraw' && category === withdrawalTypes[0] && !recipient) throw new Error('Выберите сотрудника')
      const isoDate = new Date(at).toISOString()
      if (operation.kind === 'transfer') {
        const input = { fromAccountId: accountId, toAccountId, fromMethod: method, toMethod, amount, at: isoDate, comment }
        onSave(editing ? updateTransfer(state, editing.id, input) : transferMoney(state, input))
        return
      }
      const employee = employees.find(item => item.name === recipient)
      const input = {
        at: isoDate,
        accountId,
        amount: operation.kind === 'deposit' ? amount : -amount,
        method,
        category,
        recipient: recipient || undefined,
        employeeId: linkedPayroll ? editing?.employeeId : category === withdrawalTypes[0] ? employee?.id : undefined,
        employeeName: linkedPayroll ? editing?.employeeName : category === withdrawalTypes[0] ? recipient || undefined : undefined,
        comment,
      }
      if (editing) onSave(updateTransaction(state, editing.id, input))
      else onSave(appendTransaction(state, { id: transactionId(), document: '', ...input }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось выполнить операцию')
    }
  }

  return <Modal title={editing ? `Изменить: ${title.toLowerCase()}` : title} onClose={onClose}><div className="cash-operation">
    {account && <div className="cash-operation-balances"><span>Наличными: <b>{cashMoney(account.cashBalance)}</b></span><span>На счёте: <b>{cashMoney(account.bankBalance)}</b></span></div>}
    {linkedOrder && <p className="field-hint">Операция связана с заказом {editing?.document}. При изменении суммы оплата заказа обновится автоматически.</p>}
    {linkedPayroll && <p className="field-hint">Выплата связана с зарплатной ведомостью. После удаления сумма снова появится к выплате.</p>}
    <label>Дата и время<input type="datetime-local" value={at} onChange={event => setAt(event.target.value)} /></label>
    <label>Касса<Select ariaLabel="Касса операции" value={accountId} onChange={setAccountId} options={available.map(item => ({ value: item.id, label: item.name }))} /></label>
    <label>Сумма, ₽<input autoFocus type="number" min="0.01" step="0.01" value={amount || ''} onChange={event => setAmount(Number(event.target.value))} /></label>
    {operation.kind !== 'transfer' && <>
      <label>Тип операции<Select ariaLabel="Тип операции" value={category} onChange={setCategory} options={categoryOptions} disabled={linkedOrder || linkedPayroll} /></label>
      <label>Получатель{operation.kind === 'withdraw' && category === withdrawalTypes[0]
        ? <Select ariaLabel="Получатель" value={recipient} onChange={setRecipient} options={[{ value: '', label: 'Выберите получателя' }, ...employees.map(employee => employee.name)]} disabled={linkedPayroll} />
        : <input value={recipient} onChange={event => setRecipient(event.target.value)} disabled={linkedPayroll} />}</label>
    </>}
    {operation.kind === 'transfer' && <>
      <label>В кассу<Select ariaLabel="Касса получатель" value={toAccountId} onChange={setToAccountId} options={available.map(item => ({ value: item.id, label: item.name }))} /></label>
      <label>Способ зачисления<Select ariaLabel="Способ зачисления" value={toMethod} onChange={value => setToMethod(value as PaymentMethod)} options={methods} /></label>
    </>}
    <label>Способ {operation.kind === 'transfer' ? 'списания' : 'оплаты'}<Select ariaLabel="Способ оплаты операции" value={method} onChange={value => setMethod(value as PaymentMethod)} options={methods} /></label>
    <label>Примечание<textarea value={comment} onChange={event => setComment(event.target.value)} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <footer>
      <button className="primary-button" onClick={submit}>{editing ? 'Сохранить изменения' : title}</button>
      {editing && <button className="danger-button" onClick={() => onDelete(editing)}><Trash2 size={15} />Удалить</button>}
      <button className="secondary-button" onClick={onClose}>Закрыть</button>
    </footer>
  </div></Modal>
}

function AccountDialog({ account, onClose, onSave, onArchive }: { account?: CashAccount; onClose: () => void; onSave: (name: string, cash: number, bank: number) => void; onArchive?: () => void }) {
  const [name, setName] = useState(account?.name ?? '')
  const [cash, setCash] = useState(account?.cashBalance ?? 0)
  const [bank, setBank] = useState(account?.bankBalance ?? 0)
  const [error, setError] = useState('')
  return <Modal title={account ? 'Изменить кассу' : 'Добавить кассу'} onClose={onClose}><div className="cash-operation">
    <label>Название<input autoFocus value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Остаток наличных, ₽<input type="number" step="0.01" value={cash} onChange={event => setCash(Number(event.target.value))} disabled={Boolean(account && account.cashBalance !== 0)} /></label>
    <label>Остаток на счёте, ₽<input type="number" step="0.01" value={bank} onChange={event => setBank(Number(event.target.value))} disabled={Boolean(account && account.bankBalance !== 0)} /></label>
    {account && <p className="field-hint">Ненулевые остатки меняются только операциями, чтобы сохранить точность журнала.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <footer><button className="primary-button" onClick={() => { if (!name.trim()) { setError('Введите название кассы'); return }; onSave(name, cash, bank) }}>Сохранить</button>{onArchive && <button className="secondary-button" onClick={onArchive}>В архив</button>}<button className="secondary-button" onClick={onClose}>Закрыть</button></footer>
  </div></Modal>
}
