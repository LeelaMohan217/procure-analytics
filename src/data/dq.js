import { BookOpen, LayoutDashboard, ShieldCheck } from 'lucide-react'

// Shared by the Data Quality project's pages.

export const sidebarItems = [
  { label: 'Overview', icon: LayoutDashboard, to: '/data-quality' },
  { label: 'Check a file', icon: ShieldCheck, to: '/data-quality/check' },
  { label: 'Rules & score', icon: BookOpen, to: '/data-quality/rules' },
]

export const COLUMNS = ['date', 'supplier', 'item', 'quantity', 'unit_price', 'total']

// One solid colour per problem type: a tint for chips, a fill for charts.
export const problemTypes = {
  blank: { chip: 'bg-slate-100 text-slate-700', fill: 'var(--color-slate-400)' },
  text_in_number: { chip: 'bg-amber-50 text-amber-700', fill: 'var(--color-amber-400)' },
  bad_price: { chip: 'bg-rose-50 text-rose-700', fill: 'var(--color-rose-400)' },
  total_mismatch: { chip: 'bg-orange-50 text-orange-700', fill: 'var(--color-orange-300)' },
  duplicate: { chip: 'bg-sky-50 text-sky-700', fill: 'var(--color-sky-400)' },
  bad_date: { chip: 'bg-violet-50 text-violet-700', fill: 'var(--color-violet-400)' },
  future_date: { chip: 'bg-indigo-50 text-indigo-700', fill: 'var(--color-indigo-600)' },
}

export const mono = '[font-family:ui-monospace,SFMono-Regular,Consolas,monospace] text-[12px]'

export const scoreTone = (score) => (score >= 95 ? 'success' : score >= 80 ? 'warning' : 'error')

export async function getJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json()
}
