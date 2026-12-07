# Procure Analytics

Spend analytics internship projects. React + Vite + Tailwind front end, FastAPI + DuckDB API (Path B).

## Project 1: Spend Dashboard

EPA contract spending for FY2025 (1 Oct 2024 – 30 Sep 2025).

### Data

- **Source:** USAspending.gov Award Data Archive, https://www.usaspending.gov/download_center/award_data_archive
  Agency: Environmental Protection Agency (068) · Award type: Contracts · Fiscal year: FY2025 · Full file
- **File:** `FY2025_068_Contracts_Full_20261107_1.csv` (34 MB, 13,696 rows, 297 columns)
- **Data as of:** 6 Nov 2026 (shown on the archive page)
- **Downloaded:** 7 Dec 2026

The raw file goes in `data/raw/` and is never edited. Raw and clean data are kept out of Git; download the file from the link above to rebuild.

Column meanings and data quality notes: [docs/data_dictionary.md](docs/data_dictionary.md).

### Run it

```
cd server
uv sync
uv run python ../scripts/clean_spend.py      # data/raw CSV -> data/clean/spend.parquet
uv run uvicorn app:app --reload --port 8000  # API
```

In another terminal, from the project root:

```
npm install
npm run dev                                  # http://localhost:5173/spend
```

### Deploy (Vercel)

Import the GitHub repo at vercel.com (New Project). Vercel builds the React app with Vite and runs the API as a Python function:

- `vercel.json` sends `/api/*` to `api/index.py` (which loads `server/app.py`) and every other path to the React app.
- `requirements.txt` lists the API's Python packages for Vercel.
- `data/clean/spend.parquet` (1.3 MB) is committed so the function can read it. Rebuild it with the cleaning script if the raw file changes.

The first request after a quiet spell can take a few seconds while the function starts.

### Checks

The 5 dashboard questions are in [sql/spend_queries.sql](sql/spend_queries.sql). The dashboard numbers match them to the cent:

| | Value |
|---|---|
| Total spend (net) | $1,713,496,465.71 |
| Suppliers | 1,193 |
| Orders (awards) | 6,494 |
| Transactions | 13,696 |
| Top 10 suppliers' share | 45.6% ($782,182,221.55) |
