import { useEffect, useMemo, useRef, useState } from 'react'
import { parseDate } from '@internationalized/date'
import { RiSearchLine } from '@remixicon/react'
import { SlidersHorizontal, X } from 'lucide-react'
import { ComboBox, ComboBoxItem } from '@/components/base/combobox/combobox'
import { DatePicker } from '@/components/base/date-picker/date-picker'

function DateRangeField({ field, values, onChange }) {
  const { startKey, endKey, min, max, presets = [] } = field
  const start = values[startKey]
  const end = values[endKey]
  const set = (patch) => onChange({ ...values, ...patch })
  const date = (iso) => (iso ? parseDate(iso) : undefined)

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-medium text-text-primary">{field.label}</span>

      {/* From / To each open their own calendar, floating over the panel */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: startKey, label: 'From', value: start, lo: min, hi: end || max, focus: start || min },
          { key: endKey, label: 'To', value: end, lo: start || min, hi: max, focus: end || start || min },
        ].map((d) => (
          <div key={d.key} className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-slate-500">{d.label}</span>
            <DatePicker
              aria-label={`${field.label}: ${d.label}`}
              value={d.value ? parseDate(d.value) : null}
              onChange={(v) => set({ [d.key]: v ? v.toString() : '' })}
              minValue={date(d.lo)}
              maxValue={date(d.hi)}
              defaultFocusedValue={date(d.focus)}
              className="h-8 w-full py-1"
            />
          </div>
        ))}
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {presets.map((p) => {
            const on = p.start === start && p.end === end
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => set(on ? { [startKey]: '', [endKey]: '' } : { [startKey]: p.start, [endKey]: p.end })}
                className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                  on
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SearchField({ field, values, onChange }) {
  const items = useMemo(() => (field.options ?? []).map((o) => ({ id: o, name: o })), [field.options])
  return (
    <ComboBox
      label={field.label}
      placeholder={field.placeholder}
      leadingIcon={RiSearchLine}
      size="small"
      selectionMode="multiple"
      hideTags
      showBulkActions
      defaultItems={items}
      value={values[field.key]}
      onChange={(keys) => onChange({ ...values, [field.key]: keys })}
      emptyMessage="No matches"
    >
      {(item) => (
        <ComboBoxItem id={item.id} textValue={item.name}>
          <span className="truncate">{item.name}</span>
        </ComboBoxItem>
      )}
    </ComboBox>
  )
}

/**
 * "Filters" button that opens a panel of filter fields. Picks are a draft until
 * Done is clicked; closing the panel any other way drops the draft.
 * `fields`:
 *   { type: 'daterange', label, startKey, endKey, min?, max?, presets?: [{ label, start, end }] } (From/To pickers)
 *   { type: 'search', key, label, options, placeholder? } (pick several, with checkboxes)
 * `values`: dates are strings ('' = not set), search fields are arrays ([] = not set).
 * `onChange` gets the whole new values object.
 */
export default function FilterBar({ fields, values, onChange }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(values)
  const countActive = (v) =>
    fields.filter((f) => (f.type === 'daterange' ? v[f.startKey] || v[f.endKey] : v[f.key]?.length)).length
  const cleared = (v) => ({
    ...v,
    ...Object.fromEntries(
      fields.flatMap((f) => (f.type === 'daterange' ? [[f.startKey, ''], [f.endKey, '']] : [[f.key, []]])),
    ),
  })
  const active = countActive(values) // applied filters
  const draftActive = countActive(draft) // picks in the open panel

  const openPanel = () => {
    setDraft(values)
    setOpen(true)
  }
  const apply = () => {
    if (JSON.stringify(draft) !== JSON.stringify(values)) onChange(draft) // no refetch if nothing changed
    setOpen(false)
  }

  // Wheel over the panel scrolls only the panel, never the page behind it.
  // (Needs a native listener: React's onWheel can't preventDefault.)
  const panelRef = useRef(null)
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

  // While open, Escape closes.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      // An open search list takes the first Escape for itself.
      if (e.key !== 'Escape' || e.defaultPrevented || e.target.closest?.('[aria-expanded="true"]')) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="relative flex items-center gap-2">
      {/* Invisible layer over the page: a click anywhere outside the panel closes it.
          Calendars and search lists open above this layer, so clicks there don't. */}
      {open && <div aria-hidden className="fixed inset-0 z-30" onMouseDown={() => setOpen(false)} />}

      {active > 0 && (
        <button
          type="button"
          onClick={() => onChange(cleared(values))}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="size-3.5" />
          Clear
        </button>
      )}

      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPanel())}
        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
          active > 0 || open
            ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <SlidersHorizontal className="size-4" />
        Filters
        {active > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-medium text-white">
            {active}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Filters"
          className="absolute right-0 top-full z-40 mt-2 max-h-[calc(100vh-9rem)] w-[22rem] origin-top-right overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10 transition-[opacity,translate,scale] duration-200 ease-out starting:-translate-y-1.5 starting:scale-95 starting:opacity-0"
        >
          <div className="flex flex-col gap-4">
            {fields.map((f) =>
              f.type === 'daterange' ? (
                <DateRangeField key={f.label} field={f} values={draft} onChange={setDraft} />
              ) : (
                <SearchField key={f.key} field={f} values={draft} onChange={setDraft} />
              ),
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setDraft(cleared(draft))}
              disabled={draftActive === 0}
              className={`rounded-md px-2 py-1 text-xs transition-colors ${
                draftActive > 0
                  ? 'bg-indigo-50 font-medium text-indigo-700 hover:bg-indigo-100'
                  : 'cursor-default text-slate-400'
              }`}
            >
              Clear all{draftActive > 0 ? ` (${draftActive})` : ''}
            </button>
            <button
              type="button"
              onClick={apply}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
