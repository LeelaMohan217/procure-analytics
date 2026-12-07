import Tooltip from './Tooltip.jsx'

// Funnel-style ranking: one column per row, sized to its share of the largest,
// joined to the next by a soft taper. A share pill sits on each column and the
// value and name below it. Hovering a column dims the rest.
// Our own drawing (SVG + BoardUI chart tokens), not BoardUI's Pro funnel.

const W = 1000 // viewBox units; the SVG stretches to the card's width
const H = 160
const BAR = 0.6 // share of each column's width taken by the bar; the rest is the taper

const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

/**
 * rows: [{ name, value, share }] largest first. share is a percentage.
 * active / onActiveChange: hovered index (or null), owned by the parent so its
 * headline can follow.
 */
export default function FunnelChart({ rows, active, onActiveChange }) {
  const n = rows.length
  if (!n) return null
  const max = Math.max(...rows.map((r) => r.value), 1)
  const col = W / n
  const barW = col * BAR

  // Each column's bar, centred on the middle line. Tiny values keep a sliver.
  const bars = rows.map((r, i) => {
    const h = Math.max(0.04, r.value / max) * H
    const x = i * col + (col - barW) / 2
    return { x, right: x + barW, top: (H - h) / 2, bottom: (H + h) / 2 }
  })

  // Taper from bar i's right edge into bar i+1's left edge.
  const neck = (a, b) => {
    const mid = (a.right + b.x) / 2
    return `M${a.right},${a.top} C${mid},${a.top} ${mid},${b.top} ${b.x},${b.top} L${b.x},${b.bottom} C${mid},${b.bottom} ${mid},${a.bottom} ${a.right},${a.bottom} Z`
  }

  const dim = (i) => active !== null && active !== i

  return (
    <div className="relative" onMouseLeave={() => onActiveChange(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-40 w-full" aria-hidden>
        {bars.map((b, i) => (
          <g
            key={rows[i].name}
            className="animate-grow-y transition-opacity duration-200"
            style={{ animationDelay: `${i * 35}ms`, opacity: dim(i) ? 0.3 : 1 }}
          >
            {i < n - 1 && <path d={neck(b, bars[i + 1])} fill="var(--color-chart-9)" opacity={0.35} />}
            <rect
              x={b.x}
              y={b.top}
              width={barW}
              height={b.bottom - b.top}
              fill={active === i ? 'var(--color-chart-9-active)' : 'var(--color-chart-9)'}
              className="transition-[fill] duration-200"
            />
          </g>
        ))}
      </svg>

      {/* Share pills, centred on each bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 grid h-40" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {rows.map((r, i) => (
          <div key={r.name} className="flex items-center justify-center">
            <span
              className={`rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 tabular-nums shadow-sm transition-opacity duration-200 ${
                dim(i) ? 'opacity-40' : ''
              }`}
            >
              {r.share}%
            </span>
          </div>
        ))}
      </div>

      {/* Value and name under each column; the whole column is the hover target */}
      <ol className="grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {rows.map((r, i) => (
          <li
            key={r.name}
            onMouseEnter={() => onActiveChange(i)}
            className={`-mt-40 flex min-w-0 cursor-default flex-col px-1 pt-42 transition-opacity duration-200 ${
              dim(i) ? 'opacity-40' : ''
            }`}
          >
            <span className="text-xs font-medium text-slate-900 tabular-nums">{compact.format(r.value)}</span>
            <Tooltip content={r.name} whenTruncated className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
              <span className="text-slate-400">{i + 1}.</span> {r.name}
            </Tooltip>
          </li>
        ))}
      </ol>
    </div>
  )
}
