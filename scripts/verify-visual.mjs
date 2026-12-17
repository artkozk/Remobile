import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { readFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { emptyState } from '../server/domain.mjs';
import { applySale } from '../server/sales.mjs';
import { periodFor, summarizePeriods } from '../public/remobile/report-data.js';
import { today } from '../public/remobile/ui-utils.js';
import { rub } from '../public/remobile/shared.js';

// Only generated data. Never load a warehouse export, an application .env or a live database.
function visualState() {
  const state = emptyState();
  const at = new Date().toISOString();
  const devices = ['iPhone 13 Pro Max', 'Samsung Galaxy S24', 'Xiaomi Redmi Note 13', 'Infinix Note 60'];
  const names = ['Анна Иванова', 'Сергей', 'Валерий Кузнецов', 'Елена Викторовна'];
  const faults = ['Разбит экран, не работает сенсор', 'Не заряжается', 'Не включается после попадания влаги', 'Замена аккумулятора'];
  const part = { id: 'item', sku: 'TEST-001', name: 'Дисплей для iPhone 13 Pro Max в сборе с тачскрином', model: devices[0],
    unitCost: 375000, saleKopeks: 440000, minStock: 1, quantity: 3, location: 'Витрина 2' };
  state.stock.push(part);
  state.movements.push({ ...part, stockId: part.id, delta: 3, kind: 'receipt', at, reason: 'Поступление на склад' });
  const statuses = ['approval', 'new', 'waiting', 'repair', 'ready', 'issued', 'cancelled', 'lost'];
  for (let i = 0; i < 16; i++) {
    state.orders.push({ id: 'o' + i, number: 12560 - i, phone: '+7 000 000-00-' + String(i).padStart(2, '0'),
      customer: names[i % 4], createdAt: at, device: devices[i % 4], deviceType: 'Смартфон', orderType: 'Ремонт',
      status: statuses[i % statuses.length], master: state.settings.employees[i % 2], fault: faults[i % 4],
      dueAt: i === 0 ? '2024-01-15' : i === 1 ? today() : '',
      laborKopeks: 210000, priceConfirmed: true, location: 'Мастерская', urgent: i === 1,
      workName: 'Диагностика и замена модуля', warranty: '30 дней',
      parts: i === 0 ? [{ ...part, quantity: 1, status: 'reserved', stockId: part.id }] : [] });
  }
  // Distinguish receivables from completed payments, an overpayment and an unconfirmed estimate.
  state.orders[3].importedPaidKopeks = 210000;
  state.orders[5].dueAt = '2024-01-15';
  state.orders[9].priceConfirmed = false;
  state.orders[10].importedPaidKopeks = 240000;
  state.orders.push({
    ...state.orders[1], id: 'o16', number: 'СЦ-2026-1234567', status: 'diagnostics', phone: '+7 000 000-00-16',
    customer: 'Александра Константиновна Смирнова', device: 'Samsung Galaxy S25 Ultra 5G 512 ГБ',
    laborKopeks: 9876543219, importedPaidKopeks: 9876542000, dueAt: '2024-01-15',
    fault: 'После падения не включается экран. Проверить шлейфы и согласовать стоимость ремонта до начала работ.',
  });
  state.activity.push({ entityId: 'o0', at, actor: state.settings.employees[0], message: 'Устройство принято в ремонт' });
  state.transactions.push({ id: 't1', at, kind: 'payment', orderId: 'o0', amount: 150000, account: 'cash', direction: 'in',
    description: 'Предоплата за ремонт', category: 'Оплата' });
  applySale(state, 'sale.create', {
    customer: names[1], cashKopeks: part.saleKopeks,
    lines: [{ kind: 'stock', stockId: part.id, quantity: 1, unitPriceKopeks: part.saleKopeks }],
  }, { actor: state.settings.employees[0], now: at });
  state.purchases = ['ordered', 'draft'].map((status, i) => ({ id: 'p' + i, number: 120 + i, supplier: 'Smart48', status,
    createdAt: at, reference: '', lines: [{ ...part, received: 0, orderId: 'o0' }] }));
  state.legacyCounts = { transactions: 1 };
  return state;
}

const state = visualState();
const owner = {
  id: 'tester', name: 'Тестовый владелец', role: 'owner', username: 'owner', enabled: true, sessions: 1,
  permissions: ['overview', 'orders', 'sales', 'stock', 'parts', 'purchases', 'finance', 'payroll', 'reports', 'clients', 'archive', 'settings'],
};
const employee = { id: 'tech', username: 'tech', name: 'Тестовый мастер', role: 'technician', scope: 'own', enabled: true, sessions: 0 };
const record = { id: 'r1', at: state.orders[0].createdAt, category: 'Оплата', description: 'Тестовое поступление', signedKopeks: 150000 };
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', json: 'application/json' };
const server = createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://127.0.0.1');
  const json = data => res.writeHead(200, { 'Content-Type': mime.json }).end(JSON.stringify(data));
  if (pathname === '/api/transfer/preview' && req.method === 'POST') {
    req.resume();
    return json({
      count: 3, duplicates: 1, errors: 1, inserted: 1, examples: [{ line: 2, label: 'Тестовый клиент' }],
      issues: [{ line: 3, message: 'Повторяющийся телефон' }, { line: 4, error: true, message: 'Не заполнено имя клиента' }],
    });
  }
  if (req.method !== 'GET') return res.writeHead(405).end();
  if (pathname === '/api/staff') return json({ users: [owner, employee], history: [] });
  if (pathname === '/api/workspace') return json({ state, session: owner, revision: 1, orders: [], legacyCounts: state.legacyCounts });
  if (pathname === '/api/reports') return json(summarizePeriods(state, [], periodFor('month')));
  if (pathname === '/api/migration') return json(searchParams.has('id') ? { record } : { records: [record], total: 1 });
  if (pathname === '/api/suppliers/smart48/status') return json({ status: 'pending', channel: 'account' });
  if (pathname === '/api/suppliers') return json({ offers: [], suppliers: [] });
  const asset = pathname === '/' ? '/remobile/index.html' : pathname;
  if (/^\/(remobile|fonts)\/[\w.-]+\.(js|html|css|svg|woff2|json)$/.test(asset)) {
    try {
      const file = await readFile(new URL('../public' + asset, import.meta.url));
      return res.writeHead(200, { 'Content-Type': mime[asset.split('.').at(-1)] }).end(file);
    } catch { /* 404 below */ }
  }
  res.writeHead(404).end();
});

