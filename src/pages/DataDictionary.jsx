import { CircleCheck, CircleMinus, CircleSlash, Layers, ShieldOff } from 'lucide-react'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@/components/base/table/table'
import ProjectLayout from '../components/ProjectLayout.jsx'
import { sidebarItems } from '../data/spend.js'

// Same content as docs/data_dictionary.md. Keep the two in step.

const facts = [
  { label: 'Transactions', value: '13,696' },
  { label: 'Orders (awards)', value: '6,494' },
  { label: 'Suppliers', value: '1,193' },
  { label: 'Categories', value: '350' },
  { label: 'Net spend', value: '$1,713,496,465.71' },
  { label: 'Dates', value: '2 Oct 2024 – 30 Sep 2025' },
]

const columns = [
  { name: 'transaction_id', type: 'text', raw: 'contract_transaction_unique_key', meaning: 'Unique ID of the transaction. No duplicates.' },
  { name: 'award_id', type: 'text', raw: 'contract_award_unique_key', meaning: 'The contract the transaction belongs to. Counted as "orders" on the dashboard.' },
  { name: 'action_date', type: 'date', raw: 'action_date', meaning: 'Date the transaction was signed.' },
  { name: 'supplier', type: 'text', raw: 'recipient_name', meaning: 'Company that received the contract.' },
  { name: 'category', type: 'text', raw: 'product_or_service_code_description', meaning: 'What was bought, from the Product or Service Code (PSC). 350 values.' },
  { name: 'description', type: 'text', raw: 'transaction_description', meaning: 'Free-text description written by the contracting office.' },
  { name: 'amount', type: 'decimal(18,2)', raw: 'federal_action_obligation', meaning: 'Dollars committed by this transaction. Negative means money taken back.' },
]

const types = {
  text: 'bg-slate-100 text-slate-600',
  date: 'bg-sky-50 text-sky-700',
  'decimal(18,2)': 'bg-emerald-50 text-emerald-700',
}

const notes = [
  {
    icon: CircleMinus,
    tone: 'bg-rose-50 text-rose-600',
    title: 'Negative amounts',
    stat: '2,584 rows · −$277,969,652.48',
    text: 'De-obligations: money taken back from a contract. Kept, so totals are net spend and match USAspending.',
  },
  {
    icon: CircleSlash,
    tone: 'bg-slate-100 text-slate-600',
    title: 'Zero amounts',
    stat: '5,417 rows',
    text: 'Modifications that change dates or terms but not money. Kept; they do not affect totals.',
  },
  {
    icon: Layers,
    tone: 'bg-amber-50 text-amber-600',
    title: 'IDV rows',
    stat: '1,009 rows',
    text: 'Umbrella contracts (BPAs, IDCs) that later orders are placed against. Most carry $0; kept.',
  },
  {
    icon: CircleCheck,
    tone: 'bg-emerald-50 text-emerald-600',
    title: 'No missing values',
    stat: 'All rows complete',
    text: 'Every row has a supplier, category, date and amount.',
  },
  {
    icon: ShieldOff,
    tone: 'bg-indigo-50 text-indigo-600',
    title: 'Personal data dropped',
    stat: '297 → 7 columns',
    text: 'The raw file has officer names and pay, phone and fax numbers and addresses. None are in the clean table.',
  },
]

// System monospace: the theme's font-mono points at an unset variable.
const mono = '[font-family:ui-monospace,SFMono-Regular,Consolas,monospace] text-[12px]'

export default function DataDictionary() {
  return (
    <ProjectLayout title="Spend" items={sidebarItems}>
      <h1 className="text-base font-medium">Data dictionary</h1>
      <p className="mt-1 text-xs text-slate-500">
        What each column in the clean table means, where it comes from, and what to watch for.
      </p>

      {/* Source + size of the data */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Source</p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              USAspending.gov Award Data Archive · EPA (068) · Contracts · FY2025 · Full file
            </p>
            <p className="mt-1 text-xs text-slate-500">
              <span className={mono}>FY2025_068_Contracts_Full_20261107_1.csv</span> → cleaned to{' '}
              <span className={mono}>data/clean/spend.parquet</span>
            </p>
          </div>
          <a
            href="https://www.usaspending.gov/download_center/award_data_archive"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-50"
          >
            Open source ↗
          </a>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-100 bg-slate-100 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map((f) => (
            <div key={f.label} className="bg-white px-3 py-2.5">
              <dt className="text-xs text-slate-500">{f.label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">One row = one contract transaction (a new award or a modification to one).</p>
      </section>

      {/* Columns */}
      <section className="mt-4 rounded-xl border border-slate-200 bg-white pt-3">
        <p className="px-4 pb-3 text-sm font-medium text-slate-800">Columns</p>
        <Table aria-label="Columns" size="sm" selectionMode="none">
          <TableHeader>
            <TableColumn id="name" isRowHeader>Column</TableColumn>
            <TableColumn id="type">Type</TableColumn>
            <TableColumn id="raw">Raw column</TableColumn>
            <TableColumn id="meaning">Meaning</TableColumn>
          </TableHeader>
          <TableBody>
            {columns.map((c) => (
              <TableRow key={c.name} id={c.name}>
                <TableCell>
                  <span className={`${mono} font-medium text-slate-900`}>{c.name}</span>
                </TableCell>
                <TableCell>
                  <span className={`rounded px-1.5 py-0.5 ${mono} ${types[c.type]}`}>{c.type}</span>
                </TableCell>
                <TableCell>
                  <span className={`${mono} text-slate-500`}>{c.raw}</span>
                </TableCell>
                <TableCell>
                  <span className="block min-w-64 whitespace-normal text-slate-600">{c.meaning}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {/* Data quality notes */}
      <p className="mt-6 text-sm font-medium text-slate-800">Things to know</p>
      <div className="stagger mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map(({ icon: Icon, tone, title, stat, text }) => (
          <div
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-center gap-2.5">
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800">{title}</p>
                <p className="text-xs text-slate-500 tabular-nums">{stat}</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">{text}</p>
          </div>
        ))}
      </div>
    </ProjectLayout>
  )
}
