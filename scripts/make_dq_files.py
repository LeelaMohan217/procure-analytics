"""Make the Data Quality Checker test files (Project 2).

Writes to data/dq/:
  clean.csv              1,000 fake purchases with no mistakes
  dirty_1.csv … dirty_5  copies of clean.csv with mistakes planted on purpose
  answer_key.csv         every planted mistake: file, row, column, problem, value

Row numbers are spreadsheet rows: the header is row 1, the first purchase row 2.
Each planted mistake gets its own row, so every row has at most one problem.
Seeded, so running it again gives the same files.

Also plants a few supplier-name variants ("Acme Inc" vs "ACME, Inc.") in the
dirty files. Those are warnings for the bonus check, not errors, so they are
listed in the answer key with problem "similar_supplier".

Run from the server/ folder:  uv run python ../scripts/make_dq_files.py
"""

import csv
import random
import re
from datetime import date, timedelta
from difflib import SequenceMatcher
from pathlib import Path

from faker import Faker

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "dq"
ROWS = 1000
COLUMNS = ["date", "supplier", "item", "quantity", "unit_price", "total"]
FY_START, FY_END = date(2024, 10, 1), date(2025, 9, 30)

# Items with a sensible unit price range in dollars.
CATALOG = {
    "Copy paper (box)": (28, 45),
    "Toner cartridge": (60, 140),
    "Safety gloves (pair)": (2, 9),
    "Hard hat": (15, 40),
    "Laptop": (650, 1800),
    "Monitor 27in": (180, 420),
    "Office chair": (120, 480),
    "Water sampling kit": (85, 260),
    "Lab reagent (1L)": (30, 190),
    "Hi-vis vest": (6, 18),
    "Cleaning supplies": (12, 75),
    "Network switch": (220, 900),
    "Field notebook": (4, 15),
    "Printer": (150, 700),
    "Air filter": (20, 95),
}

SUFFIXES = r"\b(inc|llc|ltd|plc|corp|corporation|co|company|group|and sons|sons)\b"


def name_key(name):
    """Lower case, no punctuation or company suffixes: 'Acme, Inc.' -> 'acme'."""
    s = re.sub(r"[^a-z0-9 ]", " ", name.lower())
    s = re.sub(SUFFIXES, " ", s)
    return " ".join(s.split())


def pick_suppliers(fake, n=25):
    """n Faker company names that don't look alike, so the clean file has no warnings."""
    chosen = []
    while len(chosen) < n:
        name = fake.company()
        k = name_key(name)
        if all(SequenceMatcher(None, k, name_key(c)).ratio() < 0.8 for c in chosen):
            chosen.append(name)
    return chosen


def make_clean(fake, rng):
    suppliers = pick_suppliers(fake)
    days = (FY_END - FY_START).days
    rows = []
    seen = set()
    while len(rows) < ROWS:
        item = rng.choice(list(CATALOG))
        lo, hi = CATALOG[item]
        qty = rng.randint(1, 200)
        price = round(rng.uniform(lo, hi), 2)
        row = {
            "date": (FY_START + timedelta(days=rng.randint(0, days))).isoformat(),
            "supplier": rng.choice(suppliers),
            "item": item,
            "quantity": str(qty),
            "unit_price": f"{price:.2f}",
            "total": f"{round(qty * price, 2):.2f}",
        }
        key = tuple(row.values())
        if key not in seen:  # no accidental duplicates in the clean file
            seen.add(key)
            rows.append(row)
    return rows


def variant(name, rng):
    """Same company, spelled differently."""
    options = [name.upper(), name.replace(",", "") + ".", name.lower(), name.replace(" and ", " & ")]
    options = [o for o in options if o != name]
    return rng.choice(options)


