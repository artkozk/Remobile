from __future__ import annotations

import json
import re
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
IMPORT = ROOT / "import" / "livesklad"
OUTPUT = ROOT / "public" / "data" / "livesklad.json"


def rows(name: str):
    sheet = load_workbook(IMPORT / name, read_only=True, data_only=True).active
    values = sheet.iter_rows(values_only=True)
    headers = [str(value).strip() for value in next(values)]
    for values_row in values:
        yield dict(zip(headers, values_row))


def text(value: Any) -> str:
    return "" if value is None else str(value).strip()


def number(value: Any) -> float:
    if value in (None, ""):
        return 0
    if isinstance(value, (int, float)):
        return value
    cleaned = re.sub(r"[^0-9,.-]", "", str(value).replace(" ", "").replace("\xa0", "")).replace(",", ".")
    try:
        return float(cleaned) if cleaned else 0
    except ValueError:
        return 0


def iso(value: Any) -> str:
    raw = text(value)
    if not raw:
        return ""
    for fmt in ("%d.%m.%Y %H:%M", "%d.%m.%Y"):
        try:
            return datetime.strptime(raw, fmt).isoformat(timespec="minutes")
        except ValueError:
            pass
    return raw


def normalized(value: str) -> str:
    return re.sub(r"[^a-zа-я0-9]+", " ", value.lower().replace("ё", "е")).strip()


def split_items(raw: str, kind: str, order_id: str, total_cost: float) -> list[dict[str, Any]]:
    result = []
    matches = list(re.finditer(r"(?:^|\n|;)\s*(\d+(?:[.,]\d+)?)\s*x\s*(.+?)\s*\(\s*([\d\s\u00a0\u202f]+(?:[.,]\d+)?)\s*руб\.?\s*\)", raw, re.I))
    if not matches and raw.strip():
        matches = []
    cost_left = total_cost
    for index, match in enumerate(matches):
        qty = number(match.group(1)) or 1
        name = re.sub(r"\s+", " ", match.group(2)).strip(" ;")
        price = number(match.group(3))
        remaining = len(matches) - index
        item_cost = round(cost_left / remaining, 2) if remaining else 0
        cost_left -= item_cost
        result.append({
            "id": f"{order_id}-{kind}-{index + 1}", "kind": kind, "name": name,
            "qty": qty, "price": price, "cost": item_cost / qty,
            "warranty": "", "salaryPercent": 0, "source": "custom",
        })
    return result


def infer_brand(name: str, group: str) -> str:
    value = normalized(name)
    if any(word in value for word in ("iphone", "apple", "айфон")):
        return "Apple"
    if any(word in value for word in ("xiaomi", "redmi", "poco", "сяоми")):
        return "Xiaomi"
    if "samsung" in value or "galaxy" in value:
        return "Samsung"
    if "honor" in value:
        return "Honor"
    if "huawei" in value:
        return "Huawei"
    if any(word in value for word in ("dualsense", "dualshock", "playstation", "ps4", "ps5")):
        return "Sony"
    if "xbox" in value:
        return "Microsoft"
    if "jbl" in value:
        return "JBL"
    leaf = group.strip("/").split("/")[-1] if group else ""
    known = {"Apple", "Xiaomi", "Samsung", "Honor", "Huawei", "Sony", "Microsoft", "JBL", "Lenovo", "Tecno", "Blackview"}
    return leaf if leaf in known else "Универсальное"


def infer_types(name: str, group: str) -> list[str]:
    value = normalized(name + " " + group)
    if any(word in value for word in ("геймпад", "dualsense", "dualshock", "xbox", "3d аналог", "потенциометр", "грибок")):
        return ["Геймпад"]
    if any(word in value for word in ("playstation", "ps4", "ps5", "игровых приставок")):
        return ["Игровая приставка"]
    if any(word in value for word in ("колонк", "jbl")):
        return ["Колонка"]
    if any(word in value for word in ("ssd", "ноутбук", "жесткий диск", "накопител")):
        return ["Ноутбук"]
    return ["Смартфон"]


