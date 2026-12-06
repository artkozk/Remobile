import { build } from 'esbuild'

async function load(entryPoint) {
  const result = await build({ entryPoints: [entryPoint], bundle: true, write: false, format: 'esm', platform: 'node' })
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)
}
const assert = (condition, message) => { if (!condition) throw new Error(message) }
const pricingSettings = { displayCheapLimit: 3000, displayExpensiveLimit: 10000, displayBaseWork: 2500, displayMediumWork: 3500, displayExpensiveWork: 5000, connectorBaseWork: 1500, connectorTypeCWork: 1000, tabletWorkExtra: 500 }
const baseRule = { id: 'test', issue: '', workName: '', deviceTypes: ['Смартфон'], modelPatterns: [''], fixedPrice: 2200, warrantyMonths: 1, salaryPercent: 20 }
const { calculateWorkPrice } = await load('src/lib/pricing.ts')
const display = { ...baseRule, workName: 'Замена дисплейного модуля', partCategory: 'Дисплеи' }
assert(calculateWorkPrice(display, pricingSettings, 'Смартфон', { name: 'TFT', cost: 1000 }).amount === 2500, 'TFT за 1 000 ₽: работа должна быть 2 500 ₽')
assert(calculateWorkPrice(display, pricingSettings, 'Смартфон', { name: 'OLED', cost: 5000 }).amount === 3500, 'Средний дисплей: работа должна быть 3 500 ₽')
assert(calculateWorkPrice(display, pricingSettings, 'Смартфон', { name: 'OLED', cost: 15000 }).amount === 5000, 'Дорогой дисплей: работа должна быть 5 000 ₽')
assert(calculateWorkPrice(display, pricingSettings, 'Планшет', { name: 'TFT', cost: 1000 }).amount === 3000, 'Планшет: должна применяться надбавка')
const connector = { ...baseRule, workName: 'Замена разъема', partCategory: 'Разъёмы' }
assert(calculateWorkPrice(connector, pricingSettings, 'Смартфон', { name: 'Разъём USB Type-C', cost: 100 }).amount === 1000, 'Type-C: работа должна быть 1 000 ₽')
assert(calculateWorkPrice(connector, pricingSettings, 'Смартфон', { name: 'Micro USB', cost: 100 }).amount === 1500, 'Обычный разъём: работа должна быть 1 500 ₽')
assert(calculateWorkPrice(connector, pricingSettings, 'Планшет', { name: 'Micro USB', cost: 100 }).amount === 2000, 'Разъём планшета: должна применяться надбавка')

const { appendTransaction, transferMoney } = await load('src/lib/finance.ts')
const initial = { accounts: [{ id: 'a', name: 'Основная', cashBalance: 10000, bankBalance: 0, archived: false }, { id: 'b', name: 'Вторая', cashBalance: 0, bankBalance: 500, archived: false }], transactions: [] }
const deposit = appendTransaction(initial, { id: 'in', document: '', at: '2026-12-07T10:00:00Z', accountId: 'a', amount: 1000, method: 'Наличными', category: 'Взнос' })
assert(deposit.accounts[0].cashBalance === 11000 && deposit.transactions[0].balanceAfter === 11000, 'Внесение не изменило остаток')
const transfer = transferMoney(deposit, { fromAccountId: 'a', toAccountId: 'b', fromMethod: 'Наличными', toMethod: 'Безналом', amount: 300, at: '2026-12-07T10:01:00Z' })
assert(transfer.accounts[0].cashBalance === 10700 && transfer.accounts[1].bankBalance === 800, 'Перевод не изменил обе кассы')
assert(transfer.transactions.length === 3 && transfer.transactions[0].transferId === transfer.transactions[1].transferId, 'Перевод не связан парой транзакций')
assert(transfer.transactions[0].amount === 300 && transfer.transactions[1].amount === -300, 'Неверные знаки перевода')
console.log(JSON.stringify({ tests: 'passed', pricing: 7, finance: 3 }))
