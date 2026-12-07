import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CircleCheck, CircleX, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { Meter } from '@/components/base/meter/meter'
import { Pagination } from '@/components/base/pagination/pagination'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@/components/base/table/table'
import ProjectLayout from '../components/ProjectLayout.jsx'
import { COLUMNS, mono, problemTypes, scoreTone, sidebarItems } from '../data/dq.js'

const PAGE_SIZE = 20
const count = new Intl.NumberFormat('en-US')

// Sends a sample name or an uploaded file to the checker. `xlsx` asks for the Excel report.
async function runCheck(input, xlsx = false) {
  const form = new FormData()
  if (input.file) form.append('file', input.file)
  else form.append('sample', input.sample)
  const res = await fetch(`/api/dq/check${xlsx ? '?format=xlsx' : ''}`, { method: 'POST', body: form })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail ?? `${res.status} ${res.statusText}`)
  }
  return xlsx ? res.blob() : res.json()
}

function StatCard({ label, children, detail }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-2">{children}</div>
      {detail && <p className="mt-1.5 text-xs text-slate-400">{detail}</p>}
    </div>
  )
}

export default function DataQualityCheck() {
  const [params, setParams] = useSearchParams()
  const [samples, setSamples] = useState([])
  const [input, setInput] = useState(null) // { sample } or { file }
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [type, setType] = useState('all') // problem filter
  const [page, setPage] = useState(1)
  const [dragging, setDragging] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const fileRef = useRef(null)
  const latest = useRef(0) // ignore answers to older requests

  useEffect(() => {
    fetch('/api/dq/samples')
      .then((r) => r.json())
      .then(setSamples)
      .catch(() => setError('Is the API running on port 8000?'))
  }, [])

  // ?sample=dirty_1.csv (from the Overview's links) opens that file's report.
  const linked = params.get('sample')
  useEffect(() => {
    if (linked) check({ sample: linked })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked])

  function check(next) {
    const id = ++latest.current
    setInput(next)
    setLoading(true)
    setError(null)
    setType('all')
    setPage(1)
    runCheck(next)
      .then((d) => id === latest.current && setResult(d))
      .catch((e) => {
        if (id !== latest.current) return
        setResult(null)
        setError(e.message)
      })
      .finally(() => id === latest.current && setLoading(false))
  }

  // Keep the address in step with the picked test file, so a report can be linked.
  const pickSample = (name) => {
    if (name === linked) check({ sample: name })
    else setParams({ sample: name })
  }

  const pickFile = (file) => {
    if (!file) return
    if (linked) setParams({})
    check({ file })
  }

  const download = async () => {
    setDownloading(true)
    try {
      const blob = await runCheck(input, true)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${result.file.replace(/\.[^.]+$/, '')}_quality_report.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    } finally {
      setDownloading(false)
    }
  }

  const problems = result ? (type === 'all' ? result.problems : result.problems.filter((p) => p.type === type)) : []
  const totalPages = Math.max(1, Math.ceil(problems.length / PAGE_SIZE))
  const shown = problems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const badRows = result ? result.rows - result.clean_rows : 0
  const acc = result?.accuracy
  const perfect = acc && acc.missed.length === 0 && acc.false_alarms.length === 0

  return (
    <ProjectLayout title="Data Quality" items={sidebarItems}>
      <h1 className="text-base font-medium">Check a file</h1>
      <p className="mt-1 text-xs text-slate-500">
        Pick a test file or upload your own purchase file. Every problem is listed with its spreadsheet row number
        (the header is row 1).
      </p>

      {/* Input: test files or an upload */}
      <section className="mt-6 grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium text-slate-800">Test files</p>
          <p className="mt-0.5 text-xs text-slate-500">
            1,000 fake purchases each, made with Faker. The dirty copies have mistakes planted on purpose.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {samples.map((s) => {
              const on = input?.sample === s.name
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => pickSample(s.name)}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors duration-150 ${
                    on ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <FileSpreadsheet className={`size-4 shrink-0 ${on ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span className="min-w-0">
                    <span className={`block truncate text-xs font-medium ${on ? 'text-indigo-700' : 'text-slate-800'}`}>
                      {s.name}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {s.planted ? `${s.planted} planted mistakes` : 'No mistakes'}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            pickFile(e.dataTransfer.files?.[0])
          }}
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed p-4 text-center transition-colors duration-150 ${
            dragging ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 bg-white'
          }`}
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Upload className="size-4" />
          </span>
          <p className="mt-2 text-sm font-medium text-slate-800">
            {input?.file ? input.file.name : 'Upload your own file'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Drop a CSV or Excel file here, or</p>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-50"
          >
            Choose file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx"
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0])
              e.target.value = '' // same file can be picked again
            }}
          />
          <p className="mt-3 text-[11px] text-slate-400">
            Columns: <span className={mono}>{COLUMNS.join(', ')}</span>
          </p>
        </div>
      </section>

      {error && (
        <p className="animate-fade-up mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && (
        <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="size-4 animate-spin text-indigo-600" />
          Checking {input?.file?.name ?? input?.sample}…
        </p>
      )}

      {!input && !loading && (
        <p className="mt-10 text-center text-sm text-slate-400">Pick a test file or upload one to see its report.</p>
      )}

      {result && !loading && (
        <>
          {/* Summary */}
          <div className="stagger mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Quality score" detail="100 × rows with no problems ÷ all rows">
              <p className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {result.score}
                <span className="text-sm font-normal text-slate-400"> / 100</span>
              </p>
              <Meter
                aria-label="Quality score"
                value={result.score}
                size="sm"
                showValueLabel={false}
                tone={scoreTone(result.score)}
                className="mt-2"
              />
            </StatCard>
            <StatCard label="Rows checked" detail={`${count.format(result.clean_rows)} with no problems`}>
              <p className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">{count.format(result.rows)}</p>
            </StatCard>
            <StatCard label="Problems found" detail={`on ${count.format(badRows)} ${badRows === 1 ? 'row' : 'rows'}`}>
              <p className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {count.format(result.problems.length)}
              </p>
            </StatCard>
            <StatCard
              label="Against the answer key"
              detail={
                acc
                  ? `${acc.missed.length} missed · ${acc.false_alarms.length} false alarms`
                  : 'Only for the test files, which have a key'
              }
            >
              {acc ? (
                <p className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
                  {perfect ? (
                    <CircleCheck className="size-5 text-emerald-600" />
                  ) : (
                    <CircleX className="size-5 text-rose-600" />
                  )}
                  {acc.found} / {acc.expected}
                  <span className="text-sm font-normal text-slate-400">found</span>
                </p>
              ) : (
                <p className="text-xl font-semibold tracking-tight text-slate-300">—</p>
              )}
            </StatCard>
          </div>

          {/* Anything the checker missed or flagged wrongly (test files only) */}
          {acc && !perfect && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              {acc.missed.length > 0 && (
                <p>Missed: {acc.missed.map((m) => `row ${m.row} (${m.label})`).join(', ')}</p>
              )}
              {acc.false_alarms.length > 0 && (
                <p className="mt-1">False alarms: {acc.false_alarms.map((m) => `row ${m.row} (${m.label})`).join(', ')}</p>
              )}
            </div>
          )}

          {/* Problems */}
          <section className="mt-4 rounded-xl border border-slate-200 bg-white pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[['all', 'All', result.problems.length], ...Object.entries(result.counts).filter(([, n]) => n > 0).map(([k, n]) => [k, result.labels[k], n])].map(
                  ([k, label, n]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setType(k)
                        setPage(1)
                      }}
                      className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors duration-150 ${
                        type === k
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {label} <span className="tabular-nums text-slate-400">{n}</span>
                    </button>
                  ),
                )}
              </div>
              <button
                type="button"
                onClick={download}
                disabled={downloading}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                {downloading ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                Download Excel report
              </button>
            </div>

            {result.problems.length === 0 ? (
              <div className="flex flex-col items-center gap-2 border-t border-slate-100 px-4 py-12 text-center">
                <CircleCheck className="size-6 text-emerald-600" />
                <p className="text-sm font-medium text-slate-800">No problems found</p>
                <p className="text-xs text-slate-500">Every row passed every check.</p>
              </div>
            ) : (
              <>
                <Table aria-label="Problems" size="sm" selectionMode="none">
                  <TableHeader>
                    <TableColumn id="row" isRowHeader>
                      Row
                    </TableColumn>
                    <TableColumn id="column">Column</TableColumn>
                    <TableColumn id="problem">Problem</TableColumn>
                    <TableColumn id="value">Value</TableColumn>
                    <TableColumn id="detail">Detail</TableColumn>
                  </TableHeader>
                  <TableBody>
                    {shown.map((p) => (
                      <TableRow key={`${p.row}-${p.column}-${p.type}`} id={`${p.row}-${p.column}-${p.type}`}>
                        <TableCell>
                          <span className="tabular-nums font-medium text-slate-900">{p.row}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`${mono} text-slate-600`}>{p.column || 'whole row'}</span>
                        </TableCell>
                        <TableCell>
                          <span className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ${problemTypes[p.type].chip}`}>
                            {p.label}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`${mono} text-slate-700`}>
                            {p.value.trim() === '' ? <span className="text-slate-300">(empty)</span> : p.value}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-slate-500">{p.detail}</span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {totalPages > 1 && (
                  <div className="border-t border-slate-100 px-4 py-3">
                    <Pagination page={page} totalPages={totalPages} onChange={setPage} />
                  </div>
                )}
              </>
            )}
          </section>

          {/* Bonus: supplier names that look like the same company */}
          <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium text-slate-800">Supplier names to review</p>
              <p className="text-xs text-slate-400">Warnings only, not counted in the score</p>
            </div>
            {result.warnings.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No supplier names look like the same company.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {result.warnings.map((w) => (
                  <li key={w.main} className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs">
                    <p className="text-slate-700">
                      {w.spellings.map((s, i) => (
                        <span key={s.name}>
                          {i > 0 && <span className="text-slate-400"> vs </span>}
                          <span className="font-medium text-slate-900">{s.name}</span>
                          <span className="text-slate-400"> ({s.rows} rows)</span>
                        </span>
                      ))}
                    </p>
                    <p className="mt-1 text-slate-500">Rows to review: {w.rows.join(', ')}</p>
                  </li>
                ))}
              </ul>
            )}
            {acc && acc.warnings_expected > 0 && (
              <p className="mt-2 text-[11px] text-slate-400">
                Answer key: {acc.warnings_found} of {acc.warnings_expected} planted name variants flagged.
              </p>
            )}
          </section>
        </>
      )}
    </ProjectLayout>
  )
}
