from __future__ import annotations

import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from statistics import median
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public" / "data" / "livesklad.json"
OUTPUT = ROOT / "src" / "generated" / "repairPrices.ts"
RECENT_DAYS = 180
GENERIC_WORKS = {"ремонт", "работа", "услуга", "прочее"}


def normalize(value: str) -> str:
    return re.sub(r"[^a-zа-я0-9]+", " ", value.lower().replace("ё", "е")).strip()


def canonical_work(value: str) -> str:
    # В старой базе встречаются латинские буквы внутри русских слов.
    translations = {"a": "а", "e": "е", "o": "о", "p": "р", "c": "с", "x": "х", "y": "у"}
    cleaned = re.sub(r"\s+", " ", value.strip())
    return re.sub(r"(?<=[А-Яа-я])[aepcoxy](?=[А-Яа-я])", lambda match: translations[match.group(0)], cleaned)


def device_type(value: str) -> str:
    item = normalize(value)
    if "геймпад" in item or "джойстик" in item:
        return "Геймпад"
    if "пристав" in item or "playstation" in item:
        return "Игровая приставка"
    if "планшет" in item:
        return "Планшет"
    if "ноутбук" in item or "компьютер" in item:
        return "Ноутбук"
    if "колонк" in item or "акустик" in item:
        return "Колонка"
    if "телефон" in item or "смартфон" in item:
        return "Смартфон"
    return value.strip() or "Другое"


def canonical_model(brand: str, model: str) -> str:
    name = re.sub(r"\s+", " ", model.strip())
    normalized_name = normalize(name)
    normalized_brand = normalize(brand)
    if normalized_brand == "apple" and not re.search(r"iphone|ipad|ipod|watch|macbook", normalized_name):
        name = "iPhone " + name
    elif normalized_brand == "samsung" and re.match(r"^[aа]\d", normalized_name):
        name = "Galaxy " + name
    elif normalized_brand == "xiaomi" and normalized_name.startswith("note "):
        name = "Redmi " + name
    if normalized_brand and normalized_brand not in normalize(name):
        name = brand.strip() + " " + name
    return name.strip()


def order_type(order: dict[str, Any]) -> str:
    current = device_type(order["device"].get("type", ""))
    if current != "Другое":
        return current
    value = normalize(order["device"].get("brand", "") + " " + order["device"].get("model", ""))
    if re.search(r"\bps[45]\b|playstation", value):
        return "Геймпад" if re.search(r"dualsense|dualshock|геймпад|джойстик", value) else "Игровая приставка"
    if re.search(r"xbox|dualsense|dualshock|геймпад|джойстик", value):
        return "Геймпад"
    if re.search(r"jbl|колонк", value):
        return "Колонка"
    if re.search(r"apple|iphone|samsung|galaxy|xiaomi|redmi|poco|honor|huawei|tecno|infinix|realme|oppo|vivo|nokia", value):
        return "Смартфон"
    return current


def part_category(work: str) -> str | None:
    value = normalize(work)
    if re.search(r"диспл|экран|тачскрин", value):
        return "Дисплеи"
    if re.search(r"аккумулятор|батаре|\bакб\b", value):
        return "Аккумуляторы"
    if re.search(r"потенциометр|аналог|стик", value):
        return "3D-аналоги"
    if re.search(r"грибок|ремкомплект", value):
        return "Ремкомплекты и грибки"
    if re.search(r"разъем|зарядн", value):
        return "Разъёмы"
    if "шлейф" in value:
        return "Шлейфы"
    if "камер" in value:
        return "Камеры"
    return None


def aliases(work: str) -> list[str]:
    value = normalize(work)
    result: list[str] = []
    if "диспл" in value and "замен" in value:
        result += ["Замена дисплея", "Замена экрана"]
    if "потенциометр" in value or "стик" in value:
        result += ["Дрейф стика", "Замена потенциометров стика"]
    if "аккумулятор" in value:
        result += ["Замена АКБ", "Замена батареи"]
    if "чистк" in value or "обслуживан" in value:
        result += ["Чистка", "Чистка и обслуживание"]
    if "диагност" in value:
        result += ["Диагностика устройства"]
    if "разъем" in value or "зарядн" in value:
        result += ["Замена разъёма", "Замена разъёма зарядки"]
    return sorted(set(item for item in result if normalize(item) != value))


