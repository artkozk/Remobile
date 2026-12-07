import type { CashAccount, CashState, CashTransaction, PaymentMethod } from '../types'

export const transactionId = () => `T${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase()
export const accountBalance = (account: CashAccount, method: PaymentMethod) => method === 'Наличными' ? account.cashBalance : account.bankBalance

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
const balanceKey = (accountId: string, method: PaymentMethod) => `${accountId}:${method}`

function validateTransaction(input: Omit<CashTransaction, 'balanceAfter'>) {
  if (!Number.isFinite(input.amount) || input.amount === 0) throw new Error('Сумма должна отличаться от нуля')
  if (!Number.isFinite(Date.parse(input.at))) throw new Error('Укажите корректную дату операции')
}

/**
 * Пересчитывает весь журнал от начальных остатков. Начальный остаток — это
 * текущий остаток до изменения за вычетом уже проведённых операций.
 */
export function recalculateCashState(state: CashState, nextTransactions: Omit<CashTransaction, 'balanceAfter'>[]): CashState {
  const balances = new Map<string, number>()
  for (const account of state.accounts) {
    balances.set(balanceKey(account.id, 'Наличными'), account.cashBalance)
    balances.set(balanceKey(account.id, 'Безналом'), account.bankBalance)
  }
  for (const transaction of state.transactions) {
    const key = balanceKey(transaction.accountId, transaction.method)
    if (balances.has(key)) balances.set(key, round((balances.get(key) ?? 0) - transaction.amount))
  }

  const chronological = nextTransactions.map((transaction, index) => ({ transaction, index }))
    .sort((a, b) => Date.parse(a.transaction.at) - Date.parse(b.transaction.at) || b.index - a.index)
  const calculated = chronological.map(({ transaction }) => {
    validateTransaction(transaction)
    const key = balanceKey(transaction.accountId, transaction.method)
    if (!state.accounts.some(account => account.id === transaction.accountId)) throw new Error('Касса не найдена')
    const balanceAfter = round((balances.get(key) ?? 0) + transaction.amount)
    balances.set(key, balanceAfter)
    return { ...transaction, amount: round(transaction.amount), balanceAfter }
  }).reverse()

  return {
    accounts: state.accounts.map(account => ({
      ...account,
      cashBalance: round(balances.get(balanceKey(account.id, 'Наличными')) ?? account.cashBalance),
      bankBalance: round(balances.get(balanceKey(account.id, 'Безналом')) ?? account.bankBalance),
    })),
    transactions: calculated,
  }
}

export function appendTransaction(state: CashState, input: Omit<CashTransaction, 'balanceAfter'>): CashState {
  validateTransaction(input)
  return recalculateCashState(state, [{ ...input, amount: round(input.amount) }, ...state.transactions])
}

export function updateTransaction(state: CashState, id: string, patch: Partial<Omit<CashTransaction, 'id' | 'balanceAfter'>>): CashState {
  const current = state.transactions.find(transaction => transaction.id === id)
  if (!current) throw new Error('Операция не найдена')
  if (current.transferId) throw new Error('Перевод изменяется как связанная пара операций')
  const updated = { ...current, ...patch, id: current.id }
  validateTransaction(updated)
  return recalculateCashState(state, state.transactions.map(transaction => transaction.id === id ? updated : transaction))
}

export interface TransferInput {
  fromAccountId: string
  toAccountId: string
  fromMethod: PaymentMethod
  toMethod: PaymentMethod
  amount: number
  at: string
  comment?: string
}

function validateTransfer(input: TransferInput) {
  if (input.fromAccountId === input.toAccountId && input.fromMethod === input.toMethod) throw new Error('Выберите другую кассу или способ оплаты')
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Введите сумму больше нуля')
  if (!Number.isFinite(Date.parse(input.at))) throw new Error('Укажите корректную дату перевода')
}

export function transferMoney(state: CashState, input: TransferInput): CashState {
  validateTransfer(input)
  const transferId = transactionId()
  const outgoing: Omit<CashTransaction, 'balanceAfter'> = {
    id: transactionId(), document: '', at: input.at, accountId: input.fromAccountId, amount: -round(input.amount),
    method: input.fromMethod, category: 'Перемещение денег из кассы', relatedAccountId: input.toAccountId, transferId, comment: input.comment,
  }
  const incoming: Omit<CashTransaction, 'balanceAfter'> = {
    id: transactionId(), document: '', at: input.at, accountId: input.toAccountId, amount: round(input.amount),
    method: input.toMethod, category: 'Перемещение денег в кассу', relatedAccountId: input.fromAccountId, transferId, comment: input.comment,
  }
  return recalculateCashState(state, [incoming, outgoing, ...state.transactions])
}

export function updateTransfer(state: CashState, id: string, input: TransferInput): CashState {
  validateTransfer(input)
  const selected = state.transactions.find(transaction => transaction.id === id)
  if (!selected?.transferId) throw new Error('Связанный перевод не найден')
  const pair = state.transactions.filter(transaction => transaction.transferId === selected.transferId)
  const outgoing = pair.find(transaction => transaction.amount < 0)
  const incoming = pair.find(transaction => transaction.amount > 0)
  if (!outgoing || !incoming || pair.length !== 2) throw new Error('Не удалось восстановить пару перевода')
  return recalculateCashState(state, state.transactions.map(transaction => {
    if (transaction.id === outgoing.id) return {
      ...transaction, at: input.at, accountId: input.fromAccountId, amount: -round(input.amount), method: input.fromMethod,
      relatedAccountId: input.toAccountId, comment: input.comment,
    }
    if (transaction.id === incoming.id) return {
      ...transaction, at: input.at, accountId: input.toAccountId, amount: round(input.amount), method: input.toMethod,
      relatedAccountId: input.fromAccountId, comment: input.comment,
    }
    return transaction
  }))
}

export function removeTransaction(state: CashState, id: string): CashState {
  const selected = state.transactions.find(transaction => transaction.id === id)
  if (!selected) throw new Error('Операция не найдена')
  const removedIds = new Set(selected.transferId ? state.transactions.filter(transaction => transaction.transferId === selected.transferId).map(transaction => transaction.id) : [id])
  return recalculateCashState(state, state.transactions.filter(transaction => !removedIds.has(transaction.id)))
}

/**
 * Однократно добавляет выгрузку LiveSklad к уже существующей работе.
 * После первой миграции локальный журнал становится основным: исправленные
 * импортированные операции не перезаписываются при следующем открытии.
 */
export function mergeImportedCash(current: CashState, imported?: CashState): CashState {
  if (!imported || current.transactions.some(transaction => transaction.id.startsWith('LS-CASH-'))) return current
  const local = current.transactions.filter(transaction => !transaction.id.startsWith('LS-CASH-'))
  const importedAccountIds = new Set(imported.accounts.map(account => account.id))
  const accounts = imported.accounts.map(account => {
    const existing = current.accounts.find(item => item.id === account.id)
    return existing ? { ...account, name: existing.name, archived: existing.archived } : { ...account }
  })
  accounts.push(...current.accounts.filter(account => !importedAccountIds.has(account.id)).map(account => ({ ...account })))
  const base: CashState = {
    accounts,
    transactions: [
      ...imported.transactions,
      ...local.filter(transaction => !importedAccountIds.has(transaction.accountId)),
    ],
  }
  return recalculateCashState(base, [...local, ...imported.transactions])
}
