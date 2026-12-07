import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BellOff, Files, ListChecks, Target } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Meter } from '@/components/base/meter/meter'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@/components/base/table/table'
import LoadingOverlay from '../components/LoadingOverlay.jsx'
import ProjectLayout from '../components/ProjectLayout.jsx'
import { getJson, mono, problemTypes, scoreTone, sidebarItems } from '../data/dq.js'

const count = new Intl.NumberFormat('en-US')

const tones = {
  indigo: 'bg-indigo-50 text-indigo-600',
  sky: 'bg-sky-50 text-sky-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
}

function Stat({ icon: Icon, tone, label, value, detail }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2.5">
        <span className={`flex size-8 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
      <p className="mt-3 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-slate-400">{detail}</p>
    </div>
  )
}

function Card({ title, subtitle, className = '', children }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
      <p className="text-sm font-medium text-slate-800">{title}</p>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      {children}
    </section>
  )
}

// Dark hover card for the stacked bars, matching the app's tooltips.
function TypeTip({ active, payload, label, labels }) {
  if (!active || !payload?.length) return null
  const rows = payload.filter((p) => p.value > 0)
  const total = rows.reduce((s, p) => s + p.value, 0)
  return (
    <div className="rounded-md bg-slate-900 px-2.5 py-2 text-xs text-white shadow-md">
      <p className="font-medium">{label}</p>
      {rows.length === 0 && <p className="mt-1 text-slate-300">No problems</p>}
      {rows.map((p) => (
        <p key={p.dataKey} className="mt-1 flex items-center gap-2">
          <span className="size-2 rounded-sm" style={{ background: p.fill }} />
          <span className="text-slate-300">{labels[p.dataKey]}</span>
          <span className="ml-auto pl-3 tabular-nums">{p.value}</span>
        </p>
      ))}
      {rows.length > 0 && (
        <p className="mt-1.5 flex border-t border-slate-700 pt-1.5">
          Total<span className="ml-auto tabular-nums">{total}</span>
        </p>
      )}
    </div>
  )
}

export default function DataQualityOverview() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getJson('/api/dq/overview')
      .then(setData)
      .catch((e) => setError(`${e.message}. Is the API running on port 8000?`))
  }, [])

  const files = data?.files ?? []
  const dirty = files.filter((f) => f.expected > 0)
  const planted = files.reduce((s, f) => s + f.expected, 0)
  const found = files.reduce((s, f) => s + f.found, 0)
  const falseAlarms = files.reduce((s, f) => s + f.false_alarms, 0)
  const rows = files.reduce((s, f) => s + f.rows, 0)
  const clean = files.find((f) => f.expected === 0)

  const chart = files.map((f) => ({ name: f.name.replace('.csv', ''), ...f.counts }))
  const types = Object.keys(problemTypes)
  const byColumn = data ? Object.entries(data.by_column).sort((a, b) => b[1] - a[1]) : []
  const maxColumn = Math.max(1, ...byColumn.map(([, n]) => n))
  const totalByType = types.map((t) => [t, files.reduce((s, f) => s + f.counts[t], 0)])

  return (
    <ProjectLayout title="Data Quality" items={sidebarItems}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-base font-medium">Overview</h1>
          <p className="mt-1 text-xs text-slate-500">
            How the checker does on the 6 test files: mistakes were planted on purpose, so every result can be checked
            against an answer key.
          </p>
        </div>
        <Link
          to="/data-quality/check"
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
        >
          Check a file <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {error && (
        <p className="animate-fade-up mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {!data && !error && <LoadingOverlay />}

      <div className="mt-6">
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={Files} tone="indigo" label="Files checked" value={files.length || '—'} detail={`${count.format(rows)} rows in all`} />
          <Stat
            icon={ListChecks}
            tone="sky"
            label="Planted mistakes"
            value={data ? count.format(planted) : '—'}
            detail={`across ${dirty.length} dirty files`}
          />
          <Stat
            icon={Target}
            tone="emerald"
            label="Detection rate"
            value={data ? `${planted ? Math.round((1000 * found) / planted) / 10 : 100}%` : '—'}
            detail={`${count.format(found)} of ${count.format(planted)} found`}
          />
          <Stat
            icon={BellOff}
            tone="amber"
            label="False alarms"
            value={data ? count.format(falseAlarms) : '—'}
            detail={clean ? `clean.csv scores ${clean.score}` : ' '}
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card title="Problems by type" subtitle="What was found in each file" className="lg:col-span-2">
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 4, right: 4, bottom: 0, left: -20 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke="var(--color-slate-100)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-slate-500)' }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-slate-400)' }} />
                  <Tooltip
                    cursor={{ fill: 'var(--color-slate-50)' }}
                    content={<TypeTip labels={data?.labels ?? {}} />}
                    isAnimationActive={false}
                  />
                  {types.map((t, i) => (
                    <Bar
                      key={t}
                      dataKey={t}
                      stackId="a"
                      fill={problemTypes[t].fill}
                      radius={i === types.length - 1 ? [3, 3, 0, 0] : 0}
                      animationDuration={600}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Legend with totals across all files */}
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {totalByType.map(([t, n]) => (
                <li key={t} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="size-2 rounded-sm" style={{ background: problemTypes[t].fill }} />
                  {data?.labels[t]}
                  <span className="text-slate-400 tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Where problems are" subtitle="Problems per column, all files">
            <ul className="mt-4 flex flex-col gap-3">
              {byColumn.map(([col, n]) => (
                <li key={col}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className={`${mono} text-slate-700`}>{col}</span>
                    <span className="text-slate-500 tabular-nums">{n}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-[width] duration-500"
                      style={{ width: `${(100 * n) / maxColumn}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <section className="mt-4 rounded-xl border border-slate-200 bg-white pt-3">
          <div className="px-4 pb-3">
            <p className="text-sm font-medium text-slate-800">Results against the answer key</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Done when every planted mistake is found and the clean file has none.
            </p>
          </div>
          <Table aria-label="Results by file" size="sm" selectionMode="none">
            <TableHeader>
              <TableColumn id="file" isRowHeader>
                File
              </TableColumn>
              <TableColumn id="score">Score</TableColumn>
              <TableColumn id="planted">Planted</TableColumn>
              <TableColumn id="found">Found</TableColumn>
              <TableColumn id="missed">Missed</TableColumn>
              <TableColumn id="false">False alarms</TableColumn>
              <TableColumn id="names">Name warnings</TableColumn>
              <TableColumn id="open"> </TableColumn>
            </TableHeader>
            <TableBody>
              {files.map((f) => (
                <TableRow key={f.name} id={f.name}>
                  <TableCell>
                    <span className={`${mono} text-slate-800`}>{f.name}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex w-36 items-center gap-2">
                      <Meter
                        aria-label={`${f.name} score`}
                        value={f.score}
                        size="sm"
                        showValueLabel={false}
                        tone={scoreTone(f.score)}
                        className="flex-1"
                      />
                      <span className="w-9 text-right text-xs font-medium text-slate-900 tabular-nums">{f.score}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums">{f.expected}</span>
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums">{f.found}</span>
                  </TableCell>
                  <TableCell>
                    <span className={`tabular-nums ${f.missed ? 'font-medium text-rose-600' : 'text-slate-400'}`}>{f.missed}</span>
                  </TableCell>
                  <TableCell>
                    <span className={`tabular-nums ${f.false_alarms ? 'font-medium text-rose-600' : 'text-slate-400'}`}>
                      {f.false_alarms}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums text-slate-600">
                      {f.warnings_expected ? `${f.warnings_found} / ${f.warnings_expected}` : '—'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Link
                      to={`/data-quality/check?sample=${encodeURIComponent(f.name)}`}
                      className="flex items-center justify-end gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                    >
                      Report <ArrowRight className="size-3" />
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </div>
    </ProjectLayout>
  )
}