def plant(clean, file_no):
    """Copy clean rows and plant mistakes. Returns (rows, answer key entries)."""
    rng = random.Random(1000 + file_no)
    rows = [dict(r) for r in clean]
    key = []
    order = list(range(ROWS))
    rng.shuffle(order)
    free = iter(order)  # each planted mistake takes a fresh row

    def log(i, column, problem, value, note=""):
        key.append({"row": i + 2, "column": column, "problem": problem, "value": value, "note": note})

    counts = {t: rng.randint(4, 12) for t in
              ["blank", "text_in_number", "bad_price", "total_mismatch", "duplicate", "bad_date", "future_date"]}

    for _ in range(counts["blank"]):
        i = next(free)
        col = rng.choice(COLUMNS)
        rows[i][col] = rng.choice(["", " "])
        log(i, col, "blank", rows[i][col])

    for _ in range(counts["text_in_number"]):
        i = next(free)
        col = rng.choice(["quantity", "unit_price", "total"])
        rows[i][col] = rng.choice(["N/A", "twelve", "12 pcs", "abc", "TBD"])
        log(i, col, "text_in_number", rows[i][col])

    for _ in range(counts["bad_price"]):
        i = next(free)
        price = 0.0 if rng.random() < 0.5 else -float(rows[i]["unit_price"])
        rows[i]["unit_price"] = f"{price:.2f}"
        rows[i]["total"] = f"{round(int(rows[i]['quantity']) * price, 2):.2f}"  # total still adds up
        log(i, "unit_price", "bad_price", rows[i]["unit_price"])

    for _ in range(counts["total_mismatch"]):
        i = next(free)
        off = round(rng.uniform(0.05, 50), 2)
        rows[i]["total"] = f"{float(rows[i]['total']) + off:.2f}"
        log(i, "total", "total_mismatch", rows[i]["total"], f"off by {off:.2f}")

    for _ in range(counts["duplicate"]):
        a, b = sorted((next(free), next(free)))  # copy the earlier row onto the later one
        rows[b] = dict(rows[a])
        log(b, "", "duplicate", "", f"same as row {a + 2}")

    for _ in range(counts["bad_date"]):
        i = next(free)
        d = date.fromisoformat(rows[i]["date"])
        rows[i]["date"] = rng.choice(
            [d.strftime("%d/%m/%Y"), d.strftime("%B %d, %Y"), f"{d.year}-02-30", f"{d.year}/13/01", "not a date"]
        )
        log(i, "date", "bad_date", rows[i]["date"])

    for _ in range(counts["future_date"]):
        i = next(free)
        rows[i]["date"] = date(rng.choice([2030, 2031]), rng.randint(1, 12), rng.randint(1, 28)).isoformat()
        log(i, "date", "future_date", rows[i]["date"])

    # Bonus: one supplier spelled two ways on a few untouched rows (a warning, not an error).
    target = rng.choice(sorted({r["supplier"] for r in clean}))
    alt = variant(target, rng)
    for i in [i for i in free if rows[i]["supplier"] == target][:3]:
        rows[i]["supplier"] = alt
        log(i, "supplier", "similar_supplier", alt, f"same company as '{target}'")

    return rows, key


def write(path, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator="\n")
        w.writeheader()
        w.writerows(rows)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    fake = Faker("en_US")
    Faker.seed(42)
    clean = make_clean(fake, random.Random(42))
    write(OUT / "clean.csv", clean)

    answer = []
    for n in range(1, 6):
        rows, key = plant(clean, n)
        write(OUT / f"dirty_{n}.csv", rows)
        answer += [{"file": f"dirty_{n}.csv", **k} for k in sorted(key, key=lambda k: k["row"])]

    with (OUT / "answer_key.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["file", "row", "column", "problem", "value", "note"], lineterminator="\n")
        w.writeheader()
        w.writerows(answer)

    errors = [a for a in answer if a["problem"] != "similar_supplier"]
    print(f"Wrote clean.csv and dirty_1..5.csv ({ROWS:,} rows each) to {OUT.relative_to(ROOT)}")
    print(f"Answer key: {len(errors)} planted mistakes + {len(answer) - len(errors)} supplier-name warnings")


if __name__ == "__main__":
    main()