def infer_models(name: str) -> list[str]:
    value = normalized(name)
    patterns = [
        r"iphone\s+\d{1,2}(?:\s+pro\s+max|\s+pro|\s+plus|\s+mini)?",
        r"redmi\s+note\s+\d{1,2}[a-z]?(?:\s+pro\s+plus|\s+pro)?(?:\s+5g)?",
        r"redmi\s+\d{1,2}[a-z]?", r"poco\s+[a-z]\d(?:\s+pro)?",
        r"galaxy\s+[a-z]\d{2}", r"dualsense\s+ps5", r"dualshock\s+ps4",
        r"xbox\s+series(?:\s+[xs])?", r"playstation\s+[45]", r"charge\s+\d",
    ]
    found = []
    for pattern in patterns:
        for match in re.findall(pattern, value):
            model = re.sub(r"\biphone\b", "iPhone", match, flags=re.I)
            model = re.sub(r"\bredmi\b", "Redmi", model, flags=re.I)
            model = re.sub(r"\bnote\b", "Note", model, flags=re.I)
            model = re.sub(r"\bpoco\b", "Poco", model, flags=re.I)
            model = re.sub(r"\bgalaxy\b", "Galaxy", model, flags=re.I)
            model = re.sub(r"\bpro\b", "Pro", model, flags=re.I)
            model = re.sub(r"\bplus\b", "Plus", model, flags=re.I)
            model = re.sub(r"\bmini\b", "Mini", model, flags=re.I)
            model = re.sub(r"\bmax\b", "Max", model, flags=re.I)
            model = re.sub(r"\bdualsense\b", "DualSense", model, flags=re.I)
            model = re.sub(r"\bdualshock\b", "DualShock", model, flags=re.I)
            model = re.sub(r"\bplaystation\b", "PlayStation", model, flags=re.I)
            model = re.sub(r"\bxbox\b", "Xbox", model, flags=re.I)
            model = re.sub(r"\bseries\b", "Series", model, flags=re.I)
            model = re.sub(r"\bcharge\b", "Charge", model, flags=re.I)
            found.append(model)
    return list(dict.fromkeys(found))


def import_parts(orders: list[dict[str, Any]]) -> list[dict[str, Any]]:
    remains = {text(row["Код"]): row for row in rows("parts.xlsx")}
    historical_prices: dict[str, float] = {}
    for order in orders:
        for item in order["items"]:
            if item["kind"] == "part" and number(item["price"]) > 0:
                historical_prices.setdefault(normalized(item["name"]), number(item["price"]))
    result = []
    for row in rows("catalog.xlsx"):
        code = text(row["Код"])
        stock_row = remains.get(code, {})
        name = text(row["Наименование"])
        group = text(row["Полная группа"] or stock_row.get("Полная группа"))
        group_parts = [part for part in group.split("/") if part]
        category = group_parts[0] if group_parts else "Без группы"
        warranty_days = number(row["Гарантия в днях"] or stock_row.get("Гарантия в днях"))
        warranty_months = number(row["Гарантия в месяцах"] or stock_row.get("Гарантия в месяцах"))
        result.append({
            "id": f"ls-{code}", "code": code, "name": name,
            "brand": infer_brand(name, group), "category": category,
            "group": group, "deviceTypes": infer_types(name, group),
            "models": infer_models(name), "stock": number(stock_row.get("Остаток")),
            "minStock": number(row["Неснижаемый остаток"] or stock_row.get("Неснижаемый остаток")),
            "purchasePrice": number(row["Закупочная"] or stock_row.get("Закупочная")),
            "repairPrice": number(stock_row.get("Ремонтная") or stock_row.get("Розничная") or historical_prices.get(normalized(name))),
            "retailPrice": number(stock_row.get("Розничная") or historical_prices.get(normalized(name))),
            "supplier": text(stock_row.get("Поставщик")) or "Склад",
            "warrantyDays": warranty_days or warranty_months * 30,
        })
    return result


