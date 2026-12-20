"""Build the owner's public pages from a reviewed offline snapshot. No network or CRM access."""
from hashlib import sha256
from pathlib import Path
import json
import re
import sys
from urllib.parse import urlsplit

from bs4 import BeautifulSoup, Comment

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'server/portal'
CATALOG = json.loads((OUT / 'catalog.json').read_text(encoding='utf8'))
MEDIA = {item['source']: item['path'] for item in CATALOG['media']}
PATHS = {p['path'] for p in CATALOG['pages']}
SOURCE = Path(sys.argv[1])
PAGES = [(SOURCE / f'p{i}.html').read_bytes() for i in range(len(PATHS))]
CSS = (SOURCE / 'design.css').read_bytes()


def require(value, message):
    if not value:
        raise ValueError(message)


# Never auto-publish changed markup. Review the differences and update the
# snapshot identifiers deliberately when the workshop changes its original site.
require(sha256(b''.join(PAGES)).hexdigest() == '5bbce5357c84c623f90f9de57b2b0287b2349f3668bfde56e0543c8dfce4a590', 'Review the HTML snapshot')
require(sha256(CSS).hexdigest() == '39688e7af071fea43c062474b04465609d914a01ac3f04ae6ea5fdfffa38e629', 'Review the stylesheet')
require(not re.search(rb'@import|url\(', CSS, re.I), 'Unexpected CSS dependency')
ALLOWED = set(('a header main footer nav section div span p ul ol li strong br h1 h2 h3 svg path '
               'table thead tr th td tbody img details summary button input label select option textarea form').split())
ATTRS = set(('class id alt aria-label width height href src target rel loading fill stroke viewbox d stroke-width '
             'stroke-linecap stroke-linejoin type name required rows for value placeholder minlength selected open').split())
HOSTS = {'t.me', 'vk.me', 'wa.me', 'yandex.com'}
STYLES = {
    'position:relative;': 'widget-wrap',
    'display:block;min-height:300px;': 'widget-area',
    'max-height: calc(100vh - 4rem)': 'menu-scroll',
    'color:#eee;font-size:12px;position:absolute;top:0px;': 'map-credit',
    'color:#eee;font-size:12px;position:absolute;top:14px;': 'map-category',
}
SLOTS = {}


def sanitize(soup):
    for unwanted in soup.select('script,noscript'):
        unwanted.decompose()
    for comment in soup.find_all(string=lambda v: isinstance(v, Comment)):
        comment.extract()
    for frame in soup.select('iframe'):
        url = urlsplit(frame['src'])
        require(url.hostname == 'yandex.ru' and url.path in (
            '/maps-reviews-widget/125606884933', '/map-widget/v1/org/remobile/125606884933/'), 'Unknown widget')
        frame.replace_with('{{reviews}}' if 'reviews' in url.path else '{{map}}')
    for el in soup.body.find_all():
        require(el.name in ALLOWED, el.name)
        if 'style' in el.attrs:
            el['class'] = el.get('class', []) + [STYLES[el.attrs.pop('style')]]
        require(not set(el.attrs) - ATTRS, 'Unexpected attribute')
        if 'src' in el.attrs:
            require(el.name == 'img', 'Unexpected embedded resource')
            el['src'] = MEDIA[el['src']]
        if 'href' in el.attrs:
            ref = el['href']
            url = urlsplit(ref)
            require(el.name == 'a' and (ref in PATHS or ref in ('#', '#main-content', '#contact-form')
                    or ref == CATALOG['contacts']['tel'] or url.scheme == 'https' and url.hostname in HOSTS),
                    'Unexpected link ' + ref[:80])
            if url.scheme == 'https':
                el['rel'] = 'noopener noreferrer'
                el['href'] = ref.split('?utm_')[0]
        if 'viewbox' in el.attrs:
            el['viewBox'] = el.attrs.pop('viewbox')


def html(node):
    return str(node).replace('\r', '').replace('\n', ' ')


def share(prefix, node):
    value = html(node)
    group = SLOTS.setdefault(prefix, [])
    if value not in group:
        group.append(value)
    return [prefix, group.index(value)]


def feedback(section):
    form = section.form
    form.attrs.update(id='feedback', action='/api/customer/feedback', method='post')
    form.select_one('#form-name').attrs.update(maxlength='80', autocomplete='given-name')
    form.select_one('#form-phone').attrs.update(name='contact', maxlength='160', autocomplete='tel')
    form.select_one('#form-comment').attrs.update(name='message', maxlength='1500')
    thanks = section.select_one('#form-success')
    thanks.attrs.update(id='thanks', tabindex='-1', hidden='')
    thanks['class'].remove('hidden')
    thanks.button.attrs.update(id='again', type='button')
    failure = form.select_one('#form-error')
    failure['class'].remove('hidden')
    failure.clear()
    failure.attrs['role'] = 'alert'
    failure.insert_before('{{trap}}')
    # Preserve the source's option labels and the exact device preselection.
    select = form.select_one('select')
    current = select.select_one('option[selected]')
    chosen = current['value'] if current else ''
    select.clear()
    select.append('{{options}}')
    return chosen


