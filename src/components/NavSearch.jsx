import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Clock, Loader2, Search, SearchX, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { projects, statusStyles } from '../data/projects.js'

const DELAY = 500 // ms after the last key stroke before searching
const RECENT_KEY = 'recent-searches'
const MAX_RECENT = 5

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? []
  } catch {
    return []
  }
}

const search = (q) => {
  const s = q.trim().toLowerCase()
  return s ? projects.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(s)) : []
}

// Bold the part of `text` that matches the query.
function Highlight({ text, query }) {
  const i = text.toLowerCase().indexOf(query.trim().toLowerCase())
  if (!query.trim() || i < 0) return text
  const end = i + query.trim().length
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-semibold text-indigo-700">{text.slice(i, end)}</mark>
      {text.slice(end)}
    </>
  )
}

/**
 * Navbar search for projects. Results appear 500ms after you stop typing.
 * With an empty box it lists recent searches (saved in the browser).
 * Arrow keys move through the list, Enter opens, Escape closes.
 */
export default function NavSearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [recent, setRecent] = useState(loadRecent)
  const [cursor, setCursor] = useState(-1) // highlighted row for the keyboard
  const ref = useRef(null)
  const panelRef = useRef(null)
  const inputRef = useRef(null)

  // Wait until typing pauses for DELAY ms.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(query)
      setCursor(-1)
    }, DELAY)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent))
  }, [recent])

  // Click outside closes.
  useEffect(() => {
    if (!open) return
    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  // Wheel over the dropdown never scrolls the page behind it.
  useEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const onWheel = (e) => {
      e.preventDefault()
      panel.scrollTop += e.deltaY
    }
    panel.addEventListener('wheel', onWheel, { passive: false })
    return () => panel.removeEventListener('wheel', onWheel)
  }, [open])

  const typing = query.trim() !== '' && query !== debounced
  const showRecent = query.trim() === ''
  const results = showRecent ? [] : search(debounced)
  const rows = showRecent ? recent : results // what the arrow keys move through

  const remember = (q) => {
    const s = q.trim()
    if (s) setRecent((list) => [s, ...list.filter((r) => r.toLowerCase() !== s.toLowerCase())].slice(0, MAX_RECENT))
  }

  const openProject = (p) => {
    remember(query)
    setOpen(false)
    setQuery('')
    setDebounced('')
    inputRef.current?.blur()
    navigate(p.path)
  }

  // A recent search fills the box and searches right away.
  const pickRecent = (q) => {
    setQuery(q)
    setDebounced(q)
    setCursor(-1)
    inputRef.current?.focus()
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      if (!rows.length) return
      const step = e.key === 'ArrowDown' ? 1 : -1
      setCursor((c) => (c + step + rows.length) % rows.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (showRecent) {
        if (cursor >= 0) pickRecent(recent[cursor])
        return
      }
      // Enter while still typing searches now instead of waiting.
      const list = typing ? search(query) : results
      if (typing) setDebounced(query)
      const pick = list[cursor >= 0 ? cursor : 0]
      remember(query)
      if (pick?.path) openProject(pick)
    }
  }

  return (
    <div ref={ref} className="relative w-full">
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="relative block">
          <span className="sr-only">Search projects</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="search"
            placeholder="Search projects..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={open}
            aria-controls="nav-search-list"
            aria-autocomplete="list"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-9 text-sm transition-colors duration-200 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {typing ? (
            <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-slate-400" />
          ) : (
            query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => pickRecent('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-3.5" />
              </button>
            )
          )}
        </label>
      </form>

      {open && (
        <div
          ref={panelRef}
          id="nav-search-list"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-96 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 transition-[opacity,translate] duration-200 ease-out starting:-translate-y-1 starting:opacity-0"
        >
          {showRecent ? (
            recent.length ? (
              <>
                <div className="flex items-center justify-between px-2.5 pb-1 pt-1.5">
                  <p className="text-[11px] font-medium text-slate-400">Recent searches</p>
                  <button
                    type="button"
                    onClick={() => setRecent([])}
                    className="rounded px-1.5 py-0.5 text-[11px] text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    Clear
                  </button>
                </div>
                <ul role="listbox">
                  {recent.map((r, i) => (
                    <li key={r} role="option" aria-selected={cursor === i} className="group flex items-center">
                      <button
                        type="button"
                        onClick={() => pickRecent(r)}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 transition-colors duration-150 hover:bg-slate-50 ${
                          cursor === i ? 'bg-slate-50' : ''
                        }`}
                      >
                        <Clock className="size-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{r}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${r}`}
                        onClick={() => setRecent((list) => list.filter((x) => x !== r))}
                        className="mr-1 rounded p-1 text-slate-300 opacity-0 transition-[opacity,color] group-hover:opacity-100 hover:text-slate-600"
                      >
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="px-3 py-6 text-center text-xs text-slate-400">Search projects by name or what they do.</p>
            )
          ) : typing ? (
            <p className="flex items-center justify-center gap-2 px-3 py-6 text-xs text-slate-400">
              <Loader2 className="size-3.5 animate-spin" />
              Searching…
            </p>
          ) : results.length ? (
            <>
              <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium text-slate-400">
                {results.length} {results.length === 1 ? 'project' : 'projects'}
              </p>
              <ul role="listbox" className="stagger">
                {results.map((p, i) => {
                  const Icon = p.icon
                  const live = Boolean(p.path)
                  return (
                    <li key={p.name} role="option" aria-selected={cursor === i} aria-disabled={!live}>
                      <button
                        type="button"
                        disabled={!live}
                        onClick={() => openProject(p)}
                        className={`group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-150 ${
                          live ? 'hover:bg-slate-50' : 'cursor-default'
                        } ${cursor === i ? 'bg-slate-50' : ''}`}
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800">
                            <Highlight text={p.name} query={debounced} />
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            <Highlight text={p.description} query={debounced} />
                          </span>
                        </span>
                        {live ? (
                          <ArrowRight className="size-4 shrink-0 text-slate-300 transition-[color,translate] duration-150 group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                        ) : (
                          <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${statusStyles[p.status]}`}>
                            {p.status}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1.5 px-3 py-6 text-center">
              <SearchX className="size-5 text-slate-300" />
              <p className="text-xs text-slate-500">No projects match "{debounced.trim()}"</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
