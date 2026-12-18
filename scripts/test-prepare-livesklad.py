"""Only generated XLSX, ephemeral output and an in-memory server database."""
from datetime import datetime
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from openpyxl import Workbook
from livesklad_drop import wheels
from prepare_livesklad import Invalid, prepare, review, save

here = Path(__file__).resolve().parent


def book(name, rows, mask=False):
    wb = Workbook()
    sheet = wb.active
    for row in rows:
        sheet.append(row)
    if mask:
        sheet['A2'].number_format = '00000'
    wb.save(name)
    wb.close()
    return name


def refuses(fn):
    try:
        fn()
    except Invalid:
        return
    raise AssertionError('Expected invalid data')


def check_confirmed_options(root):
    root.mkdir()
    headers = ['Номер заказа','Статус','Имя','Дата создания','Сумма заказа','Оплачено по заказу']
    row = ['000123','Ждет запчасть','Проверка','17.12.2026',0,'4000,01']
    order = book(root/'orders.xlsx', [headers,row])
    entry = ['18.12.2026 10:00','4000,01','Аванс','0001']
    headings = ['Дата','Сумма','Статья','Номер']
    other = [*entry[:2], 'Оплата', entry[3]]
    tx = book(root/'ledger.xlsx', [headings, entry, entry, other])
    options = dict(open_advances=True, preserve_transactions=True)
    files = dict(orders=order,transactions=tx)
    refuses(lambda:review(files,open_advances=True))
    refuses(lambda:review(files,preserve_transactions=True))
    refuses(lambda:review(dict(orders=order), **options))
    data, summary = review(files, **options)
    orders, ledger = json.loads(data)['datasets']
    deposit = orders['records'][0]['data']
    assert deposit['paidKopeks'] == 400001 and not deposit['priceConfirmed']
    assert deposit['agreedKopeks'] is None and deposit['laborKopeks'] == 0
    assert deposit['sourceFields']['Сумма заказа'] == '0' and not deposit['paymentDeferred']
    assert 'Нулевой итог до согласования при авансе — 1' in summary
    assert ledger['expected'] == len(set(r['id'] for r in ledger['records'])) == 3
    book(tx, [headings, other, entry, entry])
    assert review(files, **options)[0] == data
    for status, amount in [('Выдан',0),('Слился',0),('Без ремонта',0),('Ждет запчасть',4000)]:
        book(order, [headers, [row[0],status,*row[2:4],amount,row[5]]])
        refuses(lambda:review(files, **options))
    book(order, [headers, row, row])
    refuses(lambda:review(files, **options))


