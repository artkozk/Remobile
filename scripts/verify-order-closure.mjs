import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const isolated = process.argv.includes('--isolated')
const base = isolated ? 'https://closure.test/' : process.env.BASE_URL ?? 'http://127.0.0.1:7100/'
const audit = new URL('../../remobile-local-print-audit/', import.meta.url)

// The IndexedDB client predates the self-hosted application. Bundle only its
// source, without workspaceSeed, provider plugins, public data or a live port.
async function localAssets() {
  const { build } = await import('vite')
  const { default: react } = await import('@vitejs/plugin-react')
  const bundle = await build({ configFile: false, envDir: false, publicDir: false,
    logLevel: 'error', plugins: [react()], build: { write: false, minify: false } })
  return new Map(bundle.output.map(file => ['/' + file.fileName, file.type === 'asset' ? file.source : file.code]))
}
const assets = isolated ? await localAssets() : null
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH, headless: true, args: ['--disable-background-networking'] })
const page = await browser.newPage({ viewport: { width: 886, height: 810 }, serviceWorkers: 'block' })
const at = new Date().toISOString()
const work = { id: 'work', code: '26', kind: 'work', name: 'Замена разъёма', qty: 1, price: 1500, cost: 100, warranty: '1 месяц', salaryPercent: 20, source: 'custom' }
const part = { id: 'part-1', code: '7878', name: 'Разъём учебный', brand: 'Apple', category: 'Разъёмы', models: ['iPhone 13'], deviceTypes: ['Смартфон'], stock: 2, minStock: 1, purchasePrice: 200, repairPrice: 250, retailPrice: 300, supplier: 'Склад', warrantyDays: 30 }
const archivedAt = '2026-03-05T09:15:00Z'
function order(id, number, status, prepayment, items, createdAt = at) {
  return {
    id, number, status, prepayment, items, createdAt, dueDate: at,
    customer: { name: 'Клиент для проверки', phone: '+7 900 000-00-00' },
    device: { type: 'Смартфон', brand: 'Apple', model: 'iPhone 13', kit: 'Чехол', appearance: 'Потёртости', serial: 'DEMO-123' },
    problem: 'Не заряжается', master: 'Мастер', manager: '', comment: 'Тестовый заказ', recommendations: '', history: [],
  }
}
const fresh = order('fresh', 'A003009', 'Новый', 500, [work])
const toReturn = order('return', 'A003010', 'На ремонте', 300, [work, { ...work, id: 'line-2', refId: part.id, kind: 'part', source: 'stock', price: 250, name: part.name }])
const credit = order('credit', 'A003011', 'Готов', 0, [work])
const archived = { ...order('past', 'A001028', 'Выдан', 1500, [work], archivedAt), issuedAt: archivedAt }
const failures = []
page.on('pageerror', error => failures.push(error.message))

