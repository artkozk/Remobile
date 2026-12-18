// Manual, one-way migration from the workshop's public site. Never run on a web request.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { load } from 'cheerio'

const root = fileURLToPath(new URL('../', import.meta.url))
const cache = join(root, 'tmp-portal-source')
const output = join(root, 'server/portal/catalog.json')
const media = join(root, 'public/portal/media')
const origin = 'https://remobile48.ru'
const pathRE = /^\/(?:[a-z0-9][a-z0-9-]*\/){0,3}$/
const assetRE = /^\/(?:favicon\.(?:png|ico)|img\/(?:(?:models|gallery)\/)?[a-z0-9][a-z0-9.-]*\.(?:webp|png|jpg))$/
const normalized = s => s.replace(/\s+/g, ' ').trim()
const txt = el => normalized(el.text())
const unique = xs => [...new Set(xs)]
const digest = data => createHash('sha256').update(data).digest('hex')

async function fetchFile(path, format) {
  assert(pathRE.test(path) || assetRE.test(path) || /^\/sitemap-(index|\d+)\.xml$/.test(path), path)
  // One connection at a time, no cookies, no embedded content, no cross-site redirects.
  for (let attempt = 0; ; attempt++) {
    await delay(attempt ? 2500 * attempt : 290)
    let response
    try {
      response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(25000) })
    } catch (error) {
      if (attempt === 2) throw error
      continue
    }
    if (!response.ok) {
      await response.body?.cancel()
      if (response.status >= 500 && attempt < 2) continue
      throw new Error(path + ' HTTP ' + response.status)
    }
    const limit = format === 'image' ? 8 * 1024 ** 2 : 1024 ** 2
    const type = response.headers.get('content-type')?.split(';')[0]
    assert(type?.includes(format), path + ' unexpected type ' + type)
    assert(Number(response.headers.get('content-length')) <= limit, path)
    const chunks = []
    let size = 0
    for await (const chunk of response.body) {
      size += chunk.length
      assert(size <= limit, path)
      chunks.push(chunk)
    }
    return Buffer.concat(chunks)
  }
}

async function sitemap(name) {
  const $ = load(await fetchFile(name, 'xml'), { xml: true })
  return $('loc').toArray().map(node => {
    const url = txt($(node))
    assert(url.startsWith(origin + '/'))
    return url.slice(origin.length)
  })
}

async function snapshot() {
  const paths = []
  for (const map of await sitemap('/sitemap-index.xml')) {
    assert.match(map, /^\/sitemap-\d+\.xml$/)
    paths.push(...await sitemap(map))
  }
  assert(paths.length <= 250 && unique(paths).length === paths.length)
  const pages = {}
  for (const path of paths) {
    assert.match(path, pathRE)
    const $ = load(await fetchFile(path, 'html'))
    const canonical = $('link[rel="canonical"]').attr('href')
    const title = txt($('title'))
    const description = $('meta[name="description"]').attr('content')
    const keywords = $('meta[name="keywords"]').attr('content')
    const icon = $('link[rel="icon"][type="image/png"]').attr('href')
    const ico = $('link[rel="icon"][type="image/x-icon"]').attr('href')
    const openGraph = $('meta[property="og:image"]').attr('content')
    const serviceOptions = path === '/' ? lines($, $('#form-service option')) : undefined
    $('script,style,svg,noscript,iframe,form,#contact-form,object,embed,template').remove()
    const links = unique($('a[href]').toArray().map(el => $(el).attr('href').split('#')[0])
      .map(href => href.startsWith(origin + '/') ? href.slice(origin.length) : href)
      .filter(href => href.startsWith('/')))
    const main = $('main')
    assert.equal(main.length, 1, path)
    main.find('*').each((_, el) => {
      for (const attr of Object.keys(el.attribs)) {
        if (!['href','src','alt'].includes(attr)) $(el).removeAttr(attr)
      }
    })
    pages[path] = { canonical, title, description, keywords, icon, ico, openGraph, links, serviceOptions, main: main.html() }
    if (Object.keys(pages).length % 25 === 0) console.log('Read', Object.keys(pages).length, '/', paths.length)
  }
  await mkdir(cache, { recursive: true })
  await writeFile(join(cache, 'pages.json'), JSON.stringify(pages))
  console.log('Read', paths.length, 'public pages')
}