def check_review(root):
    root.mkdir()
    files = dict(orders=root/'orders.xlsx', transactions=root/'transactions.xlsx', stock=root/'parts.xlsx')
    orders = [
        ['Номер заказа','Статус','Имя','Дата создания','Сумма заказа','Оплачено по заказу','Телефон',
         'Дата выдачи','Дата готовности','Крайний срок'],
        ['0123','Готов','Скрыто','18.04.2026 23:11','6500,25','1500,10','+7 000 000-00-00',None,
         '19.04.2026 15:10','31.12.2031'],
        ['0124','На согласовании','Скрыто','18.04.2026 17:00',None,'0,01'],
        ['0125','Новый','Скрыто','01.01.2012',None,None],
        ['0126','На ремонте','Скрыто','09.04.2026',0,0],
        ['0127','Выдан','Скрыто','01.04.2026',10000,10000,None,'20.04.2026 08:15'],
        ['0128','Слился','Скрыто','02.04.2026',0,0],
        ['0129','Без ремонта','Скрыто','03.04.2026',500,500],
    ]
    stock = [
        ['Код','Артикул','Наименование','Остаток','Закупочная','Ремонтная','Склад'],
        ['A','ТЕСТ','Деталь',3,'1200,60','2400','Склад 1'],
        ['B','тест','Деталь',1,'0,01','2400','Склад 2'],
        ['0001',None,'Деталь',0,'400','800','Склад 1'],
    ]
    history = [
        ['Дата','Сумма','Статья','Примечание'],
        ['2026-04-21T23:15:00+00:00','+1 500,01','Секретная статья','Скрытое примечание'],
        ['21.04.2026 22:00','-200,35','Секретная статья'],
        ['21.04.2026 17:00','0','Секретная статья'],
    ]
    for kind, rows in zip(files, (orders, history, stock)):
        book(files[kind], rows)
    original = prepare(files)
    payload, missing = review(files)
    assert payload == original
    assert missing.count('Дата изменения — нет данных') == 3
    assert 'Дата создания — 18.04.2026 23:11:00' in missing
    assert 'Дата готовности — 19.04.2026 15:10:00' in missing
    assert 'Дата выдачи — 20.04.2026 08:15:00' in missing
    assert '2031' not in missing
    book(files['orders'], [orders[0]+['Дата изменения']]+[
        row+[None]*(10-len(row))+[v] for row, v in zip(orders[1:],
        ['22.04.2026 11:10', '=TODAY()', 'Личные данные', None, '20.04.2026', None, '15.04.2026'])])
    book(files['transactions'], [history[0]+['Дата создания','Дата последнего изменения'],
        history[1]+['22.04.2026 02:16','23.04.2026 16:25'], history[2], history[3]])
    book(files['stock'], [stock[0]+['Дата обновления','Дата изменения','Дата изменения'],
        stock[1]+[datetime(2026,4,22,18,40)], stock[2], stock[3]])
    payload, summary = review(files)
    assert payload == original == prepare(files)
    for expected in [
        'Открыто — 4, закрыто — 3','Открытых без согласованной цены — 2',
        'Открытых с авансом — 2. Уже зачтено — 1 500,11 руб.', 'Пустая оплата в открытых — 1',
        'Дата изменения — 22.04.2026 11:10:00 (заполнено и прочитано 3 из 7). Не распознано — 2',
        'Различных артикулов (SKU) — 2. Остаток — 4 шт.', 'по закупке — 3 601,81 руб.',
        'Дата обновления — 22.04.2026 18:40:00', 'Дата изменения — заголовок повторяется',
        'Дата операции (поле «Дата») — 22.04.2026 02:15:00', 'Дата создания — 22.04.2026 02:16:00',
        'Дата последнего изменения — 23.04.2026 16:25:00',
        'Приходы — 1 на сумму 1 500,01 руб.', 'Расходы — 1 на сумму -200,35 руб.',
        'Нулевые операции — 1', 'Архив не задаёт текущий остаток касс',
    ]:
        assert expected in summary, expected
    for private in ['0123','Скрыто','+7 000','Секретная статья','Скрытое примечание','Склад 1','Деталь','ТЕСТ','Личные данные','TODAY']:
        assert private not in summary
    cmd = [sys.executable,'-B','-X','utf8',str(here/'prepare_livesklad.py')]
    for kind,path in files.items():
        cmd += ['--'+kind,str(path)]
    cli = subprocess.run(cmd, capture_output=True, encoding='utf8', check=True)
    assert cli.stdout.startswith(summary) and not list(root.glob('*.json'))

    if len(sys.argv) == 3 and sys.argv[1] == '--wheels':
        kit = root.parent/'kit'
        kit.mkdir()
        for name in ['prepare_livesklad.py', 'livesklad_drop.py']:
            shutil.copyfile(here/name, kit/name)
        (kit/'wheels').mkdir()
        for name in wheels:
            shutil.copyfile(Path(sys.argv[2])/name, kit/'wheels'/name)
        cmd = [sys.executable,'-I','-S','-B','-X','utf8',str(kit/'livesklad_drop.py'),str(root)]
        for answer in ['Нет', 'ДА']:
            drop = subprocess.run(cmd, input=answer+'\n', capture_output=True, encoding='utf8', check=True)
            assert 0 < drop.stdout.index(summary) < drop.stdout.index('Для записи локального файла')
            assert (root/'Remobile.json').exists() == (answer=='ДА')
        assert (root/'Remobile.json').read_bytes() == original
        print('Isolated Windows kit: same review before confirmation, cancel and save.')

    for row in [orders[3],orders[4]]:
        path = book(files['orders'],[orders[0], row])
        _, summary = review({'orders':path})
        assert summary.count('нет книги, раздел не переносится') == 2
        assert ('нет данных об оплате' in summary) == (row[5] is None)
        assert ('Уже зачтено — 0,00 руб.' in summary) == (row[5] == 0)
    print('Local review: dates, missing vs zero, partial payments, SKU, history, privacy and unchanged bytes.')


