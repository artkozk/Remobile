/** Parse a user-provided Smart-48 HTML file. This module performs no network I/O. */
const classHas = (value, name) => String(value || '').split(/\s+/).includes(name);

export function decodeHtml(value) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', thinsp: ' ', ensp: ' ', emsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', rub: '₽' };
  return String(value || '').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (full, entity) => {
    if (!entity.startsWith('#')) return entities[entity.toLowerCase()] ?? full;
    const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\ufffd';
  });
}

function cleanHtml(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
}
function plainText(value) { return decodeHtml(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim(); }
function attributes(value) {
  const result = Object.create(null);
  for (const item of value.matchAll(/(?:^|\s)([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) result[item[1].toLowerCase()] = decodeHtml(item[2] ?? item[3] ?? item[4]);
  return result;
}
function elementByClass(html, tag, className) {
  const regex = new RegExp(`<${tag}\\b([^>]*)>`, 'gi');
  for (const match of html.matchAll(regex)) {
    if (!classHas(attributes(match[1]).class, className)) continue;
    const rest = html.slice(match.index + match[0].length);
    const close = new RegExp(`<\\/${tag}\\s*>`, 'i').exec(rest);
    if (close) return rest.slice(0, close.index);
  }
  return null;
}
function textByClass(html, tag, className) {
  const value = elementByClass(html, tag, className);
  return value === null ? null : plainText(value);
}
export function parseRub(value) {
  if (value === null || value === undefined) return null;
  const clean = decodeHtml(value).replace(/(?:₽|руб\.?|р\.)\s*$/iu, '').trim().replace(/[\u00a0\u202f\u2009]/g, ' ');
  if (!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d{1,2})?$/.test(clean)) return null;
  const number = Number(clean.replace(/ /g, '').replace(',', '.'));
  return Number.isFinite(number) && number > 0 && number <= 10000000 ? Math.round(number * 100) / 100 : null;
}
function priceFields(card) {
  const special = textByClass(card, 'span', 'price-new') ?? textByClass(card, 'p', 'special-price');
  const regular = textByClass(card, 'p', 'regular-price');
  if (special !== null) return { purchaseRub: parseRub(special), listPriceRub: parseRub(regular) };
  return { purchaseRub: parseRub(regular ?? textByClass(card, 'span', 'price')), listPriceRub: null };
}
export function classifyName(name) {
  const normalized = name.toLowerCase().replace(/ё/g, 'е');
  const modelNames = [...new Set([...name.matchAll(/\biphone\s*(\d{1,2})(?:\s*(pro\s*max|pro|plus|mini))?\b/gi)].map(m => `Apple iPhone ${m[1]}${m[2] ? ' ' + m[2].replace(/\s+/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : ''}`))];
  for(const match of name.matchAll(/\bsamsung\s+(?:galaxy\s+)?((?:[samf]\s*\d{1,3}|z\s*(?:fold|flip)\s*\d{1,2})(?:\s*(?:ultra|plus|fe|lite|4g|5g))*)\b/gi)) {
    const model=match[1].replace(/^([samf])\s+(\d)/i,'$1$2').replace(/\s+/g,' ').toUpperCase().replace(/ULTRA/g,'Ultra').replace(/PLUS/g,'Plus').replace(/LITE/g,'Lite').replace(/FOLD/g,'Fold').replace(/FLIP/g,'Flip');
    modelNames.push(`Samsung Galaxy ${model}`);
  }
  for(const match of name.matchAll(/\bhonor\s+((?:x\s*\d{1,3}[a-z]?|\d{1,3}[a-z]{0,2}|(?:magic|play)\s*\d{1,2})(?:\s*(?:pro|plus|lite|4g|5g))*)\b/gi)) {
    const model=match[1].replace(/^x\s*/i,'X').replace(/\s+/g,' ').replace(/pro/gi,'Pro').replace(/plus/gi,'Plus').replace(/lite/gi,'Lite').replace(/^X(\d+)([a-z])/i,(_,digits,suffix)=>`X${digits}${suffix.toLowerCase()}`);
    modelNames.push(`HONOR ${model}`);
  }
  let serviceId = 'other';
  if (/^дисплей(?:\s|$)/iu.test(name)) serviceId = 'display';
  else if (/^аккумулятор/iu.test(name)) serviceId = 'battery';
  else if (/^защитное стекло/iu.test(name)) serviceId = 'glass';
  else if (/^задняя крышка|^корпус/iu.test(name)) serviceId = 'housing';
  else if (/^шлейф/iu.test(name)) serviceId = 'flex';
  else if (/^камера/iu.test(name)) serviceId = 'camera';
  else if (/^(?:плата|материнская плата)/iu.test(name)) serviceId = 'board';
  let grade = serviceId === 'glass' ? 'glass' : serviceId === 'display' ? 'unclassified' : 'component';
  if (serviceId === 'display') {
    if (/in[ -]?cell|инселл|инцелл/.test(normalized)) grade = 'incell';
    else if (/hard\s*oled/.test(normalized)) grade = 'hardoled';
    else if (/soft\s*oled/.test(normalized)) grade = 'softoled';
    else if (/ориг/.test(normalized) && /заменено стекло|перекле|восстанов/.test(normalized)) grade = 'ref';
    else if (/service\s*pack|сервис[ -]?пак/.test(normalized)) grade = 'servicepack';
    else if (/ориг/.test(normalized) && /завод/.test(normalized)) grade = 'original';
    else if (/\blcd\b|\btft\b/.test(normalized)) grade = 'lcd';
  }
  const supplierFrame = serviceId !== 'display' ? 'none' : /без рамк/.test(normalized) ? 'without' : /в рамк|с рамк/.test(normalized) ? 'with' : 'unknown';
  const color = /\((черн(?:ый|ая)|бел(?:ый|ая)|син(?:ий|яя)|красн(?:ый|ая)|зелен(?:ый|ая)|желт(?:ый|ая)|золот(?:ой|ая)|сер(?:ый|ая)|фиолетов(?:ый|ая))\)/u.exec(normalized)?.[1] || null;
  const appleDisplay = serviceId === 'display' && modelNames.length > 0;
  return { modelNames, serviceId, grade, supplierFrame, color, frameNeedsReview: appleDisplay && supplierFrame === 'with', excludedByWorkshop: appleDisplay && ['incell', 'lcd'].includes(grade), rareGrade: ['original', 'servicepack'].includes(grade) };
}

export function parseSmart48Html(input, options = {}) {
  if (typeof input !== 'string' || input.length > 10000000) throw new Error('Ожидается локальный HTML-файл до 10 МБ.');
  const html = cleanHtml(input);
  const baseMatch = /<base\b([^>]*)>/i.exec(html);
  const base = baseMatch ? attributes(baseMatch[1]).href : null;
  if (base) { let hostname; try { hostname = new URL(base).hostname; } catch { throw new Error('Некорректный адрес источника.'); } if (!['smart-48.ru', 'www.smart-48.ru'].includes(hostname)) throw new Error('Этот файл относится к другому поставщику.'); }
  const starts = [];
  for (const match of html.matchAll(/<div\b([^>]*)>/gi)) {
    const attrs = attributes(match[1]);
    const id = /^prod(\d+)_wrap$/.exec(attrs.id || '');
    if (id && classHas(attrs.class, 'product-layout')) starts.push({ start: match.index, productId: id[1] });
  }
  if (!starts.length) throw new Error('В файле не найдены карточки Smart-48. Возможно, сохранена страница входа или пустая выдача.');
  const parts = [], errors = [], seen = new Map();
  for (let i = 0; i < starts.length; i++) {
    const { start, productId } = starts[i];
    const card = html.slice(start, starts[i + 1]?.start ?? html.length);
    const name = textByClass(card, 'h4', 'product-name');
    const sku = textByClass(card, 'div', 'product_model')?.replace(/^код\s*:\s*/iu, '').trim();
    const { purchaseRub, listPriceRub } = priceFields(card);
    if (!name || !sku || purchaseRub === null) { errors.push({ productId, reason: !name ? 'missing_name' : !sku ? 'missing_sku' : 'missing_or_invalid_price' }); continue; }
    const availabilityText = textByClass(card, 'p', 'text-available');
    const availability = /нет в наличии|отсутствует/iu.test(availabilityText || '') ? 'out_of_stock' : /в наличии/iu.test(availabilityText || '') ? 'in_stock' : /в пути/iu.test(availabilityText || '') ? 'in_transit' : /под заказ/iu.test(availabilityText || '') ? 'on_order' : 'unknown';
    const item = {
      supplierId: 'smart48', supplierProductId: productId, sku, name, ...classifyName(name), purchaseRub, listPriceRub,
      availability, availabilityText, stockQuantity: null,
      availabilityMarker: textByClass(card, 'div', 'aval-product-quantity'),
      inTransitMarker: textByClass(card, 'div', 'aval-productinpath-quantity'),
      productUrl: `https://smart-48.ru/index.php?route=product/product&product_id=${productId}`,
      cartButtonPresent: new RegExp(`cart\\.add\\(\\s*['"]${productId}['"]`).test(card),
      priceScope: options.priceScope === 'public' ? 'public' : 'unknown', capturedAt: options.capturedAt || null
    };
    const previous = seen.get(productId);
    if (previous) { if (previous.sku !== sku || previous.purchaseRub !== purchaseRub || previous.name !== name) throw new Error(`Противоречивые карточки одного товара: ${productId}`); continue; }
    seen.set(productId, item); parts.push(item);
  }
  const pageText = plainText(html);
  const pagination = /Показано\s+с\s+(\d+)\s+по\s+(\d+)\s+из\s+([\d ]+)\s*\(всего\s+(\d+)\s+страниц/iu.exec(pageText);
  return {
    schemaVersion: 1, supplierId: 'smart48', sourceType: 'user-provided-html', parsedAt: new Date().toISOString(), capturedAt: options.capturedAt || null,
    priceScope: options.priceScope === 'public' ? 'public' : 'unknown', liveConnection: false,
    title: plainText(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || ''),
    pagination: pagination ? { from: Number(pagination[1]), to: Number(pagination[2]), total: Number(pagination[3].replace(/ /g, '')), pageCount: Number(pagination[4]), completeCatalog: false } : null,
    partCount: parts.length, parts, errors,
    warnings: ['Цены относятся к присланной странице; автоматического обновления нет.', 'Точное количество не установлено: скрытые маркеры наличия не считаются остатком в штуках.', 'Для iPhone фраза «в рамке» требует сопоставления с критерием рамки сервиса.']
  };
}

export function toReviewCsv(snapshot) {
  const columns = ['supplierId', 'sku', 'supplierProductId', 'name', 'modelNames', 'serviceId', 'grade', 'supplierFrame', 'frameNeedsReview', 'color', 'purchaseRub', 'availability', 'stockQuantity', 'priceScope', 'excludedByWorkshop', 'rareGrade', 'productUrl'];
  const escape = value => { const text = Array.isArray(value) ? value.join(' | ') : value === null || value === undefined ? '' : String(value); return `"${text.replace(/"/g, '""')}"`; };
  return '\ufeff' + [columns.map(escape).join(';'), ...snapshot.parts.map(part => columns.map(c => escape(part[c])).join(';'))].join('\r\n') + '\r\n';
}