async function sources() {
  return JSON.parse(await readFile(join(cache, 'pages.json'), 'utf8'))
}

function localPath(src) {
  assert.match(src, assetRE)
  const name = basename(src)
  assert(!/^(?:con|prn|aux|nul|com\d|lpt\d)\./i.test(name))
  return '/portal/media/' + name
}

function checkImage(src, data) {
  if (src.endsWith('.webp')) {
    assert.equal(data.subarray(0,4).toString(), 'RIFF', src)
    assert.equal(data.subarray(8,12).toString(), 'WEBP', src)
    assert.equal(data.readUInt32LE(4) + 8, data.length, src)
  } else if (src.endsWith('.png')) {
    assert.equal(data.subarray(0,8).toString('hex'), '89504e470d0a1a0a', src)
    assert.equal(data.subarray(-8,-4).toString(), 'IEND', src)
  } else if (src.endsWith('.ico')) {
    assert.equal(data.subarray(0,4).toString('hex'), '00000100', src)
    assert(data.readUInt16LE(4) > 0, src)
  } else {
    assert.equal(data.subarray(0,3).toString('hex'), 'ffd8ff', src)
    assert.equal(data.subarray(-2).toString('hex'), 'ffd9', src)
  }
}

async function assets(pages, refresh) {
  const {icon, ico, openGraph} = pages['/']
  assert(openGraph.startsWith(origin + '/img/'))
  const files = [icon, ico, openGraph.slice(origin.length)]
  for (const { main } of Object.values(pages)) {
    const $ = load(main)
    $('img').each((_, img) => { files.push($(img).attr('src')) })
  }
  const sources = unique(files)
  assert(sources.length <= 250)
  assert.equal(unique(sources.map(localPath)).length, sources.length, 'Duplicate file name')
  const manifest = []
  const destination = refresh ? join(cache, 'media') : media
  if (refresh) await mkdir(destination, {recursive:true})
  for (const src of sources) {
    const dest = join(destination, basename(src))
    const data = refresh ? await fetchFile(src, 'image') : await readFile(dest)
    checkImage(src, data)
    if (refresh) await writeFile(dest, data)
    manifest.push({ source:src, path:localPath(src), sha256:digest(data) })
    if (refresh && manifest.length % 25 === 0) console.log('Read',manifest.length,'/',sources.length,'images')
  }
  return manifest
}
const kinds = {
  '/':'home', '/garantiya/':'warranty', '/kontakty/':'contacts',
  '/politika-konfidencialnosti/':'privacy'
}
const kindOf = path => kinds[path] ?? ['category','brand','model'][path.split('/').length - 3]
const parentOf = path => path === '/' ? null : path.replace(/[^/]+\/$/, '')
const lines = ($, list) => list.toArray().map(el => txt($(el)))

function contactInfo(pages) {
  const $ = load(pages['/kontakty/'].main)
  const fields = Object.fromEntries($('li strong').toArray().map(label => {
    const field = txt($(label))
    return [field, txt($(label).closest('li')).split(field)[1].trim()]
  }))
  const home = load(pages['/'].main)
  const reviews = home('a[href*="/maps/org/"]').first().attr('href')
  const map = home('a[href*="/maps/org/"]').last().attr('href').split('?')[0]
  return {
    address:fields['Адрес:'], phone:fields['Телефон:'], hours:fields['Часы работы:'],
    tel:$('a[href^="tel:"]').attr('href'),
    whatsapp:$('a[href^="https://wa.me/"]').attr('href'),
    telegram:$('a[href^="https://t.me/"]').attr('href'),
    vk:$('a[href^="https://vk.me/"]').attr('href'),
    map, reviews
  }
}

function services($, path) {
  const mobile = $('section').eq(1)
  const desktop = $('section').eq(0)
  const result = []
  mobile.find('details').each((_, node) => {
    const rowGroup = $(node)
    const [,group,count] = lines($,rowGroup.find('summary span'))
    const rows = rowGroup.children('div').children('div')
    assert.equal(rows.length, Number(count), path)
    rows.each((_, el) => {
      const row = lines($,$(el).find('p'))
      assert.equal(row.length, 3, path)
      const [name,info,price] = row
      const [duration,warranty = ''] = info.split(' · гарантия ')
      result.push({name,price,duration,warranty,group})
    })
  })
  // Check the separate desktop and mobile layouts, without counting one service twice.
  const full = desktop.find('span').toArray().filter(el => txt($(el)).startsWith('⏱')).map((el, i) => {
    const row = $(el).parent().parent().parent()
    const duration = txt($(el)).replace(/^⏱ /u, '')
    const warranty = txt($(el).next('span')).replace(/^🛡 /u, '')
    if (duration !== result[i].duration) result[i].desktopDuration = duration
    if (warranty !== result[i].warranty) result[i].desktopWarranty = warranty
    return lines($,row.find('p'))
  })
  assert.deepEqual(full, result.map(({name,price}) => [name,price]), path)
  return result
}

