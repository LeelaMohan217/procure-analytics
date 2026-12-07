# Data dictionary: Spend Dashboard

**Clean table:** `data/clean/spend.parquet` (made by `scripts/clean_spend.py`)
**Source:** `data/raw/FY2025_068_Contracts_Full_20261107_1.csv`, USAspending.gov Award Data Archive, EPA (agency 068), Contracts, FY2025, Full file. See the README for the link and dates.

One row = one contract transaction (a new award or a modification to one).
13,696 rows · 6,494 awards · 1,193 suppliers · net $1,713,496,465.71 · 2024-10-02 to 2025-09-30.

| Column | Type | Raw column | Meaning |
|---|---|---|---|
| `transaction_id` | text | `contract_transaction_unique_key` | Unique ID of the transaction. No duplicates. |
| `award_id` | text | `contract_award_unique_key` | The contract the transaction belongs to. Counted as "orders" on the dashboard. |
| `action_date` | date | `action_date` | Date the transaction was signed. |
| `supplier` | text | `recipient_name` | Company that received the contract. |
| `category` | text | `product_or_service_code_description` | What was bought, from the Product or Service Code (PSC). 350 values. |
| `description` | text | `transaction_description` | Free-text description written by the contracting office. |
| `amount` | decimal(18,2) | `federal_action_obligation` | Dollars committed by this transaction. |

## Things to know

- **Negative amounts (2,584 rows, −$277,969,652.48)** are de-obligations: money taken back from a contract. They are kept, so totals are net spend and match USAspending.
- **Zero amounts (5,417 rows)** are modifications that change dates or terms but not money. Kept, they do not affect totals.
- **IDV rows (1,009)** are umbrella contracts (BPAs, IDCs) that later orders are placed against. Most carry $0; they are kept.
- **No missing values** in supplier, category, date or amount.
- **Dropped on purpose:** the raw file's 297 columns include officer names and pay, phone and fax numbers and addresses. None of these are in the clean table.