def percentile(values: list[float], fraction: float) -> float:
    ordered = sorted(values)
    if len(ordered) == 1:
        return ordered[0]
    position = (len(ordered) - 1) * fraction
    lower = int(position)
    upper = min(lower + 1, len(ordered) - 1)
    return ordered[lower] + (ordered[upper] - ordered[lower]) * (position - lower)


def money(value: float) -> str:
    rounded = round(value)
    return f"{rounded:,}".replace(",", " ") + " ₽"


def recommended(observations: list[dict[str, Any]], cutoff: datetime) -> tuple[float, list[dict[str, Any]], list[dict[str, Any]]]:
    recent = [item for item in observations if item["date"] >= cutoff]
    old = [item for item in observations if item["date"] < cutoff]
    basis = recent or observations
    counts = Counter(item["price"] for item in basis)
    most_common = counts.most_common()
    if most_common and most_common[0][1] >= 2:
        top_count = most_common[0][1]
        repeated = [price for price, count in most_common if count == top_count]
        latest_dates = {price: max(item["date"] for item in basis if item["price"] == price) for price in repeated}
        price = max(repeated, key=lambda value: latest_dates[value])
    else:
        price = median([item["price"] for item in basis])
    return round(price, 2), recent, old


def reason_for(
    observations: list[dict[str, Any]],
    recent: list[dict[str, Any]],
    old: list[dict[str, Any]],
    model: str,
    model_medians: dict[str, float] | None = None,
    global_median: float | None = None,
) -> str:
    current = median([item["price"] for item in recent]) if recent else None
    previous = median([item["price"] for item in old]) if old else None
    if current is not None and previous and abs(current - previous) / previous >= 0.10:
        return f"Цена изменилась со временем: раньше медиана {money(previous)}, за последние {RECENT_DAYS} дней — {money(current)}."
    if model and global_median:
        current_all = median([item["price"] for item in observations])
        if global_median and abs(current_all - global_median) / global_median >= 0.20:
            return f"Модель влияет на стоимость работы: здесь медиана {money(current_all)}, по всем моделям — {money(global_median)}."
    if not model and model_medians and len(model_medians) >= 2:
        low = min(model_medians.values())
        high = max(model_medians.values())
        if low and (high - low) / low >= 0.20:
            return f"Основная причина разброса — модель: медианы работы по моделям от {money(low)} до {money(high)}."
    single = [item["price"] for item in observations if item["worksInOrder"] == 1]
    combined = [item["price"] for item in observations if item["worksInOrder"] > 1]
    if len(single) >= 2 and len(combined) >= 2:
        one = median(single)
        many = median(combined)
        if one and abs(many - one) / one >= 0.10:
            return f"Влияет состав заказа: отдельно — {money(one)}, вместе с другими работами — {money(many)}."
    prices = [item["price"] for item in observations]
    if min(prices) == max(prices):
        return "Цена стабильна во всех подходящих заказах."
    if model:
        return "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя."
    return "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену."


def confidence(count: int, recent_count: int) -> str:
    if count >= 10 and recent_count >= 3:
        return "high"
    if count >= 4 or recent_count >= 2:
        return "medium"
    return "low"


def build_rule(
    work: str,
    observations: list[dict[str, Any]],
    cutoff: datetime,
    model: str = "",
    model_medians: dict[str, float] | None = None,
    global_median: float | None = None,
) -> dict[str, Any]:
    price, recent, old = recommended(observations, cutoff)
    prices = [item["price"] for item in observations]
    types = sorted(set(item["type"] for item in observations if item["type"]))
    rule = {
        "id": "price-" + hashlib.sha1((normalize(work) + "|" + normalize(model)).encode("utf-8")).hexdigest()[:12],
        "issue": work,
        "workName": work,
        "aliases": aliases(work),
        "deviceTypes": types or ["Другое"],
        "modelPatterns": [model] if model else [""],
        "fixedPrice": price,
        "minPrice": min(prices),
        "maxPrice": max(prices),
        "medianPrice": round(median(prices), 2),
        "sampleCount": len(observations),
        "recentCount": len(recent),
        "confidence": confidence(len(observations), len(recent)),
        "reason": reason_for(observations, recent, old, model, model_medians, global_median),
        "enabled": normalize(work) not in GENERIC_WORKS or bool(model),
        "warrantyMonths": 1,
        "salaryPercent": 20,
    }
    category = part_category(work)
    if category:
        rule["partCategory"] = category
    return rule