const dir = process.env.VISUAL_DIR || 'test-results/visual';
const failures = [];
let screenshots = 0;

async function check(browser, base, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', locale: 'ru-RU', serviceWorkers: 'block' });
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === base) return route.continue();
    failures.push('External HTTP request blocked');
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => { failures.push(e.message); console.error(e.message); });
  page.on('response', r => { if (!r.ok()) failures.push(r.status() + ' ' + new URL(r.url()).pathname); });
  const click = selector => page.locator(selector).first().click();
  const action = name => click('[data-action="' + name + '"]:visible');
  const snap = async name => {
    const id = width + '-' + name;
    const defects = await page.evaluate(async () => {
      await document.fonts.ready;
      const issues = [];
      const dialog = document.querySelector('#drawer[open]');
      const root = dialog || document;
      if (!dialog && document.querySelectorAll('.orders-table tbody tr').length) {
        const row = root.querySelector('.orders-table tbody tr');
        if (row.offsetHeight < 58) issues.push('order row below 58px');
      }
      const targets = [document.documentElement, ...root.querySelectorAll('.drawer-content, .order-card, .drawer-header, .drawer-footer, .stage-trigger, .stage-label, .order-stage, .orders-scroll, .table-scroll:has(.adaptive-table), .columns-editor, .choice-menu, .btn, .order-metric, .order-deadline, .order-paid, .desk-cell-value')];
      for (const el of targets) {
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          issues.push((el.className || el.tagName) + ' overflows by ' + (el.scrollWidth - el.clientWidth));
      }
      const h1 = root.querySelector('h1');
      const filter = root.querySelector('#orders-filter-toggle')?.getBoundingClientRect();
      const columns = root.querySelector('.desk-column-menu summary')?.getBoundingClientRect();
      if (filter && columns && Math.abs(filter.top + filter.bottom - columns.top - columns.bottom) > 2)
        issues.push('column settings detached from filters');
      const issue = root.querySelector('.order-card-actions > [data-action=issue]');
      if (issue?.nextElementSibling && innerWidth <= 530) {
        const a = issue.getBoundingClientRect();
        const b = issue.nextElementSibling.getBoundingClientRect();
        if (a.right > b.left || Math.abs(a.top + a.bottom - b.top - b.bottom) > 2)
          issues.push('order actions overlap or have different rows');
      }
      const menu = root.querySelector('.desk-mobile-menu')?.getBoundingClientRect();
      if (h1 && menu?.width) {
        const range = document.createRange();
        range.selectNodeContents(h1);
        const text = range.getBoundingClientRect();
        if (text.left < menu.right && text.top < menu.bottom) issues.push('navigation covers title');
      }
      for (const popup of root.querySelectorAll('details[open] .order-doc-items')) {
        const bounds = popup.getBoundingClientRect();
        if (bounds.left < 0 || bounds.right > innerWidth) issues.push('offscreen document menu');
      }
      for (const text of root.querySelectorAll('.stage-trigger > span, .order-stage .choice-trigger > span:first-child')) {
        const a = text.getBoundingClientRect();
        const b = text.parentElement.getBoundingClientRect();
        if (!a.width) continue;
        if (Math.abs(a.left + a.right - b.left - b.right) > 2 || Math.abs(a.top + a.bottom - b.top - b.bottom) > 2)
          issues.push('off-center status ' + text.textContent);
        if (text.scrollWidth > text.clientWidth + 1 || text.scrollHeight > text.clientHeight + 1)
          issues.push('clipped status ' + text.textContent);
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const line of range.getClientRects()) {
          if (Math.abs(line.left + line.right - b.left - b.right) > 2) issues.push('off-center text line ' + text.textContent);
        }
      }
      return [...new Set(issues)];
    });
    if (defects.length) failures.push(id + ' ' + defects.join(', '));
    // Keep the floating menu open and show the actual viewport after scrolling to the last row.
    const fullPage = !['status-menu', 'long-values'].includes(name) && !await page.locator('dialog[open]').count();
    await page.screenshot({ path: join(dir, id + '.png'), animations: 'disabled', fullPage });
    screenshots++;
  };
  const nav = async (name, capture = true) => {
    if (await page.locator('.desk-mobile-menu').isVisible()) await action('mobile');
    if (['payroll', 'transactions'].includes(name)) {
      if (await page.locator('.desk-compact-finance').isVisible()) await click('.desk-compact-finance summary');
      await click('[data-action="finance-section"][data-tab="' + name + '"]:visible');
    } else await click('nav [data-page="' + name + '"]');
    if (name === 'overview') await page.waitForSelector('#month-overview .stat-value');
    if (name === 'reports') await page.waitForSelector('.report-table');
    if (name === 'archive') await page.waitForSelector('[data-action="archive-record"]');
    if (name === 'settings') {
      await page.waitForSelector('.staff-row');
      await page.waitForSelector('#smart48-status [role=status] strong');
    }
    if (capture) await snap(name);
  };
  const verifyOverview = async () => {
    // A previous search and master must not narrow a dashboard link.
    await action('order-filters');
    await page.selectOption('#master-filter', state.settings.employees[0], { force: true });
    await page.selectOption('#location-filter', 'Мастерская', { force: true });
    await page.fill('#main-search', 'Анна');
    await page.waitForFunction(() => document.querySelectorAll('.orders-table tbody tr').length === 4);
    const expected = {
      repair: [0, 1, 2, 3, 8, 9, 10, 11, 16], waiting: [2, 10], ready: [4, 12], due: [0, 1, 2, 4, 8, 11, 12, 16],
    };
    for (const [status, ids] of Object.entries(expected)) {
      await nav('overview', status === 'repair');
      const metric = page.locator('[data-order-status="' + status + '"]');
      assert.equal(await metric.locator('.stat-value').textContent(), status === 'due' ? rub(1761219) : String(ids.length));
      await metric.click();
      assert.equal(await page.locator('.orders-tab[aria-selected="true"]').getAttribute('data-status'), status);
      assert.equal(await page.inputValue('#main-search'), '');
      assert.equal(await page.locator('#orders-filter-toggle').getAttribute('aria-expanded'), 'false');
      const incoming = await page.locator('.orders-table tbody tr').evaluateAll(rows => rows.map(row => row.dataset.id));
      assert.deepEqual(incoming, ids.map(id => 'o' + id));
      await snap('from-' + status);
      await action('order-filters');
      assert.equal(await page.inputValue('#master-filter'), '');
      assert.equal(await page.inputValue('#location-filter'), '');
      await action('order-filters');
      await click('.orders-tab[data-status="all"]');
      assert.equal(await page.locator('.orders-table tbody tr').count(), state.orders.length);
    }
  };
  const close = async () => {
    await click('dialog[open] [data-action="close"]');
    await page.locator('dialog').waitFor({ state: 'hidden' });
  };
  const modal = async (name, nested) => {
    await action(name);
    await page.waitForSelector('dialog[open] .drawer-content');
    await snap(name);
    if (nested) await nested();
    await close();
  };
  try {
    await page.goto(base);
    await page.waitForSelector('.orders-table tbody tr');
    await page.waitForSelector('.order-archive-status:empty', { state: 'attached' });
    await snap('orders');
    await action('status-menu');
    await page.waitForSelector('#status-popover [role=menuitem]');
    await snap('status-menu');
    assert.ok(await page.locator('#status-popover').isVisible(), 'Status menu closed during capture');
    await page.keyboard.press('Escape');
    await action('order-filters');
    await snap('filters');
    await action('order-filters');
    await click('.columns-menu summary');
    await snap('columns');
    await page.keyboard.press('Escape');
    await click('[data-status="all"]');
    await snap('all');
    const order = id => page.locator('.orders-table tr[data-id="' + id + '"]');
    assert.equal(await order('o0').locator('.order-deadline time').textContent(), '15.01.2024');
    assert.equal(await order('o0').locator('.order-deadline .overdue').textContent(), 'Просрочен');
    assert.equal(await order('o1').locator('.order-deadline .today').textContent(), 'Сегодня');
    assert.equal(await order('o5').locator('.order-deadline').count(), 0);
    assert.equal(await order('o0').locator('.order-paid').textContent(), 'Оплачено 1 500');
    assert.equal(await order('o1').locator('.order-paid').count(), 0);
    assert.equal(await order('o16').locator('.order-paid').textContent(), 'Оплачено 98 765 420');
    await order('o16').scrollIntoViewIfNeeded();
    await snap('long-values');
    await click('.order-link[data-id=o16]');
    await snap('long-order');
    await close();
    await click('.order-link[data-id=o11]');
    await snap('repair-order');
    await close();
    await click('.order-link[data-id=o3]');
    await snap('paid-order');
    await close();
    await order('o0').scrollIntoViewIfNeeded();
    await modal('intake', async () => {
      await page.locator('#intake-form').evaluate(form => form.parentElement.scrollTop = form.scrollHeight);
      await snap('intake-bottom');
    });
    await modal('order', async () => {
      await click('.order-stage .choice-trigger');
      await snap('stage-options');
      await page.keyboard.press('Escape');
      await click('.order-doc-menu summary');
      await snap('docs');
      await click('.order-doc-menu summary');
      await click('#order-tab-info');
      await snap('order-info');
      await action('order-device-edit');
      await snap('device-edit');
    });
    await click('.order-link[data-id=o1]');
    await click('.order-stage .choice-trigger');
    await snap('short-stage-options');
    await page.keyboard.press('Escape');
    await close();
    await action('order');
    await click('.order-doc-menu summary');
    await action('print');
    await snap('print-preview');
    await close();
    await action('order');
    await click('.order-add-menu summary');
    await snap('order-add-menu');
    await action('order-parts');
    await page.waitForSelector('dialog .quote-row');
    await snap('order-parts');
    await close();
    for (const name of ['order-pay', 'order-edit', 'order-work', 'order-return', 'order-delete', 'order-refund']) {
      await action('order');
      await action(name);
      await snap(name);
      await close();
    }
    await action('order');
    await action('issue');
    const issue = page.locator('#order-issue-form');
    const issueSubmit = page.locator('button[form="order-issue-form"]');
    await issue.locator('[name=confirmStage]').waitFor();
    assert.ok(await issueSubmit.isDisabled());
    await snap('issue');
    await issue.locator('[name=confirmStage]').check();
    await issue.locator('[name=paymentMethod]').selectOption('split', { force: true });
    await issue.locator('[name=cash]').fill('2000');
    assert.ok(await issueSubmit.isDisabled());
    await issue.locator('[name=bank]').fill('3000');
    assert.ok(await issueSubmit.isEnabled());
    await issue.locator('[data-issue-message]').scrollIntoViewIfNeeded();
    await snap('issue-split');
    await close();
    await verifyOverview();
    await nav('sales');
    await modal('sale-new');
    await modal('sale-detail', async () => {
      await action('sale-refund');
      await page.waitForSelector('#sale-refund-form [name^="qty-"]');
      assert.ok(await page.locator('#sale-refund-form [name^="restock-"]').isChecked());
      await snap('sale-refund');
      const refundSubmit = page.locator('button[form="sale-refund-form"]');
      assert.ok(await refundSubmit.isDisabled());
      await page.fill('#sale-refund-form [name^="qty-"]', '1');
      assert.equal(await page.locator('#sale-refund-amount').textContent(), rub(440000));
      assert.ok(await refundSubmit.isDisabled());
      await page.fill('#sale-refund-form [name=reason]', 'Клиент вернул товар без повреждений');
      assert.ok(await refundSubmit.isEnabled());
      await page.locator('#sale-refund-amount').scrollIntoViewIfNeeded();
      await snap('sale-refund-total');
    });
    await nav('stock');
    await modal('stock-intake');
    await modal('stock-detail', async () => { await action('stock-writeoff'); await snap('stock-writeoff'); });
    await click('[data-tab="movements"]');
    await snap('movements');
    await nav('parts');
    await modal('catalog-import');
    await nav('purchases');
    await modal('purchase-detail', async () => {
      await action('purchase-pay');
      await snap('purchase-pay');
    });
    await modal('purchase-receive');
    await nav('finance');
    for (const name of ['finance-contribution', 'finance-expense', 'finance-transfer']) await modal(name);
    await nav('payroll');
    await modal('order-payroll');
    await modal('payroll-pay');
    await nav('transactions');
    await nav('reports');
    await nav('clients');
    await modal('client');
    await nav('archive');
    await modal('archive-record');
    await nav('settings');
    assert.equal(await page.locator('#smart48-status [role=status] strong').textContent(), 'Проверок пока не было');
    await click('[data-transfer="import"]');
    await snap('import');
    await click('[data-transfer="preview"]');
    await page.waitForSelector('#transfer-status.transfer-error');
    await snap('import-empty');
    await page.setInputFiles('#transfer-file', {
      name: 'test-clients.csv', mimeType: 'text/csv',
      buffer: Buffer.from('name;phone\nТестовый клиент;0000001\nТестовый клиент;0000001\n;0000002'),
    });
    await click('[data-transfer="preview"]');
    await page.waitForSelector('.transfer-issues');
    await snap('import-preview');
    await click('[data-transfer="cancel"]');
    await click('[data-staff="create"]');
    await snap('staff-create');
    await click('[data-staff="cancel"]');
    await click('[data-staff="update"]');
    await snap('staff-edit');
    await click('[data-staff="disable"]');
    await snap('staff-confirmation');
    await click('[data-staff="cancel"]');
    for (const name of ['help', 'activity']) {
      if (await page.locator('.desk-mobile-menu').isVisible() && !await page.locator('.desk-sidebar').isVisible()) await action('mobile');
      await modal(name);
    }
  } catch (error) {
    await page.screenshot({ path: join(dir, width + '-blocked.png') });
    throw error;
  } finally { await context.close(); }
}

await mkdir(dir, { recursive: true });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  const base = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined, headless: true, args: ['--disable-background-networking'] });
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [900, 720], [1104, 720], [1280, 800], [1440, 900]]) {
    await check(browser, base, width, height);
    console.log('Checked', width, 'x', height);
  }
  console.log(screenshots, 'screenshots in', dir);
  assert.deepEqual([...new Set(failures)], []);
} finally {
  await browser?.close();
  server.close();
}
