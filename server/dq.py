"""Data Quality Checker (Project 2): reads a purchase file and lists every problem.

Expected columns: date, supplier, item, quantity, unit_price, total.
Row numbers are spreadsheet rows: the header is row 1, the first purchase row 2.

Checks (errors, each with its row number):
  blank           an empty cell in any column
  text_in_number  quantity, unit_price or total that isn't a plain number
  bad_price       unit_price of zero or below
  total_mismatch  quantity x unit_price differs from total by more than 1 cent
  duplicate       a row identical to an earlier one (the later copy is flagged)
  bad_date        a date that isn't a real YYYY-MM-DD date
  future_date     a date after today

Bonus (warnings, not in the score): supplier names that look like the same
company spelled differently, e.g. "Perez Inc" and "perez inc".

Score = 100 x (rows with no errors / all rows), to one decimal.
"""

import io
import re
from datetime import date
from decimal import Decimal, InvalidOperation
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path

import pandas as pd
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

SAMPLES = Path(__file__).resolve().parent.parent / "data" / "dq"
COLUMNS = ["date", "supplier", "item", "quantity", "unit_price", "total"]
NUMBERS = ["quantity", "unit_price", "total"]
NUMBER = re.compile(r"^-?\d+(\.\d+)?$")
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SUFFIXES = r"\b(inc|llc|ltd|plc|corp|corporation|co|company|group|and sons|sons)\b"

LABELS = {
    "blank": "Blank value",
    "text_in_number": "Text in number column",
    "bad_price": "Zero or negative price",
    "total_mismatch": "Total doesn't match",
    "duplicate": "Duplicate row",
    "bad_date": "Badly formatted date",
    "future_date": "Future date",
}

router = APIRouter(prefix="/api/dq")


# ---------- reading ----------

def read_file(name, data):
    """Every cell as text, so nothing is silently converted."""
    if name.lower().endswith((".xlsx", ".xlsm")):
        # keep_default_na=False: text like "N/A" stays text instead of becoming a blank.
        df = pd.read_excel(io.BytesIO(data), dtype=object, keep_default_na=False)
        # Excel stores real dates as dates and numbers as numbers; write them back as plain text.
        def text(v):
            if v is None or (isinstance(v, float) and pd.isna(v)):
                return ""
            if hasattr(v, "date") and callable(v.date):
                return v.date().isoformat()
            if isinstance(v, float) and v.is_integer():
                return str(int(v))
            return str(v)
        df = df.map(text)
    else:
        df = pd.read_csv(io.BytesIO(data), dtype=str, keep_default_na=False, encoding="utf-8-sig")
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    missing = [c for c in COLUMNS if c not in df.columns]
    if missing:
        raise HTTPException(400, f"Missing column(s): {', '.join(missing)}. Expected: {', '.join(COLUMNS)}.")
    return df[COLUMNS]


# ---------- checks ----------

def name_key(name):
    s = re.sub(r"[^a-z0-9 ]", " ", name.lower())
    s = re.sub(SUFFIXES, " ", s)
    return " ".join(s.split())


def similar_suppliers(df):
    """Groups of supplier spellings that look like one company. Rows of the less common spellings are listed."""
    names = df["supplier"].str.strip()
    names = names[names != ""]
    counts = names.value_counts()
    groups = {}  # key -> {spelling: count}
    keys = []
    for spelling, n in counts.items():
        k = name_key(spelling)
        # Same key, or a near-identical key (a typo), joins an existing group.
        match = k if k in groups else next(
            (g for g in keys if len(keys) <= 2000 and SequenceMatcher(None, k, g).ratio() >= 0.92), None
        )
        if match is None:
            groups[k] = {}
            keys.append(k)
            match = k
        groups[match][spelling] = n

    out = []
    for spellings in groups.values():
        if len(spellings) < 2:
            continue
        main = max(spellings, key=spellings.get)
        others = [s for s in spellings if s != main]
        rows = [int(i) + 2 for i in names.index[names.isin(others)]]
        out.append({
            "main": main,
            "spellings": [{"name": s, "rows": spellings[s]} for s in sorted(spellings, key=spellings.get, reverse=True)],
            "rows": sorted(rows),
        })
    return out


