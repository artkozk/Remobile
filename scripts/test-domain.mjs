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

const { appendTransaction, transferMoney, updateTransaction, updateTransfer, removeTransaction, mergeImportedCash } = await load('src/lib/finance.ts')
const initial = { accounts: [{ id: 'a', name: 'Основная', cashBalance: 10000, bankBalance: 0, archived: false }, { id: 'b', name: 'Вторая', cashBalance: 0, bankBalance: 500, archived: false }], transactions: [] }
const deposit = appendTransaction(initial, { id: 'in', document: '', at: '2026-12-07T10:00:00Z', accountId: 'a', amount: 1000, method: 'Наличными', category: 'Взнос' })
assert(deposit.accounts[0].cashBalance === 11000 && deposit.transactions[0].balanceAfter === 11000, 'Внесение не изменило остаток')
const transfer = transferMoney(deposit, { fromAccountId: 'a', toAccountId: 'b', fromMethod: 'Наличными', toMethod: 'Безналом', amount: 300, at: '2026-12-07T10:01:00Z' })
assert(transfer.accounts[0].cashBalance === 10700 && transfer.accounts[1].bankBalance === 800, 'Перевод не изменил обе кассы')
assert(transfer.transactions.length === 3 && transfer.transactions[0].transferId === transfer.transactions[1].transferId, 'Перевод не связан парой транзакций')
assert(transfer.transactions[0].amount === 300 && transfer.transactions[1].amount === -300, 'Неверные знаки перевода')

const withWithdrawal = appendTransaction(transfer, { id: 'out', document: '', at: '2026-12-07T10:02:00Z', accountId: 'a', amount: -200, method: 'Наличными', category: 'Прочее' })
const changedDeposit = updateTransaction(withWithdrawal, 'in', { amount: 1200 })
assert(changedDeposit.accounts[0].cashBalance === 10700, 'Изменение старой операции не пересчитало текущий остаток')
assert(changedDeposit.transactions.find(item => item.id === 'in').balanceAfter === 11200, 'Не пересчитан остаток изменённой операции')
assert(changedDeposit.transactions.find(item => item.id === 'out').balanceAfter === 10700, 'Не пересчитан остаток последующей операции')
const movedDeposit = updateTransaction(changedDeposit, 'in', { accountId: 'b', method: 'Безналом' })
assert(movedDeposit.accounts[0].cashBalance === 9500 && movedDeposit.accounts[1].bankBalance === 2000, 'Смена кассы и способа оплаты не переместила остаток')
const withoutDeposit = removeTransaction(movedDeposit, 'in')
assert(withoutDeposit.accounts[0].cashBalance === 9500 && withoutDeposit.accounts[1].bankBalance === 800 && withoutDeposit.transactions.length === 3, 'Удаление операции не восстановило остатки')

const changedTransfer = updateTransfer(transfer, transfer.transactions[0].id, { fromAccountId: 'a', toAccountId: 'b', fromMethod: 'Наличными', toMethod: 'Безналом', amount: 450, at: '2026-12-07T10:03:00Z', comment: 'Исправлено' })
assert(changedTransfer.accounts[0].cashBalance === 10550 && changedTransfer.accounts[1].bankBalance === 950, 'Изменение перевода не пересчитало обе кассы')
assert(changedTransfer.transactions.filter(item => item.transferId).every(item => item.comment === 'Исправлено' && Math.abs(item.amount) === 450), 'Изменилась не вся пара перевода')
const withoutTransfer = removeTransaction(changedTransfer, changedTransfer.transactions[0].id)
assert(withoutTransfer.accounts[0].cashBalance === 11000 && withoutTransfer.accounts[1].bankBalance === 500 && withoutTransfer.transactions.length === 1, 'Удаление перевода не удалило обе стороны')

