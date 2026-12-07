import { useEffect, useRef, useState } from 'react'
import { Home, Settings, User } from 'lucide-react'
import { Link } from 'react-router'
import { user } from '../data/user.js'
import Tooltip from './Tooltip.jsx'

const items = [
  { label: 'Home', icon: Home, to: '/' },
  { label: 'Profile', icon: User },
  { label: 'Settings', icon: Settings },
]

const initials = user.name
  .split(' ')
  .map((part) => part[0])
  .join('')
  .slice(0, 2)
  .toUpperCase()

export default function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={user.isAdmin ? 'Profile (admin)' : 'Profile'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-9 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white transition-[background-color,box-shadow] duration-200 hover:bg-slate-800 hover:ring-4 hover:ring-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        {initials}
        {user.isAdmin && (
          <Tooltip
            content="Admin"
            className="absolute bottom-0 right-0 size-2.5 rounded-full bg-purple-600 ring-2 ring-white"
          />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 transition-[opacity,translate,scale] duration-200 ease-out starting:-translate-y-1.5 starting:scale-95 starting:opacity-0"
        >
          <div className="relative flex items-center gap-3 rounded-lg bg-slate-900 px-3.5 py-3.5">
            <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-white ring-2 ring-slate-800">
              {initials}
              {user.isAdmin && (
                <span className="absolute bottom-0 right-0 size-3 rounded-full bg-purple-500 ring-2 ring-slate-900" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-slate-400">{user.email}</p>
              {user.role && (
                <span className="mt-1.5 inline-block rounded-full bg-purple-500/20 px-2 py-0.5 text-[11px] font-medium text-purple-300">
                  {user.role}
                </span>
              )}
            </div>
          </div>

          <div className="mt-1.5 flex flex-col gap-0.5">
            {items.map(({ label, icon: Icon, to }) => {
              const className =
                'group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:bg-slate-100'
              const inner = (
                <>
                  <Icon className="size-4 text-slate-400 transition-colors duration-200 group-hover:text-indigo-600" />
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5">{label}</span>
                </>
              )
              return to ? (
                <Link key={label} to={to} role="menuitem" onClick={() => setOpen(false)} className={className}>
                  {inner}
                </Link>
              ) : (
                <button key={label} type="button" role="menuitem" onClick={() => setOpen(false)} className={className}>
                  {inner}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
