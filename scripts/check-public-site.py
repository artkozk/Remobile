"""Read-only, offline comparison of the 134 public Remobile snapshots and server renderer.

Run Python with -B. HTML is passed in memory and differences go to stdout only.
Both responsive price lists and all expandable rows are included. Scripts, dialogs
closed by default, hidden validation states and dropdowns are not ordinary main
text. The service dropdown labels, values and initial selection are checked apart.
"""
import argparse
import collections
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup


REPO = Path(__file__).resolve().parents[1]
NODE = """
import {render} from './server/portal/site.mjs';
import {readFileSync} from 'node:fs';
const {pages} = JSON.parse(readFileSync('server/portal/catalog.json', 'utf8'));
const indexes = JSON.parse(process.argv[2]);
for (const i of indexes) {
  const {path} = pages[i];
  process.stdout.write(JSON.stringify([i,path,render(path, 'https://e-rd.ru')])+'\\n');
}
"""

def norm(s):
    # NBSP/space and formatting whitespace collapse. Spaces between words or
    # digit groups remain significant, as do punctuation, case, and emoji.
    return ' '.join(s.split())

def text(el):
    return norm(el.get_text(' ', strip=True))

def parse(html):
    return BeautifulSoup(html, 'html.parser')

def dropdowns(main):
    result = []
    for dropdown in main.select('form select'):
        values = []
        selected = 0
        for i, opt in enumerate(dropdown.select('option')):
            label = text(opt)
            if opt.has_attr('selected'):
                selected = i
            values.append((label, norm(opt.get('value', label))))
        result.append((values, selected))
    return result

def placeholders(main):
    fields = main.select('form:not([role="search"]) input, form:not([role="search"]) textarea')
    return [(e.get('type', e.name), norm(e.get('placeholder', '')), e.has_attr('required'))
            for e in fields if not e.has_attr('hidden') and e.get('aria-hidden') != 'true'
            and e.get('type') != 'hidden' and e.get('name') != 'website']

def cleanse(main, current, kind, exemptions):
    for e in main.select('script, style, noscript, template, svg, dialog:not([open]), form[role=search], select'):
        e.decompose()
    for e in main.select('[hidden], .hidden, .sr-only, .sr'):
        if e.parent and not any(re.fullmatch(r'(sm|md|lg|xl):(block|grid|flex|inline|inline-block)', c)
                                for c in e.get('class', [])):
            e.decompose()
    if not current:
        return
    if kind == 'privacy':
        for h in main.select('h2'):
            if text(h) == 'Кабинет клиента и заявки' and h.parent.name == 'section':
                exemptions['privacy supplement'] += 1
                h.parent.decompose()
    if kind in ('contacts', 'home'):
        for b in main.select('button[data-widget="map"], button[data-widget="reviews"]'):
            if text(b) in {'Показать на Яндекс Картах', 'Показать отзывы на Яндекс Картах'}:
                exemptions[text(b)] += 1
                b.decompose()

def extract(html, path, kind, current, exemptions):
    d = parse(html)
    m = d.main
    assert m and len(d.find_all('main')) == 1, ('main missing/non-unique', path, current)
    canonical = d.select_one('link[rel=canonical]')
    assert canonical and urlsplit(canonical['href']).path == path, ('snapshot mismatch', path, str(canonical))
    if current:
        d.select_one('.portal-actions').decompose()
    result = {'options': dropdowns(m), 'controls': placeholders(m),
              'header': text(d.header), 'footer': text(d.footer), 'title': text(d.title),
              'description': norm(d.select_one('meta[name=description]')['content'])}
    cleanse(m, current, kind, exemptions)
    result['main'] = text(m)
    if not current and kind == 'privacy':
        result['main'] = result['main'].replace('remobile48.ru', 'e-rd.ru')
    if kind == 'model':
        for label, marker in [('desktop', 'lg:block'), ('mobile', 'lg:hidden')]:
            sections = [el for el in m.find_all(['section','div']) if marker in el.get('class', []) and el.h1]
            result[label] = ' '.join(text(el) for el in sections)
        if not current:
            assert result['desktop'] and result['mobile'], ('source views', path)
    return result

def excerpts(before, after):
    if not isinstance(before, str):
        return [(str(before), str(after))]
    aa, bb = before.split(), after.split()
    changes = []
    for op, i, j, x, y in difflib.SequenceMatcher(None, aa, bb, autojunk=False).get_opcodes():
        if op != 'equal':
            changes.append((' '.join(aa[i:j]), ' '.join(bb[x:y])))
    return changes

def main():
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--only', type=int, nargs='+')
    parser.add_argument('--examples', type=int, default=8)
    parser.add_argument('--detail', action='store_true')
    args = parser.parse_args()
    pages = json.loads((REPO/'server/portal/catalog.json').read_text('utf-8'))['pages']
    assert len(pages) == 134
    indices = args.only or list(range(len(pages)))
    assert len(indices) == len(set(indices)) and all(0 <= i < len(pages) for i in indices)
    proc = subprocess.run(['node', '--input-type=module', '-', json.dumps(indices)],
                          input=NODE.encode(), cwd=REPO, stdout=subprocess.PIPE, check=True)
    rendered = [json.loads(s) for s in proc.stdout.decode('utf-8').split('\n') if s]
    assert [r[0] for r in rendered] == indices
    checked, failed, exceptions, forms = collections.Counter(), collections.defaultdict(list), collections.Counter(), collections.Counter()
    all_changes = collections.defaultdict(lambda: collections.defaultdict(list))
    for i, path, new in rendered:
        kind = pages[i]['kind']
        assert path == pages[i]['path']
        old = (args.source / f'p{i}.html').read_text('utf-8')
        left = extract(old, path, kind, False, exceptions)
        right = extract(new, path, kind, True, exceptions)
        forms['forms before'] += len(left['options'])
        forms['forms after'] += len(right['options'])
        forms['option labels before'] += sum(len(v[0]) for v in left['options'])
        forms['option labels after'] += sum(len(v[0]) for v in right['options'])
        for key, before in left.items():
            after = right[key]
            checked[key] += 1
            if before == after:
                continue
            failed[key].append(i)
            diffs = excerpts(before, after)
            if args.detail:
                print(i, path, key, diffs)
            for pair in diffs:
                all_changes[key][pair].append(i)
    print('Compared', dict(checked), dict(forms))
    print('Allowed extra elements', dict(exceptions))
    for key in checked:
        misses = failed.get(key, [])
        print(f'{key}: {checked[key]-len(misses)}/{checked[key]} exact matches. Mismatching snapshot IDs:', misses)
        for (old, new), ids in sorted(all_changes[key].items(), key=lambda kv: -len(kv[1]))[:args.examples]:
            print(' ', len(ids), 'example p' + str(ids[0]), pages[ids[0]]['path'], repr(old[:330]), '=>', repr(new[:330]))
    return int(bool(failed))

if __name__ == '__main__':
    raise SystemExit(main())
