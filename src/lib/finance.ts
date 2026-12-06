import type { CashAccount, CashState, CashTransaction, PaymentMethod } from '../types'

export const transactionId = () => `T${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase()
export const accountBalance = (account: CashAccount, method: PaymentMethod) => method === 'Наличными' ? account.cashBalance : account.bankBalance

export function appendTransaction(state: CashState, input: Omit<CashTransaction, 'balanceAfter'>): CashState {
  const account = state.accounts.find(item => item.id === input.accountId)
  if (!account) throw new Error('Касса не найдена')
  if (!Number.isFinite(input.amount) || input.amount === 0) throw new Error('Сумма должна отличаться от нуля')
  const balanceAfter = Math.round((accountBalance(account, input.method) + input.amount) * 100) / 100
  const accounts = state.accounts.map(item => item.id === account.id ? {
    ...item,
    cashBalance: input.method === 'Наличными' ? balanceAfter : item.cashBalance,
    bankBalance: input.method === 'Безналом' ? balanceAfter : item.bankBalance,
  } : item)
  return { accounts, transactions: [{ ...input, balanceAfter }, ...state.transactions] }
}

export function transferMoney(state: CashState, input: {
  fromAccountId: string
  toAccountId: string
  fromMethod: PaymentMethod
  toMethod: PaymentMethod
  amount: number
  at: string
  comment?: string
}): CashState {
  if (input.fromAccountId === input.toAccountId && input.fromMethod === input.toMethod) throw new Error('Выберите другую кассу или способ оплаты')
  if (input.amount <= 0) throw new Error('Введите сумму больше нуля')
  const transferId = transactionId()
  const outgoing = appendTransaction(state, {
    id: transactionId(), document: '', at: input.at, accountId: input.fromAccountId, amount: -input.amount,
    method: input.fromMethod, category: 'Перемещение денег из кассы', relatedAccountId: input.toAccountId, transferId, comment: input.comment,
  })
  return appendTransaction(outgoing, {
    id: transactionId(), document: '', at: input.at, accountId: input.toAccountId, amount: input.amount,
    method: input.toMethod, category: 'Перемещение денег в кассу', relatedAccountId: input.fromAccountId, transferId, comment: input.comment,
  })
}
