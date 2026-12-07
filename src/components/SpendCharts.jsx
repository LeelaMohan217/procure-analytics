import { useState } from 'react'
import { Area, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Chip } from '@/components/base/badges/chip'
import { useCountUp } from '@/hooks/use-count-up'

// Chart card helpers: a count-up headline that swaps to the hovered point,
// no floating tooltip, BoardUI chart tokens.

const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const TICK = { fontSize: 11, fill: 'var(--color-text-tertiary)' }

function Headline({ label, value, chip, detail }) {
  const display = useCountUp(Math.round(value))
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <p className="truncate text-xs text-slate-500">{label}</p>
      <div className="flex items-center gap-2">
        <p key={label} className="animate-number-fade text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {compact.format(display)}
        </p>
        {chip}
      </div>
      <p className="truncate text-xs text-slate-400 tabular-nums">{detail}</p>
    </div>
  )
}

function useHover() {
  const [active, setActive] = useState(null)
  const handlers = {
    onMouseMove: (state) => {
      const i = Number(state?.activeTooltipIndex)
      if (state?.isTooltipActive && Number.isFinite(i)) setActive(i)
    },
    onMouseLeave: () => setActive(null),
  }
  return [active, handlers]
}

const card = 'flex min-w-0 flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5'

const monthName = (ym, style) =>
  new Date(`${ym}-01T00:00:00`).toLocaleDateString('en-US', { month: style, year: style === 'long' ? 'numeric' : undefined })

function changeChip(current, previous) {
  if (!previous) return null
  const pct = Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10
  return (
    <Chip variant="caption" color={pct > 0 ? 'lime' : pct < 0 ? 'rose' : 'neutral'}>
      {pct > 0 ? '+' : ''}
      {pct}% vs prev. month
    </Chip>
  )
}

// Hovered month's marker on the line (from BoardUI's Revenue Chart Card).
function ActiveDot({ cx: x, cy: y }) {
  if (x === undefined || y === undefined) return null
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill="var(--color-chart-2-active)" opacity={0.25} />
      <circle cx={x} cy={y} r={4} fill="var(--color-chart-2-active)" stroke="#fff" strokeWidth={2} />
    </g>
  )
}

/**
 * Spend per month as a line over a filled area, modelled on BoardUI's Revenue
 * Chart Card. Solid fill instead of its gradient, and no last-year line: we
 * only have FY2025. `data` is [{ month: 'YYYY-MM', spend }].
 */
export function MonthlySpendCard({ data, className = '' }) {
  const [active, handlers] = useHover()
  const point = active !== null ? data[active] : null
  const total = data.reduce((sum, d) => sum + d.spend, 0)
  const value = point ? point.spend : total

  return (
    <section className={`${card} h-80 ${className}`}>
      <Headline
        label={point ? monthName(point.month, 'long') : 'Spend by month'}
        value={value}
        detail={point ? exact.format(value) : `${exact.format(total)} across ${data.length} months`}
        chip={point ? changeChip(point.spend, data[active - 1]?.spend) : null}
      />
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} {...handlers}>
            <YAxis width={56} tickCount={4} tickFormatter={(v) => compact.format(v)} tickLine={false} axisLine={false} tick={TICK} />
            <XAxis
              dataKey="month"
              tickFormatter={(m) => monthName(m, 'short')}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tick={TICK}
            />
            <Tooltip
              content={() => null}
              cursor={{ stroke: 'var(--color-chart-cursor)', strokeWidth: 1, strokeDasharray: '4 4' }}
            />
            <Area
              type="monotone"
              dataKey="spend"
              stroke="none"
              fill="var(--color-chart-2)"
              fillOpacity={0.15}
              animationDuration={450}
            />
            <Line
              type="monotone"
              dataKey="spend"
              stroke="var(--color-chart-2-active)"
              strokeWidth={2.5}
              dot={false}
              activeDot={<ActiveDot />}
              animationDuration={450}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