function general($, page) {
  const section = $('section').first()
  if (page.kind === 'privacy') {
    page.intro = txt(section.find('p').first())
    section.find('h2').each((_,el) => {
      page.sections.push({title:txt($(el)),paragraphs:lines($,$(el).nextUntil('h2','p'))})
    })
    assert.equal(1 + page.sections.flatMap(s=>s.paragraphs).length, section.find('p').length)
  }
  if (page.kind === 'warranty') {
    page.intro = txt(section.find('p').first())
    page.terms = section.find('tbody tr').toArray().map(tr => {
      const [name,warranty] = lines($,$(tr).find('td'))
      return {name,warranty}
    })
    page.sections.push({title:txt(section.find('h2')),paragraphs:lines($,section.find('li')).map(s => s.replace(/^[✅❌] /u,''))})
  }
  if (page.kind === 'contacts') {
    page.sections.push({title:txt(section.find('h2')), paragraphs:lines($,section.find('li')).map(s=>s.slice(s.indexOf(' ')+1))})
  }
  if (page.kind === 'home') {
    page.image = localPath(section.find('img').attr('src'))
    page.popular = []
    page.gallery = $('img[src^="/img/gallery/"]').toArray().map(el => ({
      image:localPath($(el).attr('src')), alt:$(el).attr('alt'), name:txt($(el).next('p'))
    }))
    $('h2').each((_,el) => {
      const block = $(el).closest('section')
      if (block.find('a').length || !block.find('h3').length) return
      page.sections.push({title:txt($(el)), paragraphs:block.find('h3').toArray().map(el => txt($(el)) + ' — ' + txt($(el).next('p')))})
    })
  }
}

// A brand may have a short table for each device, without any links back to the full price pages.
function brandPreviews($, page, pages) {
  const candidates = pages.filter(m => m.parent === page.path)
  page.previews = $('table').toArray().map(el => {
    const name = txt($(el).closest('div').parent().find('h2'))
    const matches = candidates.filter(m => m.name === name)
    assert.equal(matches.length, 1, page.path + ' ' + name)
    const path = matches[0].path
    page.children.push(path)
    return {path,name,services:$(el).find('tbody tr').toArray().map(tr => {
      const [name,price,duration] = lines($,$(tr).find('td'))
      return {name,price,duration}
    })}
  })
}

function assemble(source, manifest) {
  const pages = Object.entries(source).map(([path,data]) => {
    const {canonical,title,description,keywords} = data
    assert.equal(canonical, origin + path)
    for (const link of data.links) assert(Object.hasOwn(source,link), 'Missing internal page ' + link)
    const $ = load(data.main)
    $('br').replaceWith(' ')
    const h1 = txt($('h1').first())
    const name = path === '/' ? 'Главная' : txt($('nav li').last().find('span').last())
    const intro = txt($('h1').first().next('p'))
    const page = {
      path,title,h1,description,keywords,canonical,kind:kindOf(path),name,parent:parentOf(path),
      children:[],image:'',price:'',intro,sections:[],services:[]
    }
    general($,page)
    if (page.kind === 'model') {
      const first = $('section').first()
      page.image = localPath(first.find('img').attr('src'))
      page.price = txt(first.find('h2 + p'))
      page.services = services($,path)
      page.related = $('section a[href^="/"]').toArray().map(a=>$(a).attr('href'))
    }
    if (page.kind === 'category') page.note = txt($('section > p').last())
    return page
  })
  const byPath = new Map(pages.map(page => [page.path,page]))
  for (const page of pages.filter(p=>['home','category','brand'].includes(p.kind))) {
    const $ = load(source[page.path].main)
    $('section a[href^="/remont-"]').each((_,a) => {
      const card = $(a)
      const path = card.attr('href')
      const child = byPath.get(path)
      const price = txt(card.find('p').last())
      if (page.kind === 'home' && child.kind === 'model') {
        page.popular.push(path)
        child.popularPrice = price
      } else {
        assert.equal(child.parent, page.path)
        page.children.push(path)
        if (child.kind === 'model') {
          child.listPrice = price
          child.listName = txt(card.find('h2'))
        } else {
          child.price = price
          child.image = localPath(card.find('img').attr('src'))
          child.subtitle = txt(card.find('p').first())
        }
      }
    })
    if (page.kind === 'brand') brandPreviews($,page,pages)
  }
  return {
    origin, contacts:contactInfo(source), serviceOptions:source['/'].serviceOptions,
    ogImage:localPath(source['/'].openGraph.slice(origin.length)), pages, media:manifest
  }
}

