"""Only generated XLSX and the in-memory Remobile CSV parser."""
from pathlib import Path
import json
import subprocess
import tempfile

from openpyxl import Workbook
from livesklad_contacts_delta import prepare_delta


def book(path, rows):
    wb = Workbook()
    for row in rows:
        wb.active.append(row)
    wb.save(path)
    wb.close()


def reject(*args):
    try:
        prepare_delta(*args)
    except ValueError as exc:
        assert 'PRIVATE' not in str(exc)
    else:
        raise AssertionError('Expected validation failure')


def test(root):
    contacts, orders = root/'contacts.xlsx', root/'orders.xlsx'
    head = ['Имя', 'Покупатель', 'Поставщик', 'Телефон']
    name = 'PRIVATE'
    rows = [head, [name, 1, 0, '80000000001'], [name, 1, 0, '+7 000 000-00-02'],
            [name, 1, 0, '80000000003'], ['Другое', 1, 0, '0000000003'],
            ['@PRIVATE', 1, 0, '0000000004'], [name, 1, 0, '80000000005'],
            [name, 1, 1, '80000000006'], [name, 0, 1, '80000000007'],
            [name, 1, 0, '80000000008'], [name, 1, 0, '80000000009'],
            [name, 1, 0, '80000000009 / 80000000008'], [name, 1, 0, ''],
            [name, 1, 0, '80000000011'], [name, 1, 0, '80000000012']]
    book(contacts, rows)
    heading = ['Номер заказа','Статус','Имя','Дата создания','Сумма заказа','Оплачено по заказу','Телефон']
    def source(i, phone, stage='Новый', paid=0):
        return [str(i),stage,name,'10.02.2026',0,paid,phone]
    data = [heading,source(1, '+70000000001'),source(2, '80000000002','Слился',50),
            source(3, '+70000000005 / +70000000006'),source(4,'80000000011','Слился',12)]
    book(orders, data)
    before = [f.read_bytes() for f in (contacts, orders)]
    reject(contacts, orders)
    for held in [{3}, {3,5,6}, {2,3,5}, {True}, [3,5]]:
        reject(contacts, orders, held)
    content, report = prepare_delta(contacts, orders, {3,5})
    assert content.startswith(b'\xef\xbb\xbf')
    assert report['lines']['selected'] == [3,6,14,15] and report['from_held'] == [3,14]
    assert report['lines']['compound_overlap'] == [7,10,11]
    assert report['lines']['duplicate_phone'] == [4,5]
    assert report['counts']['both'] == report['counts']['supplier'] == 1
    assert report['saved_orders'] == 2 and sum(report['counts'].values()) == 14
    assert 'PRIVATE' not in json.dumps(report) and '8000000' not in json.dumps(report)
    assert [f.read_bytes() for f in (contacts, orders)] == before
    assert prepare_delta(contacts, orders, {3,5}) == (content, report)
    subprocess.run(['node', '--input-type=module', '-e', """
      import assert from 'node:assert/strict';
      import {readFileSync} from 'node:fs';
      import {prepareRows,addRows} from './server/transfer-rows.mjs';
      const text=readFileSync(0,'utf8'), state={orders:[{phone:'+70000000001', customer:'PRIVATE'}],activity:[]};
      const {added,summary}=prepareRows('clients',state,text);
      assert.equal(summary.inserted,4);
      assert.equal(summary.errors+summary.duplicates,0);
      assert.equal(added[0].phone,'+7 000 000-00-02');
      assert.equal(added[1].phone,'0000000004');
      assert.equal(added[1].name,'@PRIVATE');
      assert.ok(added.every(client=>!client.externalId));
      addRows('clients',state,added,'test',new Date().toISOString());
      assert.equal(state.orders.length,1);
      assert.equal(prepareRows('clients',state,text).summary.duplicates,4);
    """], cwd=Path(__file__).resolve().parents[1], input=content, check=True)
    for bad in [source(2,'80000000002','Слился'),source(2,'80000000002','Новый',50),
                source(1,'80000000002','Слился',50)]:
        book(orders, [heading,data[1],bad])
        reject(contacts, orders, {3})
    book(orders, [heading,data[1],source(3,'80000000002','PRIVATE')])
    reject(contacts, orders)
    book(orders, [heading,data[1]])
    assert prepare_delta(contacts, orders)[1]['saved_orders'] == 1
    book(contacts, [head+[' телефон '],rows[1]])
    reject(contacts, orders)
    print('Delta passed: held orders, exclusions, compound phones, role and duplicate controls, CSV replay.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as path:
        test(Path(path))
