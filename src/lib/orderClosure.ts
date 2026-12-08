import type { CashState, PaymentMethod, RepairOrder } from '../types'
import { orderTotals } from './domain'
import { accountBalance, appendTransaction, transactionId } from './finance'

export type Tender = { amount: number; accountId: string; method: PaymentMethod }
export type OrderAction =
  | { kind: 'pay'; payment: Tender }
  | { kind: 'issue'; payments: Tender[]; receivedCash: number; completed: boolean; onCredit: boolean }
  | { kind: 'refund'; payment: Tender; reason: string }
  | { kind: 'return'; refund?: Tender; reason: string }

export const orderMoney = (amount: number) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 }).format(amount)
export const roundMoney = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
export const isClosedOrder = (order: RepairOrder) => order.status === 'Выдан' || order.status === 'Без ремонта'

export function applyOrderAction(order: RepairOrder, action: OrderAction, at: string) {
  const balance = Math.max(0, roundMoney(orderTotals(order).balance))
  const alreadyPaid = roundMoney(order.prepayment)
  const receivedPrepayment = order.receivedPrepayment ?? alreadyPaid
  let next = order
  let events: Tender[] = []
  let note = ''
  const validate = (payment: Tender, limit: number) => {
    if (!Number.isFinite(payment.amount) || payment.amount <= 0 || payment.amount !== roundMoney(payment.amount)) throw new Error('Введите положительную сумму с точностью до копейки')
    if (payment.amount > limit) throw new Error(`Доступная сумма — ${orderMoney(limit)}`)
  }

  switch (action.kind) {
    case 'pay': {
      if (order.status === 'Без ремонта') throw new Error('Заказ возвращён без ремонта')
      validate(action.payment, balance)
      events = [action.payment]
      note = `${action.payment.amount < balance && !isClosedOrder(order) ? 'Предоплата' : 'Оплата'} ${orderMoney(action.payment.amount)} · ${action.payment.method}`
      next = { ...order, prepayment: roundMoney(alreadyPaid + action.payment.amount) }
      break
    }
    case 'issue': {
      if (isClosedOrder(order)) throw new Error('Заказ уже закрыт')
      if (order.status !== 'Готов' && !action.completed) throw new Error('Подтвердите, что ремонт завершён')
      action.payments.forEach(payment => validate(payment, balance))
      const total = roundMoney(action.payments.reduce((sum, payment) => sum + payment.amount, 0))
      const cash = roundMoney(action.payments.filter(payment => payment.method === 'Наличными').reduce((sum, payment) => sum + payment.amount, 0))
      if (total > balance) throw new Error('Сумма превышает остаток оплаты')
      if (total < balance && !action.onCredit) throw new Error('Примите остаток или отметьте выдачу с долгом')
      if (cash && (!Number.isFinite(action.receivedCash) || action.receivedCash !== roundMoney(action.receivedCash) || action.receivedCash < cash)) throw new Error('Полученная сумма наличными меньше взноса или введена с ошибкой')
      events = action.payments
      const breakdown = events.map(payment => `${orderMoney(payment.amount)} ${payment.method.toLowerCase()}`).join(' + ')
      const debt = balance - total
      note = `Заказ выдан${breakdown ? ` · ${breakdown}` : ''}${debt > 0 ? ` · Долг ${orderMoney(debt)}` : ''}`
      next = { ...order, status: 'Выдан', readyAt: order.readyAt || at, issuedAt: at, receivedPrepayment, prepayment: roundMoney(alreadyPaid + total) }
      break
    }
    case 'refund': {
      const reason = action.reason.trim()
      if (!reason) throw new Error('Укажите причину возврата')
      validate(action.payment, alreadyPaid)
      events = [{ ...action.payment, amount: -action.payment.amount }]
      note = `Возврат ${orderMoney(action.payment.amount)} · ${action.payment.method} · ${reason}`
      const refundedAfterIssue = order.status === 'Выдан' ? roundMoney((order.refundedAfterIssue ?? 0) + action.payment.amount) : order.refundedAfterIssue
      next = { ...order, receivedPrepayment: isClosedOrder(order) ? receivedPrepayment : order.receivedPrepayment, prepayment: roundMoney(alreadyPaid - action.payment.amount), refundedAfterIssue }
      break
    }
    case 'return': {
      if (isClosedOrder(order)) throw new Error('Заказ уже закрыт. Возврат оплаты доступен отдельно.')
      const reason = action.reason.trim()
      if (!reason) throw new Error('Укажите причину возврата устройства')
      if (action.refund) {
        validate(action.refund, alreadyPaid)
        events = [{ ...action.refund, amount: -action.refund.amount }]
      }
      const retained = roundMoney(alreadyPaid - (action.refund?.amount ?? 0))
      const items = retained ? [{ id: crypto.randomUUID(), kind: 'work' as const, name: 'Диагностика', qty: 1, price: retained, cost: 0, warranty: '', salaryPercent: 0, source: 'custom' as const }] : []
      const removed = order.items.map(item => `${item.name} × ${item.qty}`).join(', ')
      note = `Возвращён без ремонта · ${reason}${action.refund ? ` · Возврат ${orderMoney(action.refund.amount)} ${action.refund.method.toLowerCase()}` : ''}${retained ? ` · Диагностика ${orderMoney(retained)}` : ''}${removed ? ` · Снятые позиции: ${removed}` : ''}`
      next = { ...order, status: 'Без ремонта', returnedAt: at, returnReason: reason, receivedPrepayment, prepayment: retained, items, totalOverride: null, costOverride: null }
      break
    }
  }
  const comment = action.kind === 'pay' && action.payment.amount < balance ? 'Частичная оплата' : note
  return { order: { ...next, history: [...order.history, { id: crypto.randomUUID(), at, text: note }] }, events, note, comment }
}

export function postOrderTenders(cash: CashState, order: RepairOrder, events: Tender[], at: string, comment: string, locked = false) {
  return events.reduce((state, payment) => {
    const account = state.accounts.find(item => item.id === payment.accountId && !item.archived)
    if (!account) throw new Error('Выберите действующую кассу')
    if (payment.amount < 0 && payment.method === 'Наличными' && accountBalance(account, payment.method) < -payment.amount) throw new Error(`Недостаточно наличных в кассе «${account.name}»`)
    return appendTransaction(state, {
      ...payment, id: transactionId(), document: order.number, at, orderId: order.id, recipient: order.customer.name, comment, locked,
      category: payment.amount < 0 ? 'Возврат оплаты за заказ' : 'Оплата за заказ',
    })
  }, cash)
}
