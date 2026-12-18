"""Offline Windows entry. No installation or network. Use only its own pinned wheels."""
import hashlib
from pathlib import Path
import sys

wheels = {
    'defusedxml-0.7.1-py2.py3-none-any.whl': 'a352e7e428770286cc899e2542b6cdaedb2b4953ff269a210103ec58f6198a61',
    'et_xmlfile-2.0.0-py3-none-any.whl': '7a91720bc756843502c3b7504c77b8fe44217c85c537d85037f0f536151b2caa',
    'openpyxl-3.1.5-py2.py3-none-any.whl': '5282c12b107bffeef825f4617dc029afaf41d0ea60823bbb665ef3079dc79de2',
}
here = Path(__file__).resolve().parent


def run():
    for name, sha in wheels.items():
        path = here/'wheels'/name
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != sha:
            print('Проверка комплекта не прошла. Распакуйте архив полностью в новую папку.')
            return 1
        sys.path.insert(0, str(path))
    sys.path.insert(0, str(here))
    from prepare_livesklad import Invalid, prepare, save
    import json
    print('Подготовка архива Лайвсклада. CRM не подключена.')
    print('Допустимые имена книг — orders.xlsx, parts.xlsx, transactions.xlsx.')
    raw = sys.argv[1] if len(sys.argv)==2 else input('Папка со свежими выгрузками    ').strip().strip('"')
    if not raw:
        return 0
    folder = Path(raw)
    if not folder.is_dir() or folder.resolve()==here:
        print('Укажите отдельную папку с книгами XLSX.')
        return 1
    names = {'orders':'orders.xlsx', 'transactions':'transactions.xlsx', 'stock':'parts.xlsx'}
    files = {k:folder/name for k,name in names.items() if (folder/name).is_file()}
    if not files:
        print('Подходящих книг нет. Проверьте имена файлов и папку.')
        return 1
    if any(p.name.lower() not in names.values() for p in folder.iterdir() if p.suffix.lower()=='.xlsx'):
        print('Есть лишние или открытые книги XLSX. Скопируйте нужные выгрузки в отдельную пустую папку.')
        return 1
    try:
        content = prepare(files)
        groups = {g['kind']:g for g in json.loads(content)['datasets']}
        for key, label in [('orders','Заказы'),('transactions','История транзакций'),('stock','Остатки')]:
            print(label, '—', groups[key]['expected'] if key in groups else 'нет книги, раздел не переносится')
        print('Часть персональных полей и доступов исключена. Условия переноса описаны в инструкции.')
        print('Пакет содержит данные клиентов. Храните его в закрытой папке.')
        if input('Для записи локального файла Remobile.json введите ДА    ').strip() != 'ДА':
            print('Отменено. Файл не создан.')
            return 0
        save(content,folder/'Remobile.json')
    except Invalid as exc:
        print(str(exc))
        return 1
    print('Файл Remobile.json сохранён рядом с книгами. Импорт в CRM не запускался.')
    print('Дальше откройте «Архив импорта» → «Загрузить архив LiveSklad» и сверьте сводку.')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(run())
    except (KeyboardInterrupt, EOFError):
        sys.exit(1)
    except Exception:
        print('Не удалось прочитать книгу или записать пакет. Проверьте формат XLSX, права и свободное место.')
        sys.exit(1)