def main() -> None:
    payload = json.loads(SOURCE.read_text(encoding="utf-8"))
    observations: list[dict[str, Any]] = []
    for order in payload["orders"]:
        works = [item for item in order.get("items", []) if item.get("kind") == "work" and float(item.get("price") or 0) > 0]
        date = datetime.fromisoformat(order["createdAt"])
        for item in works:
            brand = order["device"].get("brand", "").strip()
            raw_model = order["device"].get("model", "").strip()
            observations.append({
                "work": canonical_work(item["name"]),
                "price": float(item["price"]),
                "model": canonical_model(brand, raw_model) if raw_model else "",
                "brand": brand,
                "type": order_type(order),
                "problem": order.get("problem", ""),
                "status": order["status"],
                "date": date,
                "worksInOrder": len([line for line in order.get("items", []) if line.get("kind") == "work"]),
            })
    if not observations:
        raise RuntimeError("В выгрузке нет работ с ненулевой ценой")
    latest = max(item["date"] for item in observations)
    cutoff = latest - timedelta(days=RECENT_DAYS)

    primary = [item for item in observations if item["status"] in {"Выдан", "Готов"}]
    all_by_work: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for item in observations:
        all_by_work[item["work"]].append(item)
    works = sorted(set(all_by_work), key=lambda value: (-len(all_by_work[value]), value))

    rules: list[dict[str, Any]] = []
    for work in works:
        own = [item for item in primary if item["work"] == work] or all_by_work[work]
        model_groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
        model_names: dict[str, Counter[str]] = defaultdict(Counter)
        for item in own:
            if item["model"]:
                key = normalize(item["model"])
                model_groups[key].append(item)
                model_names[key][item["model"]] += 1
        model_medians = {key: median([entry["price"] for entry in values]) for key, values in model_groups.items()}
        global_median = median([entry["price"] for entry in own])
        for key, group in sorted(model_groups.items(), key=lambda pair: (-len(pair[1]), pair[0])):
            model = model_names[key].most_common(1)[0][0]
            rules.append(build_rule(work, group, cutoff, model=model, global_median=global_median))
        rules.append(build_rule(work, own, cutoff, model_medians=model_medians))

    header = f"// Сформировано scripts/analyze_pricing.py по {len(primary)} позициям работ в выданных и готовых заказах.\n"
    header += f"// Последняя дата наблюдения: {latest.date().isoformat()}; актуальный период: {RECENT_DAYS} дней. Цена относится только к работе.\n"
    content = header + "import type { RepairRule } from '../types'\n\nexport const inferredRepairRules: RepairRule[] = "
    content += json.dumps(rules, ensure_ascii=False, indent=2) + "\n"
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(content, encoding="utf-8")

    varying = [rule for rule in rules if not rule["modelPatterns"][0] and rule["minPrice"] != rule["maxPrice"]]
    print(json.dumps({
        "ordersAnalyzed": len(payload["orders"]),
        "completedWorkObservations": len(primary),
        "workObservations": len(observations),
        "workNames": len(works),
        "rules": len(rules),
        "modelRules": sum(1 for rule in rules if rule["modelPatterns"][0]),
        "variableGlobalPrices": len(varying),
        "recentCutoff": cutoff.date().isoformat(),
        "output": str(OUTPUT.relative_to(ROOT)),
    }, ensure_ascii=False, indent=2))
    print("\nОсновные работы:")
    for rule in sorted((rule for rule in rules if not rule["modelPatterns"][0]), key=lambda item: -item["sampleCount"])[:20]:
        print(f"- {rule['workName']}: {money(rule['fixedPrice'])}; n={rule['sampleCount']}; диапазон {money(rule['minPrice'])}–{money(rule['maxPrice'])}; {rule['reason']}")


if __name__ == "__main__":
    main()
