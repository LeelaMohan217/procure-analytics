import { useEffect, useState } from 'react'
import { Meter } from '@/components/base/meter/meter'
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control'
import DonutChart from './DonutChart.jsx'
import FunnelChart from './FunnelChart.jsx'
import { fyQuarters, getJson } from '../data/spend.js'
import Tooltip from './Tooltip.jsx'

const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// The card's quarter, narrowed further by the page's date filter.
function periodFilters(filters, q) {
  const start = filters.start && filters.start > q.start ? filters.start : q.start
  const end = filters.end && filters.end < q.end ? filters.end : q.end
  return start > end ? null : { ...filters, start, end }
}

// Meter that grows from empty when a row first appears, then eases between values.
function GrowMeter({ value, ...props }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(value))
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <Meter value={shown} {...props} />
}

/**
 * Top 10 suppliers or categories, as a ranked list with a meter per row
 * (view="list"), a funnel-style column chart (view="funnel") or a donut with
 * an "All other" slice (view="donut"), with a
 * Full year / Q1–Q4 switch. Fetches its own rows so the switch doesn't reload
 * the whole dashboard. The page filters still apply.
 */
export default function TopTenCard({ title, endpoint, nameKey, filters, view = 'list', className = '' }) {
  const [period, setPeriod] = useState(fyQuarters[0].label)
  const [rows, setRows] = useState(null) // top 10 rows
  const [total, setTotal] = useState(0) // all spend in the period
  const [fetching, setFetching] = useState(true)
  const [active, setActive] = useState(null) // hovered column / slice

  const q = fyQuarters.find((p) => p.label === period)
  const body = periodFilters(filters, q)

  const key = JSON.stringify(body)
  useEffect(() => {
    let stale = false
    const b = JSON.parse(key)
    const req = b ? getJson(endpoint, b) : Promise.resolve([])
    req
      .then((d) => {
        if (stale) return
        setRows(d.slice(0, 10))
        setTotal(d.reduce((s, r) => s + r.spend, 0))
      })
      .catch(() => !stale && setRows([]))
      .finally(() => !stale && setFetching(false))
    return () => {
      stale = true
    }
  }, [endpoint, key])

  const top = rows ?? []
  const sum = top.reduce((s, r) => s + r.spend, 0)
  const share = total ? (sum / total) * 100 : 0
  const max = Math.max(...top.map((r) => r.spend), 1)
  const periodName = period === 'Full year' ? 'FY2025' : period
  // Rows for the charts. The donut adds the rest of the period's spend as one slice.
  const items = top.map((r) => ({ name: r[nameKey], value: r.spend, share: r.share_pct }))
  const rest = total - sum
  if (view === 'donut' && top.length && rest > 0) {
    items.push({ name: `All other ${endpoint.split('/').pop()}`, value: rest, share: Math.round((rest / total) * 10000) / 100, other: true })
  }
  const point = view !== 'list' && active !== null ? items[active] : null

  return (
    <section className={`flex min-w-0 flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {/* Hovering a chart column or slice swaps the headline to that row */}
          <p className="truncate text-xs text-slate-500">{point ? (point.other ? point.name : `${active + 1}. ${point.name}`) : title}</p>
          <p
            key={point ? point.name : 'total'}
            className="animate-number-fade mt-0.5 text-xl font-semibold tracking-tight text-slate-900 tabular-nums"
          >
            {compact.format(point ? point.value : sum)}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {point
              ? `${exact.format(point.value)} · ${point.share}% of spend in ${periodName}`
              : top.length
                ? `${Math.round(share * 10) / 10}% of spend in ${periodName}`
                : ' '}
          </p>
        </div>
        <SegmentedControl
          aria-label={`${title} period`}
          selectedKeys={[period]}
          onSelectionChange={(keys) => {
            const next = [...keys][0]
            if (next && next !== period) {
              setFetching(true)
              setPeriod(next)
            }
          }}
          className="text-xs"
        >
          {fyQuarters.map((p) => (
            <SegmentedControlItem key={p.label} id={p.label} className="!px-2 !py-0.5 !text-xs">
              {p.label === 'Full year' ? 'FY' : p.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      {view !== 'list' ? (
        <div className={`transition-opacity duration-200 ${fetching ? 'opacity-50' : ''}`}>
          {/* Keyed by the rows shown, so the chart animates in again for each new period */}
          {top.length > 0 &&
            (view === 'funnel' ? (
              <FunnelChart key={key} rows={items} active={active} onActiveChange={setActive} />
            ) : (
              <DonutChart key={key} rows={items} total={total} active={active} onActiveChange={setActive} />
            ))}
          {rows && top.length === 0 && (
            <p className="flex h-32 items-center justify-center text-sm text-slate-400">No spend in this period.</p>
          )}
        </div>
      ) : (
      <ol className={`stagger flex flex-col transition-opacity duration-200 ${fetching ? 'opacity-50' : ''}`}>
        {top.map((r, i) => (
          <li key={r[nameKey]} className="-mx-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-50">
            <div className="flex items-baseline gap-2.5 text-xs">
              <span className="w-4 shrink-0 text-right text-slate-400 tabular-nums">{i + 1}</span>
              <Tooltip content={r[nameKey]} whenTruncated className="min-w-0 flex-1 truncate font-medium text-slate-700">
                {r[nameKey]}
              </Tooltip>
              <Tooltip content={exact.format(r.spend)} className="shrink-0 text-slate-900 tabular-nums">
                {compact.format(r.spend)}
              </Tooltip>
              <span className="w-12 shrink-0 text-right text-slate-400 tabular-nums">{r.share_pct}%</span>
            </div>
            <div className="mt-1.5 pl-[26px] pr-[58px]">
              <GrowMeter aria-label={`${r[nameKey]} spend`} value={r.spend} maxValue={max} size="sm" showValueLabel={false} />
            </div>
          </li>
        ))}
        {rows && top.length === 0 && (
          <li className="flex h-32 items-center justify-center text-sm text-slate-400">No spend in this period.</li>
        )}
      </ol>
      )}
    </section>
  )
}
