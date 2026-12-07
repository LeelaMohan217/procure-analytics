import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const GAP = 8 // px between the trigger and the tooltip

/**
 * Dark tooltip shown on hover or keyboard focus. It is drawn in a portal on
 * <body>, so no card, table or sidebar can clip or cover it.
 *
 *   <Tooltip content="Admin">…</Tooltip>
 *   <Tooltip content={name} whenTruncated className="block truncate">{name}</Tooltip>
 *
 * side: 'top' (default) or 'right'.
 * whenTruncated: only show when the wrapper's own text is cut off.
 * className / other props go on the wrapper <span>, so it can stand in for
 * the element it wraps (e.g. a truncated name).
 */
export default function Tooltip({ content, side = 'top', whenTruncated = false, className = '', children, ...props }) {
  const ref = useRef(null)
  const [pos, setPos] = useState(null)

  const show = () => {
    const el = ref.current
    if (!el || content == null || content === '') return
    // 1px slack: line-clamped text can overflow by a rounding pixel without being cut off.
    if (whenTruncated && el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) return
    const r = el.getBoundingClientRect()
    setPos(
      side === 'right'
        ? { left: r.right + GAP, top: r.top + r.height / 2 }
        : { left: r.left + r.width / 2, top: r.top - GAP },
    )
  }
  const hide = () => setPos(null)

  // A fixed-position tooltip would drift if the page scrolled under it.
  useEffect(() => {
    if (!pos) return
    window.addEventListener('scroll', hide, true)
    return () => window.removeEventListener('scroll', hide, true)
  }, [pos])

  return (
    <span ref={ref} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} className={className} {...props}>
      {children}
      {pos &&
        createPortal(
          <span
            role="tooltip"
            style={{
              left: pos.left,
              top: pos.top,
              transform: side === 'right' ? 'translateY(-50%)' : 'translate(-50%, -100%)',
            }}
            className="pointer-events-none fixed z-[100] max-w-xs rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-md transition-opacity duration-150 starting:opacity-0"
          >
            {/* small arrow pointing at the trigger */}
            <span
              className={`absolute border-4 border-transparent ${
                side === 'right'
                  ? 'right-full top-1/2 -translate-y-1/2 border-r-slate-900'
                  : 'left-1/2 top-full -translate-x-1/2 border-t-slate-900'
              }`}
            />
            {content}
          </span>,
          document.body,
        )}
    </span>
  )
}