async function generate(refresh) {
  const pages = await sources()
  const catalog = assemble(pages,await assets(pages, refresh))
  const directory = refresh ? join(cache, 'media') : media
  await check(catalog, directory)
  await mkdir(join(root, 'server/portal'), {recursive:true})
  if (refresh) {
    await mkdir(media, {recursive:true})
    for (const {path} of catalog.media) {
      await rename(join(directory, basename(path)), join(media, basename(path)))
    }
  }
  await writeFile(output + '.tmp',JSON.stringify(catalog,null,2) + '\n')
  await rename(output + '.tmp',output)
}

const priceRE = /^(?:(?:от )?[1-9]\d*(?: \d{3})* ₽|нет в продаже|по диагностике)$/
const startsRE = /^от [1-9]\d*(?: \d{3})* ₽$/
const plain = value => typeof value === 'string' && value.trim() !== '' && !/[<>\x00-\x1f]/.test(value)
const compact = price => price.replaceAll(' ', '')

async function check(catalog, directory) {
  const {pages,contacts,media:files,serviceOptions} = catalog
  assert.equal(catalog.origin,origin)
  const index = new Map(pages.map(p => [p.path,p]))
  assert.equal(index.size,pages.length)
  for (const path of Object.keys(kinds)) assert(index.has(path),path)
  const photos = new Set(files.map(item=>item.path))
  assert(photos.has(catalog.ogImage))
  assert.equal(photos.size,files.length)
  for (const {path,source,sha256} of files) {
    assert.equal(path,localPath(source))
    const data = await readFile(join(directory,basename(source)))
    checkImage(source,data)
    assert.equal(sha256,digest(data),source)
  }
  assert(serviceOptions.length && serviceOptions.every(plain))
  assert([contacts.address,contacts.hours,contacts.phone].every(plain))
  assert.match(contacts.tel,/^tel:\+7\d{10}$/)
  assert.equal(contacts.tel.slice(4),contacts.phone.replace(/[^+\d]/g,''))
  assert.match(contacts.whatsapp,/^https:\/\/wa\.me\/\d+$/)
  assert.match(contacts.telegram,/^https:\/\/t\.me\/[+\w]+$/)
  assert.match(contacts.vk,/^https:\/\/vk\.me\/\w+$/)
  for (const url of [contacts.map,contacts.reviews]) {
    assert.match(url,/^https:\/\/yandex\.com\/maps\/org\/remobile\/\d+\/$/)
  }

  for (const page of pages) {
    const {path,kind,children,parent,name,title,h1,description,price,image,services,sections} = page
    assert.match(path,pathRE)
    assert.equal(kind,kindOf(path))
    assert.equal(parent,parentOf(path))
    assert.equal(page.canonical,origin + path)
    assert([name,title,h1,description].every(plain),path)
    assert.equal(unique(children).length,children.length,path)
    for (const url of children) assert.equal(index.get(url)?.parent,path,url)
    for (const section of sections) {
      assert(plain(section.title) && section.paragraphs.length && section.paragraphs.every(plain),path)
    }
    if (kind === 'home') {
      assert.equal(children.length,4)
      assert(photos.has(image) && page.gallery.length)
      for (const item of page.gallery) assert(photos.has(item.image) && plain(item.name))
      for (const url of page.popular) assert.equal(index.get(url)?.kind,'model',url)
    } else if (kind === 'privacy') {
      assert(plain(page.intro) && sections.length, path)
    } else if (kind === 'warranty') {
      assert(plain(page.intro) && sections.length && page.terms.length, path)
      assert(page.terms.every(t => plain(t.name) && plain(t.warranty)),path)
    } else if (kind !== 'contacts') {
      assert(index.get(parent)?.children.includes(path),path)
      assert(photos.has(image),path)
      assert.match(price,startsRE,path)
      if (kind === 'brand' || kind === 'category') assert(children.length,path)
      if (kind === 'brand') {
        if (page.previews.length) assert.deepEqual(page.previews.map(p=>p.path),children,path)
        for (const t of page.previews) {
          assert.equal(index.get(t.path)?.name,t.name,t.path)
          assert(t.services.length,t.path)
          for (const s of t.services) {
            assert(plain(s.name) && plain(s.duration), t.path)
            assert.match(s.price,priceRE,t.path)
          }
        }
      }
      if (kind === 'model') {
        assert(services.length && !children.length,path)
        assert.equal(unique(services.map(s=>s.name)).length,services.length,path)
        for (const s of services) {
          assert([s.name,s.duration,s.group].every(plain),path)
          assert(s.warranty === '' || plain(s.warranty),path)
          assert.match(s.price,priceRE,path)
        }
        if (page.listPrice) assert.match(page.listPrice,startsRE,path)
        if (page.popularPrice) assert.match(page.popularPrice,startsRE,path)
        for (const url of page.related) assert.equal(index.get(url)?.parent,parent,url)
      }
    }
  }
  console.log(JSON.stringify({
    pages:pages.length,
    categories:pages.filter(p=>p.kind==='category').length,
    brands:pages.filter(p=>p.kind==='brand').length,
    models:pages.filter(p=>p.kind==='model').length,
    services:pages.flatMap(p=>p.services).length,
    previewRows:pages.flatMap(p=>p.previews ?? []).flatMap(t=>t.services).length,
    images:files.length
  }))
}

