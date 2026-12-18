"""Build three entirely synthetic workbooks, then exercise the in-memory CRM."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from openpyxl import Workbook
from prepare_livesklad import review

here = Path(__file__).resolve().parent


def generate(folder, name, headers, rows):
    book = Workbook(write_only=True)
    sheet = book.create_sheet()
    sheet.append(headers.split('|'))
    for row in rows:
        sheet.append(row)
    path = folder / (name + '.xlsx')
    book.save(path)
    return path


with TemporaryDirectory(prefix='remobile-volume-') as tmp:
    folder = Path(tmp)
    orders = generate(folder, 'orders',
        'Номер заказа|Статус|Имя|Дата создания|Сумма заказа|Оплачено по заказу|Телефон|Тип устройства|'
        'Марка|Модель|Серийный номер / IMEI|Неисправность|Мастер|Выполненные работы|Установленные запчасти',
        ([str(10000+i), 'Выдан' if i >= 20 else 'Готов', 'Учебный клиент '+str(i),
          '01.12.2026 10:00', 4500, 4500 if i >= 20 else 1200, '+7 000 000-00-00',
          'Телефон', 'Учебный', 'Тест 15', f'000000{i:05}', 'Не заряжается', 'Приёмщик',
          'Диагностика, чистка контактов и замена разъёма', 'Разъём для учебного устройства']
         for i in range(3100)))
    stock = generate(folder, 'parts',
        'Код|Артикул|Наименование|Остаток|Закупочная|Ремонтная|Склад',
        ([f'{i:05}', f'КОД-{i}', 'Разъём '+str(i), 3, 900, 1700, 'Основной'] for i in range(170)))
    transactions = generate(folder, 'transactions',
        'Дата|Сумма|Статья|Касса|Номер|Форма оплаты|Примечание',
        (['01.12.2026 10:00', 4500 if i % 2 else -900, 'Тестовая операция', 'Основная',
          f'{i:06}', 'Наличные', 'История операций, без повторного зачисления'] for i in range(7000)))
    payload, summary = review(dict(orders=orders, stock=stock, transactions=transactions))
    assert 'Открытых с авансом — 20' in summary
    run(['node', str(here / 'test-livesklad-volume.mjs')], input=payload, check=True)
