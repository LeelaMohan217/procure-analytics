import { useEffect, useState } from 'react'
import { Building2, ChartPie, Receipt, Wallet } from 'lucide-react'
import FilterBar from '../components/FilterBar.jsx'
import LoadingOverlay from '../components/LoadingOverlay.jsx'
import ProjectLayout from '../components/ProjectLayout.jsx'
import { MonthlySpendCard } from '../components/SpendCharts.jsx'
import TopTenCard from '../components/TopTenCard.jsx'
import { useCountUp } from '@/hooks/use-count-up'
import { dateRangeField, getJson, sidebarItems } from '../data/spend.js'

const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const count = new Intl.NumberFormat('en-US')

const emptyFilters = { start: '', end: '', supplier: [], category: [] }

// Solid tints for the number cards' icon tiles.
const tones = {
  indigo: 'bg-indigo-50 text-indigo-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
}

// `value` is a number; it rolls to each new figure when the filters change.
// `decimals` keeps that many places through the (whole-number) count-up.
function Stat({ icon: Icon, tone, label, value, format, decimals = 0, detail }) {
  const f = 10 ** decimals
  const shown = useCountUp(Math.round(value * f)) / f
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2.5">
        <span className={`flex size-8 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
      <p className="mt-3 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">{format(shown)}</p>
      <p className="mt-0.5 text-xs text-slate-400 tabular-nums">{detail ?? ' '}</p>
    </div>
  )
}

export default function SpendDashboard() {
  const [options, setOptions] = useState(null)
  const [filters, setFilters] = useState(emptyFilters)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getJson('/api/options').then(setOptions).catch((e) => setError(e.message))
  }, [])

  // One request for every chart. Filters arrive only when Done is clicked.
  useEffect(() => {
    let stale = false // a newer request replaced this one
    getJson('/api/dashboard', filters)
      .then((d) => {
        if (stale) return
        setData(d)
        setError(null)
      })
      .catch((e) => !stale && setError(e.message))
      .finally(() => !stale && setLoading(false))
    return () => {
      stale = true
    }
  }, [filters])

  return (
    <ProjectLayout title="Spend" items={sidebarItems}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-base font-medium">Dashboard</h1>
            <p className="mt-1 text-xs text-slate-500">
              EPA contract spending, FY2025 (Oct 2024 – Sep 2025). Source: USAspending.gov.
            </p>
          </div>
          <FilterBar
            values={filters}
            onChange={(next) => {
              setLoading(true)
              setFilters(next)
            }}
            fields={[
              dateRangeField,
              { type: 'search', key: 'supplier', label: 'Supplier', options: options?.suppliers, placeholder: 'Search suppliers' },
              { type: 'search', key: 'category', label: 'Category', options: options?.categories, placeholder: 'Search categories' },
            ]}
          />
        </div>

        {error && (
          <p className="animate-fade-up mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Couldn't load the data: {error}. Is the API running on port 8000?
          </p>
        )}

        {/* While fetching: blur the whole screen, block clicks, and show the message in the center */}
        {loading && <LoadingOverlay />}

        {data && (
          <>
            {/* Number cards */}
            <div className="stagger mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat
                icon={Wallet}
                tone="indigo"
                label="Total spend"
                value={data.summary.total_spend ?? 0}
                format={(v) => compact.format(v)}
                detail={exact.format(data.summary.total_spend ?? 0)}
              />
              <Stat
                icon={Building2}
                tone="sky"
                label="Suppliers"
                value={data.summary.suppliers}
                format={(v) => count.format(v)}
                detail="paid at least once"
              />
              <Stat
                icon={Receipt}
                tone="amber"
                label="Orders"
                value={data.summary.orders}
                format={(v) => count.format(v)}
                detail={`${count.format(data.summary.transactions)} transactions`}
              />
              <Stat
                icon={ChartPie}
                tone="emerald"
                label="Top 10 suppliers' share"
                value={data.pareto.top10_share_pct ?? 0}
                decimals={1}
                format={(v) => `${v.toFixed(1)}%`}
                detail={`${exact.format(data.pareto.top10_spend ?? 0)} of spend`}
              />
            </div>

            {/* Charts */}
            <div className="stagger mt-4 grid gap-4 lg:grid-cols-2">
              <MonthlySpendCard data={data.byMonth} className="lg:col-span-2" />
              <TopTenCard
                title="Top 10 suppliers"
                endpoint="/api/suppliers"
                nameKey="supplier"
                filters={filters}
                view="funnel"
                className="lg:col-span-2"
              />
              <TopTenCard
                title="Top 10 categories"
                endpoint="/api/categories"
                nameKey="category"
                filters={filters}
                view="donut"
                className="lg:col-span-2"
              />
            </div>
          </>
        )}
    </ProjectLayout>
  )
}