function conflicts({pages}) {
  const index = new Map(pages.map(p=>[p.path,p]))
  const counts = {}
  function report(type,page,name,a,b) {
    counts[type] = (counts[type] ?? 0) + 1
    console.log([type,page.path,name,a,b].join('\t'))
  }
  for (const page of pages.filter(p=>p.kind==='model')) {
    if (page.listPrice && compact(page.listPrice)!==compact(page.price)) {
      report('Бренд и карточка',page,page.name,page.listPrice,page.price)
    }
    const numbers = page.services.filter(s=>s.price.includes('₽')).map(s=>Number(s.price.replace(/\D/g,'')))
    const min = Math.min(...numbers)
    if (numbers.length && min!==Number(page.price.replace(/\D/g,''))) {
      report('Заявлено и минимум',page,page.name,page.price,min + ' ₽')
    }
    for (const s of page.services) {
      if (s.desktopDuration) report('Время ПК и телефон',page,s.name,s.desktopDuration,s.duration)
    }
    const preview = index.get(page.parent).previews.find(p=>p.path===page.path)
    if (!preview) continue
    for (const row of preview.services) {
      const match = page.services.find(s=>s.name===row.name)
      if (!match) report('Только в таблице',page,row.name,row.price,'—')
      else {
        if (compact(match.price)!==compact(row.price)) report('Цена таблицы и карточки',page,row.name,row.price,match.price)
        if (match.duration!==row.duration) report('Время таблицы и карточки',page,row.name,row.duration,match.duration)
      }
    }
  }
  console.log(JSON.stringify(counts))
}

export const verifyCatalog = catalog => check(catalog, media)

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2] ?? '--check'
  if (mode === '--refresh') {
    await snapshot()
    await generate(true)
  } else if (mode === '--rebuild') {
    await generate(false)
  } else if (['--check', '--check-source', '--conflicts'].includes(mode)) {
    const catalog = JSON.parse(await readFile(output,'utf8'))
    await verifyCatalog(catalog)
    if (mode === '--check-source') {
      const source = await sources()
      const rebuilt = assemble(source, await assets(source, false))
      assert.equal(digest(JSON.stringify(catalog)), digest(JSON.stringify(rebuilt)), 'Catalog differs from source')
    }
    if (mode === '--conflicts') conflicts(catalog)
  } else throw new Error('Use --check, --check-source, --conflicts, --refresh or --rebuild')
}