def model(section, page, mobile):
    # Reuse the existing catalog records rather than keeping two parallel
    # copies of the prices for the phone and desktop markup.
    prices = section.select('.text-accent.whitespace-nowrap.ml-4')
    require(len(prices) == len(page['services']), page['path'])
    groups = []
    for pos, price in enumerate(prices):
        row = price.parent
        name = row.find('p').get_text(strip=True)
        service = page['services'][pos]
        require(name == service['name'] and price.get_text(' ', strip=True).split() == service['price'].split(),
                'Check row ' + str(pos) + ' in ' + page['path'])
        if not groups or groups[-1][0] is not row.parent:
            groups.append((row.parent, []))
        groups[-1][1].append(row)
    for i, (body, rows) in enumerate(groups):
        style = 'mobile' if mobile else 'flat' if 'p-4' in rows[0]['class'] else 'desktop'
        require(len(body.find_all(recursive=False)) == len(rows), 'Unexpected group contents')
        details = body.find_parent('details')
        if details:
            count = details.summary.select_one('span.rounded-full')
            require(int(count.string) == len(rows), 'Unexpected service count')
            count.string = '{{count:' + str(i) + '}}'
        body.clear()
        body.append('{{' + style + ':' + str(i) + '}}')
    section.h1.string = '{{mobileTitle}}' if mobile else '{{title}}'
    pic = section.img
    if pic:
        require(pic.get('src') == page['image'], 'Unexpected model photo')
        pic['src'] = '{{image}}'
        pic['alt'] = '{{name}}'
    if not mobile:
        sidebar = section.select_one('.col-span-1')
        sidebar.h2.string = '{{name}}'
        amount = sidebar.select_one('p.text-accent')
        if amount:
            require(amount.get_text(strip=True).split() == page['price'].split(), 'Unexpected headline price')
            amount.string = '{{price}}'
    return share('mobile' if mobile else 'desktop', section)


def build():
    pages = {}
    for page, source in zip(CATALOG['pages'], PAGES):
        soup = BeautifulSoup(source, 'html.parser', from_encoding='utf-8')
        require(soup.select_one('link[rel=canonical]')['href'] == page['canonical'], page['path'])
        require('{{' not in str(soup.body), 'Reserved template marker')
        sanitize(soup)
        if page['path'] == '/':
            header = soup.header
            menu = header.select_one('#mobile-menu-btn')
            menu['class'].append('menu')
            menu.attrs.update({'aria-expanded': 'false', 'aria-controls': 'mobile-menu'})
            menu.insert_before('{{actions}}')
            header.div.div['class'].append('head')
            header.div.div.nav['id'] = 'nav'
            share('header', header)
            share('footer', soup.footer)
        parts = []
        record = {'parts': parts}
        for el in soup.main.find_all(recursive=False):
            if page['path'] == '/' and el.h2:
                if el.h2.get_text(strip=True) == 'Узнайте стоимость ремонта':
                    el['id'] = 'catalog'
                if el.h2.get_text(strip=True) == 'Наш сервис':
                    el['class'].append('photos')
                    for pic in el.select('img'):
                        pic.wrap(soup.new_tag('a', href=pic['src']))
            if el.get('id') == 'contact-form':
                record['selected'] = feedback(el)
                parts.append(share('form', el))
            elif el.select_one('nav[aria-label=Breadcrumb]'):
                el.nav['aria-label'] = 'Хлебные крошки'
                last = el.ol.find_all('li')[-1].find_all('span')[-1]
                record['crumb'] = last.get_text(strip=True)
                last.string = '{{crumb}}'
                parts.append(share('trail', el))
            elif page['kind'] == 'model' and el.h1:
                parts.append(model(el, page, 'lg:hidden' in el['class']))
            elif page['kind'] == 'model' and el.h2 and 'Другие модели' in el.h2.text:
                anchors = el.select('a[href]')
                require([a['href'] for a in anchors] == page['related'], 'Related models ' + page['path'])
                for anchor in anchors:
                    record.setdefault('related', []).append(share('link', anchor)[1])
                anchors[0].parent.clear()
                el.find('div').append('{{related}}')
                parts.append(share('related', el))
            elif el.h2 and el.h2.get_text(strip=True) == 'Как мы работаем':
                parts.append(share('steps', el))
            else:
                if page['kind'] == 'privacy':
                    for text in el.find_all(string=lambda x: x and 'remobile48.ru' in x):
                        text.replace_with(text.replace('remobile48.ru', '{{domain}}'))
                    el.append('{{privacy}}')
                parts.append(share(page['kind'], el))
        require(all('selected' in record or '#contact-form' not in SLOTS[k][i] for k, i in parts), 'Missing contact target')
        pages[page['path']] = record
    require(len(SLOTS['form']) == 1, 'Multiple enquiry layouts')
    data = json.dumps({'sections': SLOTS, 'pages': pages}, ensure_ascii=False, indent=2)
    (OUT / 'workshop.json').write_text(data + '\n', encoding='utf8', newline='\n')
    (ROOT / 'public/portal/original.css').write_text(CSS.decode().strip() + '\n', encoding='utf8', newline='\n')
    print({k: len(v) for k, v in SLOTS.items()})


if __name__ == '__main__':
    build()
