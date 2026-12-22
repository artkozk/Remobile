import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { rub } from '../public/remobile/shared.js';
import { server, state } from './visual-fixture.mjs';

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
        if (row.offsetHeight < 51) issues.push('order row below two 18px lines plus padding and divider');
      }
      const targets = [document.documentElement, ...root.querySelectorAll('.drawer-content, .order-card, .drawer-header, .drawer-footer, .stage-trigger, .stage-label, .order-stage, .orders-scroll, .table-scroll:has(.adaptive-table), .columns-editor, .choice-menu, .btn, .order-metric, .order-deadline, .order-paid, .desk-cell-value')];
      for (const el of targets) {
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          issues.push((el.className || el.tagName) + ' overflows by ' + (el.scrollWidth - el.clientWidth));
      }
      const h1 = root.querySelector('h1');
      const filter = root.querySelector('#orders-filter-toggle')?.getBoundingClientRect();
      const columns = root.querySelector('.desk-column-menu summary')?.getBoundingClientRect();
      const desktop = matchMedia('(min-width:1280px)').matches;
      const reference = desktop ? root.querySelector('.orders-scroll')?.getBoundingClientRect() : filter;
      if (reference && columns) {
        const center = desktop ? reference.top + 20 : (reference.top + reference.bottom) / 2;
        if (Math.abs(center - (columns.top + columns.bottom) / 2) > 1)
          issues.push('column settings displaced from '+(desktop?'table header':'filters'));
        if (desktop && Math.abs(reference.right - columns.right) > 2)
          issues.push('column settings displaced from right edge');
      }
      const issueButtons = root.querySelectorAll('.order-card [data-action=issue]');
      if (issueButtons.length) {
        const [issue] = issueButtons;
        const footer = issue.closest('.order-card-footer .order-footer-actions');
        const a = issue.getBoundingClientRect();
        if (issueButtons.length !== 1 || !footer || !a.width || !a.height || a.bottom > innerHeight + 1 ||
            a.top < 0 || Math.abs(footer.getBoundingClientRect().left - a.left) > 1)
          issues.push('issue action missing from visible left edge of order footer');
        for (const other of footer?.querySelectorAll('button:not([data-action=issue])') || []) {
          const b = other.getBoundingClientRect();
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            issues.push('issue action overlap '+other.dataset.action+' '+[a.left,a.top,a.right,a.bottom,b.left,b.top,b.right,b.bottom].join(' '));
        }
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
        const b = getComputedStyle(text).backgroundColor === 'rgba(0, 0, 0, 0)' ? text.parentElement.getBoundingClientRect() : a;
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
      await page.waitForSelector('.staff-row',{state:'attached'});
      await page.waitForSelector('#smart48-status [role=status] strong',{state:'attached'});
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
      if(status==='ready'){
        await click('.shift-link[data-page=orders]');
        await click('.orders-tab[data-status=ready]');
      }else{
        const metric=page.locator(status==='repair'?'.shift-link[data-page=orders]':'[data-order-status="'+status+'"]');
        const count=status==='repair'?page.locator('.shift-ring strong'):metric.locator('strong');
        assert.equal(await count.textContent(),status==='due'?rub(1761219):String(ids.length));
        await metric.click();
      }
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
    await page.locator('#drawer').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('dialog[open]').count(),0);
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
    if(process.env.VISUAL_CASE==='order-controls'){
      await action('order-filters');await snap('filters');await action('order-filters');
      await click('.columns-menu summary');await snap('columns');
      return;
    }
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
    assert.equal(await order('o0').locator('.order-deadline .overdue').textContent(), 'Срок ремонта истёк');
    assert.equal(await order('o1').locator('.order-deadline .today').textContent(), 'Срок сегодня');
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
    await action('print-preview');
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
      if (['order-return', 'order-delete', 'order-refund'].includes(name)) await click('.order-more-menu summary');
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
    await action('quote-model');
    await page.waitForSelector('#parts-model .quote-row');
    assert.notEqual(await page.locator('#main-search').getAttribute('aria-expanded'),'true');
    await snap('parts-result');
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
    // This fixture contains no approved payables. Payment is exercised by
    // the dedicated payroll test with a settled order and a specific period.
    assert.equal(await page.locator('[data-action=payroll-pay]').count(),0);
    for(const tab of ['statistics','settings']){
      await click('[data-action=payroll-tab][data-tab='+tab+']');
      await snap('payroll-'+tab);
    }
    await nav('transactions');
    await nav('reports');
    await nav('clients');
    await modal('client');
    await nav('archive');
    await modal('archive-record');
    await nav('settings');
    for (const tab of ['service','launch','integrations']) {
      await click('[data-settings-tab="'+tab+'"]');
      await snap('settings-'+tab);
    }
    assert.equal(await page.locator('#smart48-status [role=status] strong').textContent(), 'Проверок пока не было');
    await click('[data-settings-tab=transfer]');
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
    await click('[data-settings-tab=staff]');
    await snap('settings-staff');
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
