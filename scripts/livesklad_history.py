"""Opt-in preservation of the multiplicity of already validated archive transactions."""
from collections import defaultdict
from hashlib import sha256
import json


def _canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def _money(amount):
    whole, cents = divmod(abs(amount), 100)
    return ('-' if amount < 0 else '') + f'{whole:,}'.replace(',', ' ') + f',{cents:02d} руб.'


def preserve_transactions(entries):
    """Return records sorted by stable ID and a local, contact-free review."""
    groups = defaultdict(list)
    income = expense = 0
    for n, record in entries:
        base = record['id']
        amount = record['data']['signedKopeks']
        if (type(n) is not int or n < 2 or not base.startswith('ls-transactions-')
                or record['data']['id'] != base or type(amount) is not int):
            raise ValueError('Нужны проверенные строки истории с исходным идентификатором.')
        groups[base].append((n, record))
        income += max(amount, 0)
        expense += max(-amount, 0)

    records, details = [], []
    repeated = identical = different = 0
    for base, members in groups.items():
        if len(members) == 1:
            records.append(members[0][1])
            continue
        variants = defaultdict(list)
        for n, record in members:
            variants[_canonical(record)].append(n)
        repeated += 1
        different += len(variants) - 1
        identical += len(members) - len(variants)
        numbers = ', '.join(str(n) for n, _ in sorted(members, key=lambda pair: pair[0]))
        details.append(f'Совпадение ключа, строки {numbers}. Различных вариантов — {len(variants)}.')
        # Keep one original ID even in a collision. A file overlapping an old
        # import must still collide on the server. No worksheet index, clock
        # or batch identifier is ever used to distinguish repeated occurrences.
        for index, content in enumerate(sorted(variants)):
            lines = variants[content]
            if len(lines) > 1:
                numbers = ', '.join(map(str, sorted(lines)))
                details.append(f'  Полное совпадение перенесённых полей, строки {numbers}. Сохранено — {len(lines)}.')
            fingerprint = sha256(content.encode()).hexdigest()
            for ordinal in range(1, len(lines) + 1):
                row = json.loads(content)
                if index or ordinal > 1:
                    identity = ['history-v1', base, fingerprint, ordinal]
                    rid = 'ls-transactions-' + sha256(_canonical(identity).encode()).hexdigest()
                    row['id'] = row['data']['id'] = rid
                records.append(row)
    if len({r['id'] for r in records}) != len(records):
        raise ValueError('Не удалось однозначно различить строки истории.')
    summary = [
        f'История с сохранением кратности. Строк — {len(records)}. Групп с повтором ключа — {repeated}.',
        f'Дополнительных строк с тем же ключом — {different+identical}. С отличиями — {different}. Полных повторов — {identical}.',
        *details,
        f'Приход — {_money(income)}. Расход — {_money(expense)}. Разница — {_money(income-expense)}.',
        'Учтена каждая строка выгрузки. Сверьте повторы и итоги с источником. Архив не пополняет текущие кассы.',
    ]
    return sorted(records, key=lambda record: record['id']), summary
