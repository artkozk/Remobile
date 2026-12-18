"""Build the Remobile Android lookup from Google Play's public, four-column CSV."""
import argparse
import csv
from collections import Counter
import hashlib
import io
import json
from pathlib import Path
import re
import tempfile
import unicodedata
from urllib.request import urlopen


SOURCE = "https://storage.googleapis.com/play_public/supported_devices.csv"
OUTPUT = Path(__file__).resolve().parents[1] / "public/remobile/model-codes.android.json"
COLUMNS = ["Retail Branding", "Marketing Name", "Device", "Model"]
BRANDS = {
    "oppo": "OPPO", "realme": "realme", "tecno": "TECNO", "vivo": "vivo",
    "sense": "Sense", "mg series": "MG Series",
    "poco": "POCO", "redmi": "Redmi", "lge": "LG", "tct (alcatel)": "Alcatel",
}
# Google does not supply a form-factor column. Keep phones and named tablets,
# but exclude recognizable TV receivers, watches, development kits and PCs.
OTHER_DEVICES = re.compile(
    r"\b(?:tv|[a-z]*tv|tvbox|stb|dongle|ott|box|projector|projecteur|television|"
    r"chromecast|bravia|googlecast|shield|set.top|soundbar|speaker|receiver|"
    r"watch\w*|smartwatch\w*|wear(?:able)?|gear|band|buds|camera|player|"
    r"display|monitor|signage|smartboard|kiosk|printer|scanner|terminal|pos|"
    r"automotive|car|headunit|navigation|chromebook|chrome ?os|chromebase|"
    r"chromebox|laptop|notebook|cheets|emulator|android sdk|development kit|"
    r"4k|2k|uhd|oled|qled|hdmi|dvb|cast|stick)\b", re.I,
)
OTHER_MARKERS = re.compile(
    r"androidtv|iptv|mitv|mibox|aquos-tv|[248]k[a-z]{0,2}tv|watch|eyewear|player|"
    r"posterminal|whiteboard|smart board|smart screen|kstb|hitv|katv|dtv01|"
    r"\b(?:lcd|xled|led|uhd|oled|qled|stb|ifpd|tv|aiplus4k|aipro4k|tr3bf|"
    r"smartbox|netbox|visionboard|desktop|ops|diagnostic|panel|"
    r"vileparle|pay phone|interactive|chromecast|gateway|broadband)", re.I,
)
INVALID = {
    "", "unknown", "none", "null", "na", "test", "android", "androiddevice", "generic",
    "tablet", "smartphone", "mobilephone", "eea", "row", "latam",
    "europe", "usa", "russia", "india", "canada", "australia", "flipkartindiaprivatelimited",
}
CODE = re.compile(r"[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*")


def clean(value):
    text = unicodedata.normalize("NFKC", value).replace("\\'", "'")
    return " ".join(text.split())


def key(value):
    return "".join(char for char in value.casefold() if char.isalnum() or char == "+")


def convert(row):
    brand, name, device, model = map(clean, row)
    if any(key(field) in INVALID or re.search(r"[<>\\\x00-\x1f]", field) for field in (brand, name, model)):
        return None
    description = " ".join((brand, name, device, model)).replace("_", " ")
    if OTHER_DEVICES.search(description) or OTHER_MARKERS.search(description) or "**" in name:
        return None
    if brand == "Samsung" and re.match(r"(?:SM-[RL]\d|YP-G|EK-|WAF)", model):
        return None

    # "Device" is often a firmware codename. Only use the label in "Model".
    # Omit an explicit vendor prefix when it is repeated on a model code.
    code = re.sub(rf"^{re.escape(brand)}(?: Mobile)?[\s_]+", "", model, flags=re.I)
    code = re.sub(r"^(?:SAMSUNG|TECNO|Infinix|ASUS|HUAWEI|ZTE)-", "", code, flags=re.I)
    token = key(code)
    if not CODE.fullmatch(code) or not any(c.isdigit() for c in token):
        return None
    # Do not let short retail names like M10 and A14 shadow the phone a
    # technician is typing. Retain explicit three-character OEM codes (BE6).
    short_code = len(token) == 3 and (brand.lower() in {"tecno", "acer", "htc", "itel"}
                                       or sum(ch.isalpha() for ch in token) >= 2)
    if not short_code and not 4 <= len(token) <= 24:
        return None
    if token.isdigit() and len(token) > 12:
        return None

    brand = BRANDS.get(brand.lower(), brand)
    for parent, sub in (("Xiaomi", "Redmi"), ("Xiaomi", "POCO"), ("Huawei", "Honor"),
                        ("OPPO", "realme"), ("TCL", "Alcatel")):
        if brand == parent and re.match(rf"^{sub}[\s_-]", name, re.I):
            brand = sub
    name = re.sub(rf"^{re.escape(brand)}(?: Mobile)?[\s_]+", "", name, flags=re.I)
    name = clean(name.replace("_", " "))
    title = key(name)
    if re.sub(r"(?:eea|eu|us|usa|ru|row|neu|wifi)$", "", title) == token:
        return None
    if title in INVALID or title in {token, key(brand), key(model), key(brand) + token}:
        return None
    if token == key(brand) + title or len(name) > 110 or len(brand) > 40:
        return None
    return code, brand, name


def identity(row):
    return tuple(map(key, row))