def import_orders() -> tuple[list[dict[str, Any]], Counter, Counter, int]:
    result = []
    statuses = Counter()
    device_types = Counter()
    clients = set()
    used_order_ids = set()
    for row in rows("orders.xlsx"):
        order_id = text(row["Номер заказа"])
        if not order_id:
            continue
        source_id = order_id
        suffix = 2
        while source_id in used_order_ids:
            source_id = f"{order_id}-{suffix}"
            suffix += 1
        used_order_ids.add(source_id)
        status = text(row["Статус"]) or "Новый"
        if status == "Слился":
            status = "Без ремонта"
        if status == "В работе":
            status = "На ремонте"
        if status == "Ожидает запчасть":
            status = "Ждет запчасть"
        works = split_items(text(row["Выполненные работы"]), "work", source_id, number(row["Себестоимость работ"]))
        parts = split_items(text(row["Установленные запчасти"]), "part", source_id, number(row["Себестоимость запчастей"]))
        total = number(row["Сумма заказа"] or row["Ориентировочная цена"])
        customer_name = text(row["Имя"]) or "Клиент не указан"
        phone = text(row["Телефон"])
        clients.add((customer_name, phone))
        created = iso(row["Дата создания"])
        result.append({
            "id": f"ls-{source_id}", "number": order_id, "createdAt": created,
            "dueDate": iso(row["Крайний срок"]), "readyAt": iso(row["Дата готовности"]),
            "issuedAt": iso(row["Дата выдачи"]), "status": status,
            "orderType": text(row["Тип заказа"]) or "Платный",
            "customer": {"name": customer_name, "phone": phone},
            "device": {
                "type": text(row["Тип устройства"]) or "Другое", "brand": text(row["Марка"]),
                "model": text(row["Модель"]), "serial": text(row["Серийный номер / IMEI"]),
                "color": text(row["Цвет"]), "kit": text(row["Комплектация"]),
                "appearance": text(row["Внешний вид"]), "password": text(row["Пароль"]),
            },
            "problem": text(row["Неисправность"]), "items": works + parts,
            "prepayment": number(row["Оплачено по заказу"]),
            "manager": text(row["Менеджер"] or row["Менеджер создавший заказ"]),
            "master": text(row["Мастер"]), "comment": text(row["Комментарий приемщика"]),
            "recommendations": text(row["Вердикт"]),
            "advertisingSource": text(row["Источник рекламы заказа"]),
            "location": text(row["Локация"]),
            "totalOverride": total if not works and not parts else None,
            "costOverride": number(row["Себестоимость заказа"]) if not works and not parts else None,
            "history": [],
        })
        statuses[status] += 1
        device_types[text(row["Тип устройства"]) or "Другое"] += 1
    return result, statuses, device_types, len(clients)


def import_cash(orders: list[dict[str, Any]]) -> dict[str, Any]:
    order_by_number = {order["number"]: order["id"] for order in orders}
    transactions = []
    transfer_groups: dict[tuple[str, float], list[dict[str, Any]]] = {}
    for index, row in enumerate(rows("transactions.xlsx")):
        at = iso(row["Дата"])
        amount = number(row["Сумма"])
        category = text(row["Статья"])
        recipient = text(row["Получатель"])
        employee = "e1" if normalized(recipient) in ("баннов данил", "данил баннов") else "e2" if "кожакин" in normalized(recipient) else None
        document = text(row["Номер"])
        transaction = {
            "id": f"LS-CASH-{index + 1}", "document": document, "at": at,
            "accountId": "main", "amount": amount,
            "method": "Наличными" if text(row["Форма оплаты"]) == "Наличными" else "Безналом", "category": category,
            "balanceAfter": 0, "orderId": order_by_number.get(document),
            "employeeId": employee if category == "Выплата заработной платы" else None,
            "employeeName": text(row["Ответственный"]), "recipient": recipient,
            "comment": text(row["Примечание"]),
            "payrollKey": at[:10] if category == "Выплата заработной платы" else None,
        }
        transactions.append(transaction)
        if category in ("Перемещение денег из кассы", "Перемещение денег в кассу"):
            transfer_groups.setdefault((at, abs(amount)), []).append(transaction)
    for pair_index, pair in enumerate(transfer_groups.values()):
        if len(pair) == 2 and {item["amount"] > 0 for item in pair} == {True, False}:
            transfer_id = f"LS-TRANSFER-{pair_index + 1}"
            for item in pair:
                item["transferId"] = transfer_id
                item["relatedAccountId"] = "main"
    balances = {"Наличными": 10235.0, "Безналом": -697.2}
    for transaction in transactions:
        method = transaction["method"]
        transaction["balanceAfter"] = round(balances[method], 2)
        balances[method] = round(balances[method] - transaction["amount"], 2)
    return {
        "accounts": [{"id": "main", "name": "Наличные", "cashBalance": 10235, "bankBalance": -697.2, "archived": False}],
        "transactions": transactions,
    }


def main():
    orders, statuses, device_types, client_count = import_orders()
    parts = import_parts(orders)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "version": 2, "source": "LiveSklad", "exportedAt": datetime.now().isoformat(timespec="seconds"),
        "orders": orders, "parts": parts, "cash": import_cash(orders),
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps({
        "orders": len(orders), "parts": len(parts), "clients": client_count,
        "transactions": len(payload["cash"]["transactions"]),
        "positiveStock": sum(1 for part in parts if part["stock"] > 0),
        "statuses": statuses, "deviceTypes": device_types,
        "outputBytes": OUTPUT.stat().st_size,
    }, ensure_ascii=False, indent=2, default=dict))


if __name__ == "__main__":
    main()