def check(df):
    problems = []

    def add(i, column, kind, value, detail=""):
        problems.append({"row": int(i) + 2, "column": column, "type": kind, "label": LABELS[kind],
                         "value": value, "detail": detail})

    # Duplicates first: a copied row is reported once as a duplicate, not again for each of its cells.
    dup = df.duplicated(keep="first")
    first_row = {}
    for i, row in df.iterrows():
        key = tuple(row)
        if dup[i]:
            add(i, "", "duplicate", "", f"Same as row {first_row[key] + 2}")
        else:
            first_row.setdefault(key, i)

    today = date.today()
    for i, r in df[~dup].iterrows():
        nums = {}
        for col in COLUMNS:
            v = r[col].strip()
            if v == "":
                add(i, col, "blank", r[col])
            elif col in NUMBERS:
                if NUMBER.match(v):
                    nums[col] = Decimal(v)
                else:
                    add(i, col, "text_in_number", v, "Not a plain number")

        if "unit_price" in nums and nums["unit_price"] <= 0:
            add(i, "unit_price", "bad_price", r["unit_price"], "Price must be above zero")

        if len(nums) == 3:
            expected = nums["quantity"] * nums["unit_price"]
            if abs(expected - nums["total"]) > Decimal("0.01"):
                add(i, "total", "total_mismatch", r["total"],
                    f"{nums['quantity']} x {nums['unit_price']} = {expected:.2f}")

        d = r["date"].strip()
        if d:
            try:
                if not ISO_DATE.match(d):
                    raise ValueError
                parsed = date.fromisoformat(d)
            except ValueError:
                add(i, "date", "bad_date", d, "Use YYYY-MM-DD")
            else:
                if parsed > today:
                    add(i, "date", "future_date", d, f"After today ({today.isoformat()})")

    problems.sort(key=lambda p: (p["row"], COLUMNS.index(p["column"]) if p["column"] else -1))
    total_rows = len(df)
    bad_rows = len({p["row"] for p in problems})
    counts = {k: 0 for k in LABELS}
    for p in problems:
        counts[p["type"]] += 1
    return {
        "rows": total_rows,
        "clean_rows": total_rows - bad_rows,
        "score": round(100 * (total_rows - bad_rows) / total_rows, 1) if total_rows else 0.0,
        "counts": counts,
        "labels": LABELS,
        "problems": problems,
        "warnings": similar_suppliers(df),
    }


# ---------- answer key (sample files only) ----------

def accuracy(name, result):
    key_path = SAMPLES / "answer_key.csv"
    if name not in sample_names():
        return None
    key = pd.read_csv(key_path, dtype=str, keep_default_na=False)
    key = key[key["file"] == name]
    errors = key[key["problem"] != "similar_supplier"]
    expected = {(int(r.row), r.column, r.problem) for r in errors.itertuples()}
    found = {(p["row"], p["column"], p["type"]) for p in result["problems"]}
    as_list = lambda s: [{"row": r, "column": c, "type": t, "label": LABELS[t]} for r, c, t in sorted(s)]
    warn_expected = {int(r) for r in key[key["problem"] == "similar_supplier"]["row"]}
    warn_found = {r for w in result["warnings"] for r in w["rows"]}
    return {
        "expected": len(expected),
        "found": len(expected & found),
        "missed": as_list(expected - found),
        "false_alarms": as_list(found - expected),
        "warnings_expected": len(warn_expected),
        "warnings_found": len(warn_expected & warn_found),
    }


def sample_names():
    return ["clean.csv"] + [f"dirty_{n}.csv" for n in range(1, 6)]


# ---------- Excel report ----------