def check_diagnostics(root):
    root.mkdir()
    files = dict(orders=root/'orders.xlsx', stock=root/'parts.xlsx', transactions=root/'transactions.xlsx')
    columns = ['Номер заказа','Статус','Имя','Дата создания','Сумма заказа','Оплачено по заказу','Телефон','Дата изменения']
    valid = ['LS-PRIVATE','Готов','Скрыто','01.04.2026','500','150','+7 000 000-00-00','02.04.2026']
    formula = ['01','Готов','=PRIVATE()','02.04.2026','250','10']
    unknown = ['02','PRIVATE-STATE','Скрыто','03.04.2026','500','10']
    over = ['03','Готов','Скрыто','04.04.2026','200','250',None,'01.05.2026']
    book(files['orders'],[columns,valid,formula,unknown]+[[]]*23+[over,over])
    inventory = [['Код','Наименование','Остаток','Закупочная','Ремонтная'],
                 ['PRIVATE-SKU','Деталь',1,200,300]]
    book(files['stock'],inventory)
    tx = ['01.04.2026 10:30','-20,25','PRIVATE-CATEGORY','PRIVATE-DOC']
    book(files['transactions'], [['Дата','Сумма','Статья','Номер'],tx,
         ['01.04.2026 11:10',30,'PRIVATE-CATEGORY'],tx]+[[]]*2634+[tx])

    def rejected():
        try:
            review(files)
        except Invalid as exc:
            return str(exc)
        raise AssertionError('An invalid set must not return any payload')

    report = rejected()
    assert 'Заказы — проверено строк 5, с ошибками 4' in report
    assert '«Имя» содержит формулу' in report and 'Ошибок — 1. Строки 3' in report
    assert 'Неизвестный статус' in report and 'Ошибок — 1. Строки 4' in report
    assert 'Оплата больше суммы заказа' in report and 'Ошибок — 2. Строки 28, 29' in report
    assert 'В предварительном расчёте строк — 1 из 5' in report and 'Уже зачтено — 150,00 руб.' in report
    assert 'Дата изменения — 02.04.2026' in report and '01.05.2026' not in report
    assert 'Остатки — 1' in report and 'Остаток — 1 шт.' in report
    assert 'История транзакций — проверено строк 4, с ошибками 2' in report
    assert 'Ошибок — 2. Строки 4 (первая — 2), 2639 (первая — 2)' in report
    assert 'Расходы — 1 на сумму -20,25 руб.' in report
    assert all(value not in report for value in ('PRIVATE','Скрыто','+7 000','Деталь',str(root)))

    target = root/'Remobile.json'
    cmd = [sys.executable,'-B','-X','utf8',str(here/'prepare_livesklad.py'),'--output',str(target)]
    for kind,path in files.items():
        cmd += ['--'+kind,str(path)]
    cli = subprocess.run(cmd, capture_output=True, encoding='utf8')
    assert cli.returncode == 1 and not cli.stdout and cli.stderr.strip() == report
    assert not target.exists()
    kit = root.parent/'kit'
    if kit.exists():
        drop = subprocess.run([sys.executable,'-I','-S','-B','-X','utf8',str(kit/'livesklad_drop.py'),str(root)],
                              input='ДА\n', capture_output=True, encoding='utf8')
        assert drop.returncode == 1 and report in drop.stdout and 'Для записи локального файла' not in drop.stdout
        assert not drop.stderr and not target.exists()

    # Even a bad header or unreadable first book must not hide later problems.
    files['orders'].write_bytes(b'PRIVATE-NOT-A-WORKBOOK')
    book(files['stock'],[['Код'],['PRIVATE-SKU']])
    report = rejected()
    assert 'книга не прочитана' in report and 'заголовок «Наименование»' in report
    assert '2639 (первая — 2)' in report and 'PRIVATE' not in report
    book(files['orders'], [columns]+[unknown]*10)
    report = rejected()
    assert 'Ошибок — 10. Строки 2, 3, 4, 5, 6, 7, 8, 9, ещё 2' in report
    assert 'Нет строк для предварительного расчёта' in report and 'Открыто — 0' not in report
    assert not list(root.glob('*.json'))
    print('All sheets checked: grouped errors, first duplicate row, limited examples, no partial archive.')


