"""Only generated XLSX, ephemeral output and an in-memory server database."""
from datetime import datetime
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from openpyxl import Workbook
from prepare_livesklad import Invalid, prepare, save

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
    print('Workbook safety: deterministic IDs, text codes, date and price rejection, duplicates, excluded field, no overwrite.')
