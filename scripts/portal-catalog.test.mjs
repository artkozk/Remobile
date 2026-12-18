import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { verifyCatalog } from './portal-catalog.mjs'

const source = JSON.parse(await readFile(new URL('../server/portal/catalog.json', import.meta.url), 'utf8'))
const getPage = (data, path) => data.pages.find(page => page.path === path)
const firstModel = data => data.pages.find(page => page.kind === 'model')

test('Ссылки, структура прайса и подписи локальных медиа сохранены', async () => {
  await verifyCatalog(source)
  const tablets = getPage(source, '/remont-planshetov/')
  assert.deepEqual(tablets.children, ['/remont-planshetov/ipad/', '/remont-planshetov/samsung-tab/'])
  const ipad = getPage(source, tablets.children[0])
  assert(ipad.previews.every(row => getPage(source, row.path).parent === ipad.path))
})

test('Условия цены и статусы доступности сохранены как текст', () => {
  const values = new Set(source.pages.flatMap(page => page.services.map(row => row.price)))
  for (const price of ['от 4 000 ₽', 'по диагностике', 'нет в продаже']) assert(values.has(price), price)
  const page = getPage(source, '/remont-telefonov/iphone/iphone-16-pro-max/')
  assert.equal(page.services.find(row => row.name === 'Замена экрана (оригинал)').price, 'от 4 000 ₽')
})

test('Разные цены на общей странице и в карточке не заменены друг другом', () => {
  const brand = getPage(source, '/remont-konsolej/gamepads/')
  const model = getPage(source, '/remont-konsolej/gamepads/dualsense/')
  const price = item => item.services.find(row => row.name === 'Чистка геймпада').price
  assert.equal(price(brand.previews.find(row => row.path === model.path)), '500 ₽')
  assert.equal(price(model), '800 ₽')
})

for (const [label, change] of [
  ['пропавшая модель', data => data.pages.splice(data.pages.indexOf(firstModel(data)), 1)],
  ['дублированная страница', data => data.pages.push(firstModel(data))],
  ['ссылка на чужой сайт', data => { data.contacts.map = 'https://example.invalid/' }],
  ['выход за каталог', data => { data.media[0].source = '/img/../other.webp' }],
  ['повреждённое изображение', data => { data.media[0].sha256 = 'f'.repeat(64) }],
  ['услуга без цены', data => { firstModel(data).services[0].price = '' }],
  ['нулевая цена вместо статуса', data => { firstModel(data).services[0].price = '0 ₽' }],
  ['HTML вместо суммы', data => { firstModel(data).services[0].price = '<span>500 ₽</span>' }],
]) {
  test('Проверка отклоняет ошибку «' + label + '»', async () => {
    const data = structuredClone(source)
    change(data)
    await assert.rejects(verifyCatalog(data), { code: 'ERR_ASSERTION' })
  })
}