def generate(data):
    text = data.decode("utf-16-le").removeprefix("\ufeff")
    reader = csv.reader(io.StringIO(text, newline=""), strict=True)
    if next(reader) != COLUMNS:
        raise ValueError("Unexpected Google Play CSV header")
    unique = {}
    count = 0
    for raw in reader:
        count += 1
        if len(raw) != len(COLUMNS):
            raise ValueError(f"Unexpected columns at row {reader.line_num}")
        item = convert(raw)
        if item:
            # One code can map to multiple retail names. Never resolve a tie by order.
            unique.setdefault(identity(item), item)
    print("Source rows:", count, "SHA-256:", hashlib.sha256(data).hexdigest())
    return [unique[index] for index in sorted(unique)]


def encode(rows):
    # One tuple per line keeps catalog updates reviewable and diffs localized.
    lines = (json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows)
    return ("[\n" + ",\n".join(lines) + "\n]\n").encode("utf-8")


def check(rows):
    if any(not isinstance(row, (tuple, list)) or len(row) != 3 or
           not all(isinstance(value, str) and value for value in row) for row in rows):
        raise ValueError("Expected three non-empty strings in each row")
    keys = [identity(row) for row in rows]
    if keys != sorted(set(keys)):
        raise ValueError("Duplicate or unsorted mappings")
    codes = Counter(row[0] for row in keys)
    brands = Counter(row[1] for row in rows)
    print(len(keys), "mappings;", len(codes), "codes;", sum(n > 1 for n in codes.values()),
          "ambiguous codes;", len(brands), "brands;", len(encode(rows)), "bytes")
    print(brands.most_common(24))
    excluded = [
        ["Example", "Example 7", "internal123", ""],
        ["Example", "X999", "device3", "X999"],
        ["Example", "Smart TV", "abc", "EX2345"],
        ["Example", "Pixel Watch 3", "abc", "EX2346"],
    ]
    if any(convert(row) is not None for row in excluded):
        raise ValueError("An incomplete code, placeholder, TV or watch passed the filter")
    if len(codes) < 12000 or len(brands) < 600:
        raise ValueError("Small or truncated catalog. Check the source before replacing the current file.")
    for code, brand, name in rows:
        if not CODE.fullmatch(code) or not any(c.isdigit() for c in code) or key(code) == key(name):
            raise ValueError(f"Bad code for {brand}: {code}")
    expected = [
        ("SM-A226B", "Samsung", "Galaxy A22 5G"), ("SM-A226B", "Samsung", "Galaxy A22s 5G"),
        ("SM-X710", "Samsung", "Galaxy Tab S9"), ("2407FPN8EG", "Xiaomi", "14T Pro"),
        ("CPH2387", "OPPO", "A57"), ("A063", "Nothing", "Phone (1)"),
        ("SM-A525F", "Samsung", "Galaxy A52"), ("SM-A526B", "Samsung", "Galaxy A52 5G"),
        ("SM-A528B", "Samsung", "Galaxy A52s 5G"), ("VOG-L29", "Huawei", "P30 Pro"),
        ("M2101K6G", "Redmi", "Note 10 Pro"), ("M2102J20SG", "POCO", "X3 Pro"),
        ("CPH2581", "OnePlus", "12"), ("RMX3085", "realme", "8"),
        ("CRT-NX1", "Honor", "90 Lite"), ("V2145", "vivo", "X80 Pro"),
        ("X6833B", "Infinix", "NOTE 30"), ("KI5q", "TECNO", "SPARK 10"),
        ("XQ-AT51", "Sony", "Xperia 1 II"), ("XT1635-02", "Motorola", "Moto Z Play"),
    ]
    missing = set(map(identity, expected)) - set(keys)
    if missing:
        raise ValueError(f"Review missing reference mappings: {sorted(missing)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--csv", type=Path, help="Previously saved UTF-16LE CSV")
    source.add_argument("--download", action="store_true", help="Fetch the public Google Play list via HTTPS")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--check", action="store_true", help="Validate without changing the catalog (default)")
    action.add_argument("--write", action="store_true", help="Replace the checked-in JSON after validation")
    args = parser.parse_args()
    if args.download:
        with urlopen(SOURCE, timeout=30) as response:
            if response.geturl() != SOURCE or response.headers.get_content_type() != "text/csv":
                raise ValueError("Unexpected Google Play response")
            limit = 16 * 1024 * 1024
            data = response.read(limit + 1)
            if len(data) > limit or len(data) != int(response.headers.get("Content-Length", len(data))):
                raise ValueError("Unexpected Google Play CSV size")
    elif args.csv:
        data = args.csv.read_bytes()
    else:
        if args.write:
            parser.error("--write requires --csv or --download")
        data = None
    rows = generate(data) if data is not None else json.loads(OUTPUT.read_bytes())
    check(rows)
    body = encode(rows)
    print("JSON SHA-256:", hashlib.sha256(body).hexdigest())
    if not args.write:
        if OUTPUT.read_bytes().replace(b"\r\n", b"\n") != body:
            raise SystemExit("Data differs. Inspect the source before running with --write.")
        return
    with tempfile.NamedTemporaryFile(dir=OUTPUT.parent, delete=False) as temp:
        temp.write(body)
    Path(temp.name).replace(OUTPUT)


if __name__ == "__main__":
    main()