const currentCash = {
  accounts: [{ id: 'main', name: 'Основная касса', cashBalance: 150, bankBalance: 0, archived: false }, { id: 'safe', name: 'Сейф', cashBalance: 500, bankBalance: 0, archived: false }],
  transactions: [
    { id: 'local-main', document: '', at: '2026-12-07T10:00:00Z', accountId: 'main', amount: 50, method: 'Наличными', category: 'Взнос', balanceAfter: 150 },
    { id: 'local-safe', document: '', at: '2026-12-07T10:00:00Z', accountId: 'safe', amount: 500, method: 'Наличными', category: 'Взнос', balanceAfter: 500 },
  ],
}
const importedCash = {
  accounts: [{ id: 'main', name: 'Наличные', cashBalance: 100, bankBalance: -20, archived: false }],
  transactions: [
    { id: 'LS-CASH-1', document: '', at: '2026-12-06T10:00:00Z', accountId: 'main', amount: 100, method: 'Наличными', category: 'Взнос', balanceAfter: 100 },
    { id: 'LS-CASH-2', document: '', at: '2026-12-06T11:00:00Z', accountId: 'main', amount: -20, method: 'Безналом', category: 'Прочее', balanceAfter: -20 },
  ],
}
const mergedCash = mergeImportedCash(currentCash, importedCash)
assert(mergedCash.accounts[0].name === 'Основная касса' && mergedCash.accounts[0].cashBalance === 150 && mergedCash.accounts[0].bankBalance === -20, 'Импорт кассы потерял локальные операции')
assert(mergedCash.accounts[1].cashBalance === 500 && mergedCash.transactions.length === 4, 'Импорт кассы неверно рассчитал дополнительную кассу')
const editedImport = updateTransaction(mergedCash, 'LS-CASH-1', { amount: 120 })
assert(mergeImportedCash(editedImport, importedCash) === editedImport, 'Повторная загрузка перезаписала исправленную операцию')
const { applyStockMovement, createPartWithMovement, reconcileOrderStock } = await load('src/lib/inventory.ts')
const stockPart = { id: 'part-1', code: '1', name: 'Дисплей iPhone 13', brand: 'Apple', category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'], stock: 2, minStock: 1, purchasePrice: 1000, repairPrice: 1500, retailPrice: 2000, supplier: 'Smart48', warrantyDays: 30 }
const createdPart = createPartWithMovement(stockPart)
assert(createdPart.stock === 2 && createdPart.movements[0].before === 0 && createdPart.movements[0].after === 2, 'Начальный остаток товара рассчитан неверно')
const stockOrder = { id: 'order-stock', number: 'A1', items: [{ id: 'line', kind: 'part', refId: 'part-1', source: 'stock', qty: 2 }] }
const consumedParts = reconcileOrderStock([createdPart], null, stockOrder)
assert(consumedParts[0].stock === 0 && consumedParts[0].movements[0].type === 'Установка в заказ', 'Установка запчасти не списала остаток')
let insufficientStock = false
try { reconcileOrderStock(consumedParts, null, stockOrder) } catch { insufficientStock = true }
assert(insufficientStock, 'Заказ смог списать отсутствующий товар')
const returnedParts = reconcileOrderStock(consumedParts, stockOrder, { ...stockOrder, items: [{ ...stockOrder.items[0], qty: 1 }] })
assert(returnedParts[0].stock === 1 && returnedParts[0].movements[0].type === 'Возврат из заказа', 'Уменьшение количества не вернуло остаток')
const inventoriedPart = applyStockMovement(returnedParts[0], 4, 'Инвентаризация')
assert(inventoriedPart.stock === 5 && inventoriedPart.movements[0].quantity === 4, 'Инвентаризация неверно рассчитала разницу')
const { parseSupplierPriceFile } = await load('src/lib/supplierImport.ts')
const importedSupplierParts = parseSupplierPriceFile('название;цена;артикул;остаток;совместимость\nДисплей для iPhone 13;1 250;TEST-1;2;iPhone 13', 'Smart48')
assert(importedSupplierParts.length === 1 && importedSupplierParts[0].price === 1250 && importedSupplierParts[0].sku === 'TEST-1', 'CSV с русскими строчными заголовками не импортирован')
assert(importedSupplierParts[0].stock === 2 && importedSupplierParts[0].models[0] === 'iPhone 13', 'Остаток или совместимость поставщика не импортированы')
const importedJson = parseSupplierPriceFile(JSON.stringify([{ 'Наименование': 'Аккумулятор iPhone 13', 'Оптовая цена': '1 500 ₽', 'Поставщик': 'Liberty', 'Наличие': '3' }]), 'Smart48')
assert(importedJson[0].supplier === 'Liberty' && importedJson[0].stock === 3, 'JSON с русскими заголовками не импортирован')
const { insertPartLine, updatePartQuantity, updatePartPrice, removePartLine } = await load('src/lib/orderParts.ts')
const workLine = { id: 'work', kind: 'work', name: 'Замена потенциометров', qty: 1, price: 2500, cost: 0, salaryPercent: 20, warranty: '1 мес.', source: 'custom' }
const partLine = { id: 'part', kind: 'part', name: 'Потенциометр PS5', qty: 2, price: 40, cost: 19.08, salaryPercent: 0, warranty: '30 дн.', source: 'stock', refId: 'ls-144' }
const inserted = insertPartLine([workLine], 'work', partLine)
assert(inserted[0].price === 2420 && inserted.reduce((sum, item) => sum + item.price * item.qty, 0) === 2500, 'Цена запчасти не вычтена из работы')
const quantityChanged = updatePartQuantity(inserted, 'part', 3)
assert(quantityChanged[0].price === 2380 && quantityChanged.reduce((sum, item) => sum + item.price * item.qty, 0) === 2500, 'Изменение количества запчасти исказило итог')
const priceChanged = updatePartPrice(quantityChanged, 'part', 50)
assert(priceChanged[0].price === 2350 && priceChanged.reduce((sum, item) => sum + item.price * item.qty, 0) === 2500, 'Изменение цены запчасти исказило итог')
const removed = removePartLine(priceChanged, 'part')
assert(removed.length === 1 && removed[0].price === 2500, 'Удаление запчасти не восстановило цену работы')
const { fuzzyFilter } = await load('src/lib/search.ts')
const { ruleFor, ruleSupportsDevice } = await load('src/lib/domain.ts')
const displayRule = { ...baseRule, id: 'display', issue: 'Замена дисплея', workName: 'Замена дисплейного модуля', deviceTypes: ['Геймпад', 'Игровая приставка'], partCategory: 'Дисплеи' }
const analogRule = { ...baseRule, id: 'analog', issue: 'Дрейф стика', workName: 'Замена потенциометров', deviceTypes: ['Геймпад'], partCategory: '3D-аналоги' }
const cleaningRule = { ...baseRule, issue: 'Чистка', workName: 'Чистка', deviceTypes: ['Игровая приставка'] }
assert(!ruleSupportsDevice(displayRule, 'Геймпад', 'DualSense PS5') && !ruleSupportsDevice(displayRule, 'Игровая приставка', 'Sony PlayStation 5'), 'Геймпаду или приставке предлагается замена дисплея')
assert(ruleSupportsDevice(analogRule, 'Геймпад', 'DualSense PS5') && ruleSupportsDevice(analogRule, 'Игровая приставка', 'Sony PlayStation 5') && ruleSupportsDevice(cleaningRule, 'Игровая приставка', 'Sony PlayStation 5'), 'Для PS5 пропали совместимые работы')
assert(ruleFor([displayRule, analogRule], 'Дрейф стика', 'Игровая приставка', 'Sony PlayStation 5')?.id === analogRule.id, 'Правило PS5 выбрано неверно')
const consoles = [{ model: 'Sony PlayStation 3' }, { model: 'Sony PlayStation 5' }, { model: 'Sony DualSense PS5' }]
const ps5Results = fuzzyFilter(consoles, 'пс5', item => item.model)
assert(ps5Results.length === 2 && ps5Results.every(item => /5/.test(item.model)), `Поиск пс5 предлагает неверные модели: ${JSON.stringify(ps5Results)}`)
const phoneResults = fuzzyFilter([{ model: 'Apple iPhone 13' }, { model: 'Apple iPhone 14' }], 'aple 13', item => item.model)
assert(phoneResults[0]?.model === 'Apple iPhone 13', 'Поиск aple 13 не находит iPhone 13')
console.log(JSON.stringify({ tests: 'passed', pricing: 7, finance: 12, inventory: 5, supplierImport: 3, orderParts: 4, search: 2 }))
