import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.BASE_URL ?? 'http://127.0.0.1:7100/'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
const pageErrors = []
page.on('pageerror', error => pageErrors.push(error.message))
const nav = name => page.locator('.sidebar nav').getByRole('button', { name, exact: true })
const textVisible = locator => locator.waitFor({ state: 'visible' })

function records(...keys) {
  return page.evaluate(keys => new Promise((resolve, reject) => {
    const open = indexedDB.open('remobile-workspace', 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('data', 'readonly')
      const reads = keys.map(key => tx.objectStore('data').get(key))
      tx.onabort = () => { db.close(); reject(tx.error) }
      tx.oncomplete = () => { db.close(); resolve(reads.map(request => request.result)) }
    }
  }), keys)
}

try {
  let releaseArchive
  const archiveGate = new Promise(resolve => { releaseArchive = resolve })
  await page.route('**/data/livesklad-archive.json', async route => {
    await archiveGate
    await route.continue()
  })
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  await textVisible(page.getByRole('heading', { name: 'Заказы', exact: true }))
  await textVisible(page.locator('.orders-table tbody tr').first())
  await textVisible(page.getByText('Архив подгружается в фоне.', { exact: false }))
  assert((await page.locator('.filter-chips .active').innerText()).startsWith('Актуальные'))
  assert((await page.getByRole('button', { name: 'Экспорт', exact: true }).isDisabled()))
  const currentRowsAt = await page.evaluate(() => Math.round(performance.now()))

  await nav('Продажи').click()
  await page.getByRole('button', { name: 'Новая продажа', exact: true }).click()
  const [parts, cash] = await records('parts', 'cash-v2')
  const part = parts.find(item => item.stock >= 2 && item.retailPrice > 0 && item.code && item.name)
  assert(part, 'Test fixture has no sellable item')
  const account = cash.accounts.find(item => !item.archived)
  assert(account, 'Test fixture has no active cash account')
  const sale = page.getByRole('dialog', { name: 'Новая продажа' })
  await sale.getByLabel('Товар со склада').fill(part.code)
  await sale.locator('.sale-results button').filter({ hasText: part.name }).first().click()
  await sale.getByRole('spinbutton', { name: 'Количество' }).fill('2')
  await sale.getByRole('spinbutton', { name: 'Цена за шт., ₽' }).fill('125.25')
  await sale.getByLabel('Покупатель').fill('Покупатель для проверки')
  await sale.getByLabel('Оплата').selectOption('Безналом')
  await sale.getByRole('button', { name: 'Провести продажу' }).click()
  await sale.waitFor({ state: 'detached' })

  const [afterStock, afterCash, sales] = await records('parts', 'cash-v2', 'sales')
  assert.equal(afterStock.find(item => item.id === part.id).stock, part.stock - 2)
  assert.equal(sales.length, 1)
  assert.equal(sales[0].total, 250.5)
  assert.equal(afterCash.accounts.find(item => item.id === account.id).bankBalance, Math.round((account.bankBalance + 250.5) * 100) / 100)
  const saleTransaction = afterCash.transactions.find(item => item.saleId === sales[0].id)
  assert.equal(saleTransaction.category, 'Розничная продажа')
  assert.equal(saleTransaction.amount, 250.5)

  releaseArchive()
  await page.locator('.sidebar nav').getByRole('button', { name: /Заказы/ }).click()
  await page.getByRole('button', { name: 'Все заказы', exact: true }).click()
  await textVisible(page.locator('.order-summary-footer').getByText('3073', { exact: true }))
  assert.equal(await page.locator('.orders-table tbody tr').count(), 20)
  assert.equal((await page.evaluate(() => performance.getEntriesByType('resource').some(item => new URL(item.name).pathname === '/data/livesklad.json'))), false)

  await page.reload({ waitUntil: 'domcontentloaded' })
  await nav('Продажи').click()
  await page.getByRole('button', { name: sales[0].number, exact: true }).click()
  await page.getByRole('button', { name: 'Полный возврат' }).click()
  await page.getByRole('button', { name: 'Подтвердить возврат' }).click()
  await textVisible(page.getByRole('dialog').getByText(/Возврат.+250/))
  const [restoredStock, restoredCash, restoredSales] = await records('parts', 'cash-v2', 'sales')
  assert.equal(restoredStock.find(item => item.id === part.id).stock, part.stock)
  assert.equal(restoredCash.accounts.find(item => item.id === account.id).bankBalance, account.bankBalance)
  assert(restoredSales[0].returnedAt)
  assert.equal(restoredCash.transactions.filter(item => item.saleId === sales[0].id).length, 2)
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть', exact: true }).click()

  await nav('Финансы').click()
  await page.getByRole('button', { name: 'Транзакции' }).click()
  const saleRow = page.getByRole('row').filter({ hasText: sales[0].number }).filter({ hasText: 'Розничная продажа' })
  await textVisible(saleRow)
  assert.equal(await saleRow.getByRole('button', { name: /Удалить транзакцию/ }).count(), 0)

  await nav('Поставщики').click()
  async function importPrice(basis, value) {
    await page.getByRole('button', { name: 'Импорт прайса' }).click()
    const dialog = page.getByRole('dialog', { name: 'Импорт прайс-листа' })
    await dialog.getByRole('combobox', { name: /^Поставщик/ }).selectOption('Liberty')
    await dialog.getByLabel('Цены в файле').selectOption(basis)
    await dialog.getByLabel('Заменить сохранённый каталог этого поставщика целиком').check()
    await dialog.getByLabel('Файл CSV, TSV или JSON').setInputFiles({
      name: 'catalog.csv', mimeType: 'text/csv',
      buffer: Buffer.from(`Название;Артикул;Цена;Остаток\nТестовый дисплей iPhone 13;TEST-L;${value};4\n`),
    })
    await dialog.getByRole('button', { name: 'Импортировать' }).click()
    await dialog.waitFor({ state: 'detached' })
  }
  await importPrice('base', 200)
  const supplierCard = page.locator('.supplier-card').filter({ hasText: 'Тестовый дисплей iPhone 13' })
  await textVisible(supplierCard)
  await page.getByLabel('Скидка Liberty Project, %').fill('10')
  await textVisible(supplierCard.getByText(/180\s*₽/))
  await importPrice('personal', 199)
  await textVisible(supplierCard.getByText(/199\s*₽/))
  assert.equal(await page.locator('.supplier-card').count(), 1)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await nav('Поставщики').click()
  await textVisible(supplierCard.getByText(/199\s*₽/))
  assert.equal(await page.getByLabel('Скидка Liberty Project, %').inputValue(), '10')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Открыть меню' }).click()
  await nav('Продажи').click()
  await textVisible(page.getByRole('heading', { name: 'Продажи', exact: true }))
  assert.deepEqual(pageErrors, [])
  console.log(JSON.stringify({ tests: 'passed', currentRowsAt, archive: 3073, saleAndReturn: true, supplierImportAndDiscount: true, mobile: true }))
} finally {
  await browser.close()
}
