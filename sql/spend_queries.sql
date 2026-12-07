-- Spend Dashboard: the 5 questions, written against data/clean/spend.parquet.
-- Run with DuckDB from the project root (e.g. paste into the duckdb CLI).
-- The API (server/app.py) runs the same queries, so dashboard numbers must match these.

CREATE OR REPLACE VIEW spend AS SELECT * FROM 'data/clean/spend.parquet';

-- 1. Total spend, number of suppliers, orders (awards) and transactions
SELECT sum(amount)              AS total_spend,
       count(DISTINCT supplier) AS suppliers,
       count(DISTINCT award_id) AS orders,
       count(*)                 AS transactions
FROM spend;

-- 2. Spend by month
SELECT strftime(date_trunc('month', action_date), '%Y-%m') AS month,
       sum(amount) AS spend
FROM spend
GROUP BY 1 ORDER BY 1;

-- 3. Top 10 suppliers by spend
SELECT supplier, sum(amount) AS spend
FROM spend
GROUP BY supplier ORDER BY spend DESC LIMIT 10;

-- 4. Spend by category (product or service code)
SELECT category, sum(amount) AS spend
FROM spend
GROUP BY category ORDER BY spend DESC;

-- 5. Share of spend going to the top 10 suppliers
WITH by_supplier AS (SELECT supplier, sum(amount) AS spend FROM spend GROUP BY supplier),
     top10 AS (SELECT spend FROM by_supplier ORDER BY spend DESC LIMIT 10)
SELECT (SELECT sum(spend) FROM top10) AS top10_spend,
       round(100 * (SELECT sum(spend) FROM top10) / (SELECT sum(spend) FROM by_supplier), 1) AS top10_share_pct;
