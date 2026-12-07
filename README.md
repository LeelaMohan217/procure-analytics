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

## Project 2: Data Quality Checker

Checks a purchase file (CSV or Excel) and lists every problem with its spreadsheet row number (header = row 1).

Pages:

- **Overview** (`/data-quality`): how the checker does on all test files: detection rate, problems by type and by column, and results against the answer key
- **Check a file** (`/data-quality/check`): pick a test file or upload your own, see its score and every problem, download the Excel report
- **Rules & score** (`/data-quality/rules`): each check with examples, and how the score works

API: `GET /api/dq/overview`, `GET /api/dq/samples`, `POST /api/dq/check` (`?format=xlsx` for the Excel report).

### Test files

`data/dq/` holds made-up data from [Faker](https://faker.readthedocs.io/), so there is no real personal info:

- `clean.csv`: 1,000 purchases (date, supplier, item, quantity, unit_price, total) with no mistakes
- `dirty_1.csv` … `dirty_5.csv`: copies with mistakes planted on purpose
- `answer_key.csv`: every planted mistake (file, row, column, problem, value)

Rebuild them (seeded, so the output is the same each time):

```
cd server
uv run python ../scripts/make_dq_files.py
```

### Checks

| Problem | Rule |
|---|---|
| Blank value | An empty cell in any column |
| Text in number column | quantity, unit_price or total is not a plain number ("N/A", "12 pcs") |
| Zero or negative price | unit_price ≤ 0 |
| Total doesn't match | quantity × unit_price differs from total by more than 1 cent |
| Duplicate row | Same as an earlier row in every column (the later copy is flagged) |
| Badly formatted date | Not a real date in YYYY-MM-DD form |
| Future date | After today |

Bonus (a warning, not counted in the score): supplier names that look like the same company spelled two ways, such as "Perez Inc" and "perez inc". Names are compared after removing case, punctuation and suffixes like Inc/LLC.

### Score

**Score = 100 × rows with no problems ÷ all rows**, to one decimal. A row with two problems counts once. Example: dirty_1 has 57 bad rows out of 1,000, so 100 × 943 ÷ 1,000 = 94.3.

### Results against the answer key

| File | Planted | Found | Missed | False alarms | Score | Name warnings |
|---|---|---|---|---|---|---|
| clean.csv | 0 | 0 | 0 | 0 | 100.0 | 0 |
| dirty_1.csv | 57 | 57 | 0 | 0 | 94.3 | 3 / 3 |
| dirty_2.csv | 55 | 55 | 0 | 0 | 94.5 | 3 / 3 |
| dirty_3.csv | 54 | 54 | 0 | 0 | 94.6 | 3 / 3 |
| dirty_4.csv | 56 | 56 | 0 | 0 | 94.4 | 3 / 3 |
| dirty_5.csv | 53 | 53 | 0 | 0 | 94.7 | 3 / 3 |

### Report

The page shows the score, then each problem with its row number, column and value. **Download Excel report** saves the same report as an .xlsx file with three sheets: Summary, Problems, and Supplier warnings.
