"""Clean the raw EPA FY2025 contracts file into data/clean/spend.parquet.

Reads the USAspending Award Data Archive CSV in data/raw/ (never edited) and
keeps only the 7 columns the dashboard needs. No personal data is carried over
(the raw file has officer names, phone numbers and addresses; all dropped).

Run from the server/ folder:  uv run python ../scripts/clean_spend.py
"""

from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "FY2025_068_Contracts_Full_20261107_1.csv"
OUT = ROOT / "data" / "clean" / "spend.parquet"

SQL = f"""
COPY (
    SELECT
        contract_transaction_unique_key                    AS transaction_id,
        contract_award_unique_key                          AS award_id,
        CAST(action_date AS DATE)                          AS action_date,
        trim(recipient_name)                               AS supplier,
        trim(product_or_service_code_description)          AS category,
        trim(transaction_description)                      AS description,
        -- DECIMAL keeps sums exact to the cent. Negative = money taken back
        -- (de-obligation); kept so totals match USAspending's net figures.
        CAST(federal_action_obligation AS DECIMAL(18, 2))  AS amount
    FROM read_csv('{RAW.as_posix()}', all_varchar = true)
    ORDER BY action_date, transaction_id
) TO '{OUT.as_posix()}' (FORMAT parquet)
"""


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect()
    con.execute(SQL)
    n, awards, total = con.execute(
        f"SELECT count(*), count(DISTINCT award_id), sum(amount) FROM '{OUT.as_posix()}'"
    ).fetchone()
    print(f"Wrote {OUT.relative_to(ROOT)}: {n:,} transactions, {awards:,} awards, ${total:,.2f}")


if __name__ == "__main__":
    main()