const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
const card = number => page.getByRole('dialog', { name: `Заказ № ${number}`, exact: true })
const open = number => page.locator('.orders-table tbody tr').filter({ hasText: number }).click()
const printClose = () => button('Закрыть', page.locator('.print-toolbar')).click()
function read(...keys) {
  return page.evaluate(keys => new Promise((resolve, reject) => {
    const request = indexedDB.open('remobile-workspace', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('data', 'readonly')
      const reads = keys.map(key => transaction.objectStore('data').get(key))
      transaction.oncomplete = () => { db.close(); resolve(reads.map(item => item.result)) }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  }), keys)
}
async function pdf(name) {
  const path = isolated ? undefined : fileURLToPath(new URL(name + '.pdf', audit))
  const bytes = await page.pdf({ path, printBackground: true, preferCSSPageSize: true })
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-', name)
}
async function loadPrint(name, file, scope) {
  await button('Печать', scope).click()
  await button(name, scope.locator('.dropdown')).click()
  await page.locator('.print-sheet').waitFor()
  await pdf(file)
  await printClose()
}

try {
  if (!isolated) await mkdir(audit, { recursive: true })
  if (assets) {
    // Page routes below supply the synthetic seed. Everything else stays here.
    await page.context().route('**/*', route => {
      const { origin, pathname } = new URL(route.request().url())
      if (origin !== new URL(base).origin) return route.abort()
      if (pathname === '/api/suppliers/search') return route.fulfill({ json: { items: [], errors: [] } })
      if (/^\/fonts\/pt-root-(regular|medium|bold)\.woff$/.test(pathname)) {
        return route.fulfill({ path: 'public' + pathname, contentType: 'font/woff' })
      }
      const file = pathname === '/' ? '/index.html' : pathname
      if (!assets.has(file)) return route.abort()
      const contentType = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript'
      return route.fulfill({ contentType: contentType + '; charset=utf-8', body: assets.get(file) })
    })
  }
  for (const [key, json] of Object.entries({ current: { orders: [credit, toReturn, fresh], maxNumber: 3011 }, archive: [archived],
    operations: { parts: [part], cash: { accounts: [{ id: 'main', name: 'Учебная касса', cashBalance: 10000, bankBalance: 3500, archived: false }], transactions: [] } },
  })) await page.route(`**/data/livesklad-${key}.json`, route => route.fulfill({ json }))
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  await button('Создать').click()
  const intake = page.getByRole('dialog')
  const brand = intake.getByRole('combobox', { name: 'Марка', exact: true })
  for (const [query, expected] of [['samsug', 'Samsung'], ['самсунг', 'Samsung'], ['infnix', 'Infinix'], ['IPhone', 'Apple']]) {
    await brand.fill(query)
    const suggestions = intake.getByRole('listbox', { name: 'Марки' }).getByRole('option')
    assert.deepEqual(await suggestions.allTextContents(), [expected])
    await brand.press('ArrowDown')
    await brand.press('Enter')
    assert.equal(await brand.inputValue(), expected)
  }
  const model = intake.getByRole('combobox', { name: 'Модель', exact: true })
  await model.fill('iphon 13')
  const options = await intake.getByRole('listbox', { name: 'Модели' }).getByRole('option').allTextContents()
  assert.equal(new Set(options).size, options.length)
  assert(options.some(item => item.includes('iPhone 13')))
  assert(options.some(item => item.includes('iPhone 13 Pro')))
  await model.press('ArrowDown')
  await model.press('Enter')
  const orderIntake = page.getByRole('dialog', { name: 'Новый заказ', exact: true })
  await button('Новая запчасть на складе', orderIntake).click()
  const itemEditor = page.getByRole('dialog', { name: 'Новый товар', exact: true })
  assert.equal(await itemEditor.getByLabel('Совместимые модели').inputValue(), 'iPhone 13')
  await itemEditor.getByLabel(/Название/).fill('Учебная деталь при приёме')
  await button('Добавить на склад', itemEditor).click()
  await itemEditor.waitFor({ state: 'detached' })
  assert.equal(await model.inputValue(), 'iPhone 13')
  assert((await read('parts'))[0].some(item => item.name === 'Учебная деталь при приёме'))
  await button('Закрыть', intake.locator('.modal-header')).click()

  await open(fresh.number)
  const details = card(fresh.number)
  await button('Выдать', details).click()
  let issue = page.getByRole('dialog', { name: 'Выдача заказа' })
  await button('Подтвердить выдачу', issue).click()
  assert.equal(await issue.isVisible(), true, 'Нельзя выдавать новый заказ без подтверждения готовности')
  await issue.getByRole('checkbox', { name: /Ремонт завершён/ }).check()
  await issue.getByLabel('Способ расчёта').selectOption('Смешанная')
  await issue.getByLabel('Наличными, ₽', { exact: true }).fill('400')
  assert.equal(await issue.getByLabel('Безналом, ₽', { exact: true }).inputValue(), '600')
  await issue.getByLabel('Получено наличными, ₽').fill('500')
  assert.match(await issue.locator('.closure-change').innerText(), /100/)
  await button('Подтвердить выдачу', issue).click()
  await page.getByRole('dialog', { name: /Документы заказа/ }).waitFor()
  assert.equal(await page.locator('.print-sheet').count(), 2)
  assert.match(await page.locator('.print-sheet-act').innerText(), /Одна тысяча пятьсот рублей 00 копеек/)
  assert.match(await page.locator('.print-sheet-warranty').innerText(), /1 месяц/)
  await pdf('issue-packet')
  await printClose()
  let [saved, cash, items] = await read('orders-current-v2', 'cash-v2', 'parts')
  let persisted = saved.orders.find(item => item.id === fresh.id)
  assert.equal(persisted.status, 'Выдан')
  assert(persisted.issuedAt)
  assert.equal(persisted.prepayment, 1500)
  assert.deepEqual(cash.transactions.filter(item => item.orderId === fresh.id).map(item => [item.method, item.amount]).sort(), [['Безналом', 600], ['Наличными', 400]])
  assert.equal(items.find(item => item.id === part.id).stock, 2)
  await loadPrint('Квитанция о приёме', 'receipt', details)
  await loadPrint('Акт выполненных работ', 'act', details)
  await loadPrint('Гарантийный талон', 'warranty', details)
  await button('Закрыть', details).click()

  await open(toReturn.number)
  await button('Добавить запчасть', card(toReturn.number)).click()
  const picker = page.getByRole('dialog', { name: 'Добавить запчасть', exact: true })
  await button('Новая запчасть на складе', picker).click()
  await itemEditor.getByLabel(/Название/).fill('Учебная деталь из ремонта')
  await button('Добавить на склад', itemEditor).click()
  await itemEditor.waitFor({ state: 'detached' })
  await picker.getByRole('button', { name: /Учебная деталь из ремонта/ }).waitFor()
  await button('Закрыть', picker).click()
  await button('Вернуть без ремонта', card(toReturn.number)).click()
  const returnDialog = page.getByRole('dialog', { name: 'Возврат без ремонта' })
  await returnDialog.getByLabel('Причина возврата').fill('Клиент отказался')
  await button('Подтвердить возврат устройства', returnDialog).click()
  await page.getByRole('dialog', { name: 'Отказной лист' }).waitFor()
  assert.match(await page.locator('.print-sheet').innerText(), /Клиент отказался/)
  await pdf('refusal')
  await printClose()
  ;[saved, cash, items] = await read('orders-current-v2', 'cash-v2', 'parts')
  assert.equal(saved.orders.find(item => item.id === toReturn.id).status, 'Без ремонта')
  assert.equal(cash.transactions.find(item => item.orderId === toReturn.id).amount, -300)
  assert.equal(items.find(item => item.id === part.id).stock, 3)
  await button('Закрыть', card(toReturn.number)).click()

  await open(credit.number)
  await button('Выдать', card(credit.number)).click()
  issue = page.getByRole('dialog', { name: 'Выдача заказа' })
  await issue.getByLabel('Наличными, ₽', { exact: true }).fill('0')
  await issue.getByRole('checkbox', { name: /Выдать с долгом/ }).check()
  await issue.getByRole('checkbox', { name: 'Акт выполненных работ' }).uncheck()
  await issue.getByRole('checkbox', { name: 'Гарантийный талон' }).uncheck()
  await button('Подтвердить выдачу', issue).click()
  await issue.waitFor({ state: 'detached' })
  assert.match(await card(credit.number).locator('.order-totals .balance').innerText(), /1\s500/)
  assert.equal((await read('cash-v2'))[0].transactions.filter(item => item.orderId === credit.id).length, 0)
  await button('Закрыть', card(credit.number)).click()

  await button('Все заказы').click()
  await open(archived.number)
  const old = card(archived.number)
  await button('Возврат средств', old).click()
  const refund = page.getByRole('dialog', { name: 'Возврат средств', exact: true })
  await refund.getByLabel('Причина возврата').fill('Частичный возврат')
  await refund.getByLabel('Сумма возврата, ₽').fill('275.25')
  await button('Провести возврат', refund).click()
  await refund.waitFor({ state: 'detached' })
  const [archive, afterRefund] = await read('orders-archive-v2', 'cash-v2')
  persisted = archive.find(item => item.id === archived.id)
  assert.equal(persisted.status, 'Выдан')
  assert.equal(persisted.prepayment, 1224.75)
  assert.equal(persisted.refundedAfterIssue, 275.25)
  assert.equal(afterRefund.transactions.find(item => item.orderId === archived.id).amount, -275.25)
  assert.match(await old.locator('.order-totals .balance').innerText(), /0\s*₽/)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await button('Все заказы').click()
  await open(archived.number)
  assert.match(await card(archived.number).locator('.order-totals').innerText(), /275,25/)
  await button('Закрыть', card(archived.number)).click()
  await button('Открыть меню').click()
  await button('Главная', page.locator('.sidebar')).click()
  const period = page.locator('.period-report')
  assert.equal(await period.getByLabel('Период').inputValue(), 'current')
  await period.locator('.period-metrics').waitFor()
  const currentIssued = period.locator('.period-metrics > div').filter({ hasText: 'Выдано' }).locator('strong')
  assert.equal(await currentIssued.innerText(), '2')
  await period.getByLabel('Период').selectOption('month')
  await period.getByLabel('Месяц', { exact: true }).fill('2026-03')
  assert.equal(await currentIssued.innerText(), '1')
  assert.deepEqual(failures, [])
  console.log('Проверены подсказки, выдача со сдачей, касса, возврат без ремонта и склад, частичный возврат из архива и печать PDF.')
} finally {
  await browser.close()
}
