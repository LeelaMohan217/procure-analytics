import { Meter } from '@/components/base/meter/meter'
import ProjectLayout from '../components/ProjectLayout.jsx'
import { mono, problemTypes, sidebarItems } from '../data/dq.js'

const columns = [
  ['date', 'Date of the purchase, YYYY-MM-DD', '2025-03-14'],
  ['supplier', 'Company the item was bought from', 'Perez Inc'],
  ['item', 'What was bought', 'Toner cartridge'],
  ['quantity', 'How many', '12'],
  ['unit_price', 'Price of one, in dollars', '84.50'],
  ['total', 'quantity × unit_price', '1014.00'],
]

const checks = [
  {
    type: 'blank',
    label: 'Blank value',
    rule: 'Any cell that is empty or only spaces.',
    bad: ['(empty)', '" "'],
    why: "A purchase with no supplier or date can't be reported on.",
  },
  {
    type: 'text_in_number',
    label: 'Text in number column',
    rule: 'quantity, unit_price or total that is not a plain number.',
    bad: ['N/A', '12 pcs', 'twelve'],
    why: 'Sums and averages break or quietly skip the row.',
  },
  {
    type: 'bad_price',
    label: 'Zero or negative price',
    rule: 'unit_price of 0 or below.',
    bad: ['0.00', '-10.77'],
    why: 'Usually a refund or a typing slip entered as a purchase.',
  },
  {
    type: 'total_mismatch',
    label: "Total doesn't match",
    rule: 'quantity × unit_price differs from total by more than 1 cent.',
    bad: ['69 × 56.21 ≠ 3886.96'],
    why: 'Spend totals would not add up to the invoices.',
  },
  {
    type: 'duplicate',
    label: 'Duplicate row',
    rule: 'Identical to an earlier row in every column. The later copy is flagged.',
    bad: ['row 717 = row 5'],
    why: 'The same purchase gets counted twice.',
  },
  {
    type: 'bad_date',
    label: 'Badly formatted date',
    rule: 'Not a real date written as YYYY-MM-DD.',
    bad: ['14/03/2025', '2025-02-30', 'not a date'],
    why: '03/04 could be March or April; a fake date breaks monthly charts.',
  },
  {
    type: 'future_date',
    label: 'Future date',
    rule: 'A real date that is after today.',
    bad: ['2030-11-25'],
    why: "A purchase can't have happened yet.",
  },
]

const bands = [
  { range: '95 – 100', tone: 'success', value: 97, text: 'Good: a few rows to fix' },
  { range: '80 – 94.9', tone: 'warning', value: 88, text: 'Needs work before reporting' },
  { range: 'Below 80', tone: 'error', value: 60, text: 'Fix the source before using it' },
]

function Section({ title, subtitle, children }) {
  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-slate-800">{title}</p>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      {children}
    </section>
  )
}

export default function DataQualityRules() {
  return (
    <ProjectLayout title="Data Quality" items={sidebarItems}>
      <h1 className="text-base font-medium">Rules & score</h1>
      <p className="mt-1 text-xs text-slate-500">
        What the checker looks for, and how one number sums up a file. Row numbers are spreadsheet rows: the header is
        row 1.
      </p>

      <div className="stagger">
        <Section title="Expected columns" subtitle="Names aren't case-sensitive, and extra columns are ignored.">
          <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {columns.map(([name, meaning, example]) => (
              <div key={name} className="rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className={`${mono} font-medium text-slate-900`}>{name}</dt>
                <dd className="mt-0.5 text-xs text-slate-500">{meaning}</dd>
                <dd className={`${mono} mt-1 text-slate-400`}>e.g. {example}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Checks" subtitle="Each is an error and lowers the score.">
          <ul className="mt-3 divide-y divide-slate-100">
            {checks.map((c) => (
              <li key={c.type} className="grid gap-2 py-3 sm:grid-cols-[11rem_1fr_14rem] sm:items-start sm:gap-4">
                <span className={`w-fit whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ${problemTypes[c.type].chip}`}>
                  {c.label}
                </span>
                <div>
                  <p className="text-xs text-slate-800">{c.rule}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{c.why}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {c.bad.map((b) => (
                    <span key={b} className={`${mono} rounded bg-rose-50 px-1.5 py-0.5 text-rose-700`}>
                      {b}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-1 rounded-lg bg-slate-50 px-3 py-2.5 text-xs">
            <p className="font-medium text-slate-800">Bonus: supplier names that look alike</p>
            <p className="mt-0.5 text-slate-500">
              Names are compared after removing case, punctuation and endings like Inc, LLC or Group, so{' '}
              <span className={mono}>Perez Inc</span> and <span className={mono}>perez inc</span> match. Shown as a
              warning to review, not counted in the score.
            </p>
          </div>
        </Section>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-medium text-slate-800">How the score works</p>
            <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2.5 text-center text-sm text-indigo-800">
              Score = 100 × <span className="font-medium">rows with no problems</span> ÷{' '}
              <span className="font-medium">all rows</span>
            </p>
            <p className="mt-3 text-xs text-slate-600">
              Example: dirty_1.csv has 1,000 rows and 57 of them have a problem.
            </p>
            <p className={`${mono} mt-1 text-slate-800`}>100 × (1,000 − 57) ÷ 1,000 = 94.3</p>
            <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-500">
              <li>A row with two problems counts once, so the score reads as "share of rows you can trust".</li>
              <li>It doesn't depend on file size: 10 bad rows in 100 and 100 in 1,000 both score 90.</li>
              <li>Supplier-name warnings don't count.</li>
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-medium text-slate-800">Reading the score</p>
            <ul className="mt-3 flex flex-col gap-3">
              {bands.map((b) => (
                <li key={b.range} className="grid grid-cols-[5rem_1fr] items-center gap-3">
                  <span className="text-xs font-medium text-slate-800 tabular-nums">{b.range}</span>
                  <div>
                    <Meter aria-label={b.range} value={b.value} size="sm" showValueLabel={false} tone={b.tone} />
                    <p className="mt-1 text-xs text-slate-500">{b.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Section title="How the test files are made">
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
            <li>
              <span className={mono}>clean.csv</span>: 1,000 fake FY2025 purchases from 25 Faker companies and 15
              office and field items, so there's no real personal data.
            </li>
            <li>
              <span className={mono}>dirty_1</span> to <span className={mono}>dirty_5</span>: copies with 4–12 of each
              mistake planted on random rows, one mistake per row.
            </li>
            <li>
              <span className={mono}>answer_key.csv</span>: every planted mistake with its row and column. The checker's
              results are compared against it on the Overview.
            </li>
            <li>
              Seeded, so <span className={mono}>scripts/make_dq_files.py</span> makes the same files every time.
            </li>
          </ul>
        </Section>
      </div>
    </ProjectLayout>
  )
}
