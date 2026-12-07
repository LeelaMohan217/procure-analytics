import { BookOpen, Building2, LayoutDashboard, Tags } from 'lucide-react'

// Shared by the Spend project's pages.

export const sidebarItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/spend' },
  { label: 'Suppliers', icon: Building2, to: '/spend/suppliers' },
  { label: 'Categories', icon: Tags, to: '/spend/categories' },
  { label: 'Data dictionary', icon: BookOpen, to: '/spend/data-dictionary' },
]

// FY2025 runs Oct 2024 – Sep 2025.
export const fyQuarters = [
  { label: 'Full year', start: '2024-10-01', end: '2025-09-30' },
  { label: 'Q1', start: '2024-10-01', end: '2024-12-31' },
  { label: 'Q2', start: '2025-01-01', end: '2025-03-31' },
  { label: 'Q3', start: '2025-04-01', end: '2025-06-30' },
  { label: 'Q4', start: '2025-07-01', end: '2025-09-30' },
]

/** Date range filter field for FY2025, used by every page's FilterBar. */
export const dateRangeField = {
  type: 'daterange',
  label: 'Date range',
  startKey: 'start',
  endKey: 'end',
  // Whole fiscal year, so Oct 1 isn't greyed out (first transaction is Oct 2).
  min: '2024-10-01',
  max: '2025-09-30',
  presets: fyQuarters,
}

/** GET `path`, or POST `body` (the filters) as JSON when given. */
export async function getJson(path, body) {
  const res = await fetch(path, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // '' dates mean "no limit"
    body: JSON.stringify({ ...body, start: body.start || null, end: body.end || null }),
  })
  if (!res.ok) throw new Error(`${path} returned ${res.status}`)
  return res.json()
}