with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    header = ['Номер заказа','Статус','Имя','Дата создания','Сумма заказа','Оплачено по заказу',
              'Локация','Телефон','Марка','Модель','Серийный номер / IMEI','Крайний срок','Пароль']
    one = [12560,'Готов','Учебный',datetime(2026,4,2,18,40),'6 500,25','1500','Тест','+7 000 000-00-00',
           'iPhone','13 Pro Max','00123000000000001','04.04.2026','EXCLUDED-FIELD']
    two = ['001259','На согласовании','Другой','03.04.2026 01:10','','','Тест']
    orders = book(root/'orders.xlsx', [header, one, two])
    tx = book(root/'transactions.xlsx', [['Дата','Сумма','Статья','Номер'],['02.04.2026 18:41',1500,'Аванс','12560'],
                                         ['02.04.2026 19:31','-200,35','Прочее','077']])
    stock = book(root/'parts.xlsx', [['Код','Наименование','Остаток','Закупочная','Ремонтная'],
                                    [17,'Дисплей',3,'1200,60','2400']], True)
    source = dict(orders=orders, transactions=tx, stock=stock)
    result = prepare(source)
    assert b'EXCLUDED-FIELD' not in result and 'Пароль' not in result.decode()
    assert any(r['data']['number']=='001259' and not r['data']['priceConfirmed']
               for r in json.loads(result)['datasets'][0]['records'])
    book(orders, [header,two,one])
    assert prepare(source) == result
    target = root/'mock.json'
    save(result, target)
    refuses(lambda:save(result, target))
    assert target.read_bytes() == result
    cli = [sys.executable,'-B',str(here/'prepare_livesklad.py'),'--orders',str(orders)]
    assert subprocess.run(cli, stdout=subprocess.PIPE, stderr=subprocess.PIPE).returncode == 0
    assert list(root.glob('*.json')) == [target]
    for where, value in [(0,'=1+1'),(1,'Неизвестный'),(2,''),(3,'31.02.2026'),(4,'0'),(5,'-50'),(10,12345678901234567)]:
        row=one.copy()
        row[where]=value
        book(orders,[header,row])
        refuses(lambda:prepare(source))
    issued=one.copy()
    issued[1],issued[5]='Выдан',''
    book(orders,[header,issued])
    refuses(lambda:prepare(source))
    book(orders,[header,one,one])
    refuses(lambda:prepare(source))
    subprocess.run(['node',str(here/'test-livesklad-interchange.mjs')],input=result,check=True)
    check_review(root/'review')
    check_confirmed_options(root/'options')
    check_diagnostics(root/'diagnostics')
    print('Workbook safety: deterministic IDs, text codes, date and price rejection, duplicates, excluded field, no overwrite.')
