import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';


import { emptyState } from '../server/domain.mjs';
import { applySale } from '../server/sales.mjs';
import { periodFor, summarizePeriods } from '../public/remobile/report-data.js';
import { today } from '../public/remobile/ui-utils.js';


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
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff: 'font/woff', woff2: 'font/woff2', json: 'application/json' };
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
  if (pathname === '/api/staff/invitations') return json({ invitations: [] });
  if (pathname === '/api/workspace') return json({ state, session: owner, revision: 1, orders: [], legacyCounts: state.legacyCounts });
  if (pathname === '/api/reports') return json(summarizePeriods(state, [], periodFor('month'),{daily:searchParams.get('daily')==='1'}));
  if (pathname === '/api/finance/history') return json({records:[]});
  if (pathname === '/api/migration') return json(searchParams.has('id') ? { record } : { records: [record], total: 1 });
  if (pathname === '/api/suppliers/smart48/status') return json({ status: 'pending', channel: 'account' });
  if (pathname === '/api/suppliers') return json({ offers: [], suppliers: [] });
  const asset = pathname === '/' ? '/remobile/index.html' : pathname;
  if (/^\/(remobile|fonts)\/[\w.-]+\.(js|html|css|svg|woff2?|json)$/.test(asset)) {
    try {
      const file = await readFile(new URL('../public' + asset, import.meta.url));
      return res.writeHead(200, { 'Content-Type': mime[asset.split('.').at(-1)] }).end(file);
    } catch { /* 404 below */ }
  }
  res.writeHead(404).end();
});
export { server, state, owner };
