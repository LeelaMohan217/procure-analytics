"""Spend Dashboard API.

Reads the cleaned spend table (data/clean/spend.parquet, made by
scripts/clean_spend.py) with DuckDB and returns small JSON answers for the
React dashboard. Every endpoint accepts the same optional filters:
start, end (YYYY-MM-DD), supplier and category (each repeatable).
POST /api/dashboard takes the same filters as JSON and returns every chart at
once; the React page uses it, since picking hundreds of categories would make
a GET URL too long. POST /api/suppliers and /api/categories return one row per supplier or
category for those pages.

Run from the server/ folder:  uv run uvicorn app:app --reload --port 8000
"""

from datetime import date
from pathlib import Path

import duckdb
from typing import Annotated

from fastapi import FastAPI, Query
from pydantic import BaseModel

import dq

DATA = Path(__file__).resolve().parent.parent / "data" / "clean" / "spend.parquet"

# Optional repeatable query parameter, e.g. ?supplier=A&supplier=B
Filter = Annotated[list[str] | None, Query()]

app = FastAPI(title="Procure Analytics API")

# Project 2: Data Quality Checker (/api/dq/*)
app.include_router(dq.router)


def connect():
    con = duckdb.connect()
    con.execute(f"CREATE VIEW spend AS SELECT * FROM read_parquet('{DATA.as_posix()}')")
    return con


def where(start, end, supplier, category):
    """Build a WHERE clause and its parameters from the shared filters."""
    clauses, params = [], []
    if start:
        clauses.append("action_date >= ?")
        params.append(start)
    if end:
        clauses.append("action_date <= ?")
        params.append(end)
    # supplier / category can hold several values (?supplier=A&supplier=B).
    if supplier:
        clauses.append(f"supplier IN ({', '.join('?' * len(supplier))})")
        params.extend(supplier)
    if category:
        clauses.append(f"category IN ({', '.join('?' * len(category))})")
        params.extend(category)
    return ("WHERE " + " AND ".join(clauses)) if clauses else "", params


def rows(sql, params):
    with connect() as con:
        cur = con.execute(sql, params)
        cols = [c[0] for c in cur.description]
        return [dict(zip(cols, r)) for r in cur.fetchall()]


@app.get("/api/options")
def options():
    """Values for the filter dropdowns and the date range of the data."""
    with connect() as con:
        lo, hi = con.execute("SELECT min(action_date), max(action_date) FROM spend").fetchone()
        suppliers = [
            r[0]
            for r in con.execute(
                "SELECT supplier FROM spend GROUP BY supplier ORDER BY sum(amount) DESC"
            ).fetchall()
        ]
        categories = [
            r[0]
            for r in con.execute(
                "SELECT category FROM spend GROUP BY category ORDER BY sum(amount) DESC"
            ).fetchall()
        ]
    return {"min_date": lo, "max_date": hi, "suppliers": suppliers, "categories": categories}


@app.get("/api/summary")
def summary(start: date | None = None, end: date | None = None, supplier: Filter = None, category: Filter = None):
    """The three number cards: total spend, suppliers, orders (contract awards)."""
    w, p = where(start, end, supplier, category)
    return rows(
        f"""
        SELECT sum(amount)              AS total_spend,
               count(DISTINCT supplier) AS suppliers,
               count(DISTINCT award_id) AS orders,
               count(*)                 AS transactions
        FROM spend {w}
        """,
        p,
    )[0]


@app.get("/api/spend-by-month")
def spend_by_month(start: date | None = None, end: date | None = None, supplier: Filter = None, category: Filter = None):
    w, p = where(start, end, supplier, category)
    return rows(
        f"""
        SELECT strftime(date_trunc('month', action_date), '%Y-%m') AS month,
               sum(amount) AS spend
        FROM spend {w}
        GROUP BY 1 ORDER BY 1
        """,
        p,
    )


@app.get("/api/top-suppliers")
def top_suppliers(start: date | None = None, end: date | None = None, supplier: Filter = None, category: Filter = None, limit: int = 10):
    w, p = where(start, end, supplier, category)
    return rows(
        f"""
        SELECT supplier, sum(amount) AS spend
        FROM spend {w}
        GROUP BY supplier ORDER BY spend DESC LIMIT ?
        """,
        p + [limit],
    )


@app.get("/api/spend-by-category")
def spend_by_category(start: date | None = None, end: date | None = None, supplier: Filter = None, category: Filter = None):
    w, p = where(start, end, supplier, category)
    return rows(
        f"""
        SELECT category, sum(amount) AS spend
        FROM spend {w}
        GROUP BY category ORDER BY spend DESC
        """,
        p,
    )


@app.get("/api/pareto")
def pareto(start: date | None = None, end: date | None = None, supplier: Filter = None, category: Filter = None):
    """Share of spend that goes to the top 10 suppliers."""
    w, p = where(start, end, supplier, category)
    return rows(
        f"""
        WITH by_supplier AS (
            SELECT supplier, sum(amount) AS spend FROM spend {w} GROUP BY supplier
        ),
        top10 AS (SELECT spend FROM by_supplier ORDER BY spend DESC LIMIT 10)
        SELECT (SELECT sum(spend) FROM top10)       AS top10_spend,
               (SELECT sum(spend) FROM by_supplier) AS total_spend,
               round(100 * (SELECT sum(spend) FROM top10)
                     / nullif((SELECT sum(spend) FROM by_supplier), 0), 1) AS top10_share_pct,
               (SELECT count(*) FROM by_supplier)   AS suppliers
        """,
        p,
    )[0]


class Filters(BaseModel):
    start: date | None = None
    end: date | None = None
    supplier: list[str] = []
    category: list[str] = []


@app.post("/api/dashboard")
def dashboard(f: Filters):
    """Everything the dashboard shows, for one set of filters."""
    args = (f.start, f.end, f.supplier, f.category)
    return {
        "summary": summary(*args),
        "byMonth": spend_by_month(*args),
        "suppliers": top_suppliers(*args),
        "categories": spend_by_category(*args),
        "pareto": pareto(*args),
    }


@app.post("/api/suppliers")
def suppliers(f: Filters):
    """One row per supplier: spend, share of all spend, orders, transactions, first and last order."""
    w, p = where(f.start, f.end, f.supplier, f.category)
    return rows(
        f"""
        SELECT supplier,
               sum(amount)                                  AS spend,
               round(100 * sum(amount) / sum(sum(amount)) OVER (), 2) AS share_pct,
               count(DISTINCT award_id)                     AS orders,
               count(*)                                     AS transactions,
               min(action_date)                             AS first_order,
               max(action_date)                             AS last_order
        FROM spend {w}
        GROUP BY supplier
        ORDER BY spend DESC
        """,
        p,
    )


@app.post("/api/categories")
def categories(f: Filters):
    """One row per category: spend, share of all spend, suppliers, orders, transactions, last order."""
    w, p = where(f.start, f.end, f.supplier, f.category)
    return rows(
        f"""
        SELECT category,
               sum(amount)                                  AS spend,
               round(100 * sum(amount) / sum(sum(amount)) OVER (), 2) AS share_pct,
               count(DISTINCT supplier)                     AS suppliers,
               count(DISTINCT award_id)                     AS orders,
               count(*)                                     AS transactions,
               max(action_date)                             AS last_order
        FROM spend {w}
        GROUP BY category
        ORDER BY spend DESC
        """,
        p,
    )
