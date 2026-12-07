import { useEffect, useRef, useState } from 'react'
import { Bell, BellOff, CheckCheck, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { sampleNotifications } from '../data/notifications.js'

const types = {
  success: { icon: CircleCheck, tone: 'bg-emerald-50 text-emerald-600' },
  warning: { icon: TriangleAlert, tone: 'bg-amber-50 text-amber-600' },
  info: { icon: Info, tone: 'bg-indigo-50 text-indigo-600' },
}

// IDs of notifications the user has read, kept across reloads.
const READ_KEY = 'notifications-read'
function loadItems() {
  let read = []
  try {
    read = JSON.parse(localStorage.getItem(READ_KEY)) ?? []
  } catch {
    // bad or missing value: treat as nothing read
  }
  return sampleNotifications.map((n) => (read.includes(n.id) ? { ...n, read: true } : n))
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
function ago(iso) {
  const mins = Math.round((new Date(iso) - Date.now()) / 60000)
  if (Math.abs(mins) < 60) return relative.format(mins, 'minute')
  const hours = Math.round(mins / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  const days = Math.round(hours / 24)
  if (Math.abs(days) < 30) return relative.format(days, 'day')
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** Bell in the navbar. Click opens the list; clicking a notification marks it read. */
export default function NotificationMenu() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(loadItems)
  const ref = useRef(null)
  const panelRef = useRef(null)
  const listRef = useRef(null)
  const unread = items.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    localStorage.setItem(READ_KEY, JSON.stringify(items.filter((n) => n.read).map((n) => n.id)))
  }, [items])

  // Wheel over the dropdown scrolls only its list, never the page behind it
  // (same as the Filters panel). Needs a native listener: React's onWheel can't preventDefault.
  useEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const onWheel = (e) => {
      e.preventDefault()
      if (listRef.current) listRef.current.scrollTop += e.deltaY
    }
    panel.addEventListener('wheel', onWheel, { passive: false })
    return () => panel.removeEventListener('wheel', onWheel)
  }, [open])

  const markRead = (id) => setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)))
  const markAllRead = () => setItems((list) => list.map((n) => ({ ...n, read: true })))

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`relative rounded-full p-2 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          open ? 'bg-slate-100 text-slate-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
        }`}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white ring-2 ring-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 mt-2 w-80 origin-top-right overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 transition-[opacity,translate,scale] duration-200 ease-out starting:-translate-y-1.5 starting:scale-95 starting:opacity-0"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-medium text-slate-900">
              Notifications
              {unread > 0 && (
                <span className="ml-2 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                  {unread} new
                </span>
              )}
            </p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unread === 0}
              className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-indigo-600 transition-colors hover:bg-indigo-50 disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-transparent"
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </button>
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <BellOff className="size-5" />
              </span>
              <p className="text-sm font-medium text-slate-700">No notifications yet</p>
              <p className="text-xs text-slate-400">We'll let you know when something needs your attention.</p>
            </div>
          ) : (
            <ul ref={listRef} className="stagger max-h-96 overflow-y-auto overscroll-contain p-1.5">
              {items.map((n) => {
                const { icon: Icon, tone } = types[n.type] ?? types.info
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="flex w-full gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50"
                    >
                      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start gap-2">
                          <span className={`flex-1 text-xs ${n.read ? 'text-slate-600' : 'font-medium text-slate-900'}`}>
                            {n.title}
                          </span>
                          <span
                            aria-label={n.read ? undefined : 'Unread'}
                            className={`mt-1 size-1.5 shrink-0 rounded-full bg-indigo-500 transition-opacity duration-200 ${
                              n.read ? 'opacity-0' : ''
                            }`}
                          />
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{n.text}</span>
                        <span className="mt-1 block text-[11px] text-slate-400">{ago(n.time)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
