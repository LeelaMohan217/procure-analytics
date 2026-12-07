import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import Tooltip from './Tooltip.jsx'

const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

// Solid BoardUI chart colours, ordered so neighbouring slices differ.
const COLORS = [
  'var(--color-chart-9-active)',
  'var(--color-chart-1)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-8)',
  'var(--color-chart-5)',
  'var(--color-chart-7)',
  'var(--color-chart-6)',
  'var(--color-chart-2)',
  'var(--color-chart-3-active)',
]
const OTHER = 'var(--color-chart-neutral)'

/**
 * Donut of shares with a legend beside it.
 * rows: [{ name, value, share, other? }]; `other: true` draws in grey.
 * total: shown in the centre when nothing is hovered.
 * active / onActiveChange: hovered index (or null), owned by the parent so its
 * headline can follow. Slices and legend rows both set it.
 */
export default function DonutChart({ rows, total, active, onActiveChange }) {
  const color = (r, i) => (r.other ? OTHER : COLORS[i % COLORS.length])
  const dim = (i) => active !== null && active !== i
  const point = active !== null ? rows[active] : null

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start" onMouseLeave={() => onActiveChange(null)}>
      <div className="relative size-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="100%"
              paddingAngle={1}
              cornerRadius={3}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              animationDuration={600}
              onMouseEnter={(_, i) => onActiveChange(i)}
            >
              {rows.map((r, i) => (
                <Cell
                  key={r.name}
                  fill={color(r, i)}
                  opacity={dim(i) ? 0.3 : 1}
                  className="cursor-default outline-none transition-opacity duration-200"
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* Centre figure: the hovered slice's share, or the period total */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span key={point?.name ?? 'total'} className="animate-number-fade text-lg font-semibold text-slate-900 tabular-nums">
            {point ? `${point.share}%` : compact.format(total)}
          </span>
          <span className="text-[11px] text-slate-400">{point ? 'of spend' : 'total spend'}</span>
        </div>
      </div>

      <ol className="stagger flex w-full min-w-0 flex-col">
        {rows.map((r, i) => (
          <li
            key={r.name}
            onMouseEnter={() => onActiveChange(i)}
            className={`-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1 text-xs transition-[opacity,background-color] duration-200 hover:bg-slate-50 ${
              dim(i) ? 'opacity-40' : ''
            }`}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: color(r, i) }} />
            <Tooltip
              content={r.name}
              whenTruncated
              className={`min-w-0 flex-1 truncate ${r.other ? 'text-slate-500' : 'font-medium text-slate-700'}`}
            >
              {r.name}
            </Tooltip>
            <span className="shrink-0 text-slate-900 tabular-nums">{compact.format(r.value)}</span>
            <span className="w-12 shrink-0 text-right text-slate-400 tabular-nums">{r.share}%</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