def excel_report(name, result):
    from openpyxl import Workbook
    from openpyxl.styles import Font

    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"
    bold = Font(bold=True)
    for row in [
        ["Data quality report"],
        ["File", name],
        ["Checked on", date.today().isoformat()],
        ["Rows", result["rows"]],
        ["Rows with no problems", result["clean_rows"]],
        ["Quality score (0-100)", result["score"]],
        ["How the score works", "100 x rows with no problems / all rows"],
        [],
        ["Problem", "Count"],
        *[[LABELS[k], v] for k, v in result["counts"].items()],
        ["Total problems", len(result["problems"])],
    ]:
        ws.append(row)
    for cell in ("A1", "A9", "B9"):
        ws[cell].font = bold
    ws.column_dimensions["A"].width = 28
    ws.column_dimensions["B"].width = 44

    ps = wb.create_sheet("Problems")
    ps.append(["Row", "Column", "Problem", "Value", "Detail"])
    for p in result["problems"]:
        ps.append([p["row"], p["column"] or "(whole row)", p["label"], p["value"], p["detail"]])
    for c in ps[1]:
        c.font = bold
    for col, w in zip("ABCDE", (8, 14, 26, 22, 30)):
        ps.column_dimensions[col].width = w

    ws2 = wb.create_sheet("Supplier warnings")
    ws2.append(["Likely the same company", "Spellings (rows using each)", "Rows to review"])
    for w in result["warnings"]:
        ws2.append([w["main"], "; ".join(f"{s['name']} ({s['rows']})" for s in w["spellings"]),
                    ", ".join(map(str, w["rows"]))])
    for c in ws2[1]:
        c.font = bold
    for col, w in zip("ABC", (30, 50, 30)):
        ws2.column_dimensions[col].width = w

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf


# ---------- endpoints ----------

@router.get("/samples")
def samples():
    key = pd.read_csv(SAMPLES / "answer_key.csv", dtype=str, keep_default_na=False)
    errors = key[key["problem"] != "similar_supplier"]
    return [{"name": n, "planted": int((errors["file"] == n).sum())} for n in sample_names()]


@lru_cache(maxsize=1)
def _overview(today):
    """Every test file checked once a day (the future-date check depends on today)."""
    files = []
    by_column = {c: 0 for c in COLUMNS + ["(whole row)"]}
    for name in sample_names():
        result = check(read_file(name, (SAMPLES / name).read_bytes()))
        acc = accuracy(name, result)
        for p in result["problems"]:
            by_column[p["column"] or "(whole row)"] += 1
        files.append({
            "name": name,
            "rows": result["rows"],
            "clean_rows": result["clean_rows"],
            "score": result["score"],
            "problems": len(result["problems"]),
            "counts": result["counts"],
            "expected": acc["expected"],
            "found": acc["found"],
            "missed": len(acc["missed"]),
            "false_alarms": len(acc["false_alarms"]),
            "warnings_expected": acc["warnings_expected"],
            "warnings_found": acc["warnings_found"],
        })
    return {"labels": LABELS, "files": files, "by_column": by_column}


@router.get("/overview")
def overview():
    return _overview(date.today())


@router.post("/check")
async def run_check(sample: str | None = Form(None), file: UploadFile | None = File(None), format: str = "json"):
    """Check a sample file (form field `sample`) or an uploaded CSV/Excel (`file`).
    ?format=xlsx returns the Excel report instead of JSON."""
    if file is not None:
        name, data = file.filename or "upload.csv", await file.read()
    elif sample in sample_names():
        name, data = sample, (SAMPLES / sample).read_bytes()
    else:
        raise HTTPException(400, "Choose a sample file or upload a CSV/Excel file.")

    try:
        df = read_file(name, data)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "Couldn't read that file. Upload a CSV or .xlsx with a header row.")

    result = check(df)
    if format == "xlsx":
        stem = Path(name).stem
        return StreamingResponse(
            excel_report(name, result),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{stem}_quality_report.xlsx"'},
        )
    return {"file": name, **result, "accuracy": accuracy(name, result) if file is None else None}
