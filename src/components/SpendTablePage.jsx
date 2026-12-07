import { useEffect, useMemo, useState } from 'react'
import { RiSearchLine } from '@remixicon/react'
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table'
import { InputBase } from '@/components/base/input/input'
import { Pagination } from '@/components/base/pagination/pagination'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@/components/base/table/table'
import { ChevronSortDown } from '@/components/foundations/icons/chevrons'
import FilterBar from './FilterBar.jsx'
import LoadingOverlay from './LoadingOverlay.jsx'
import ProjectLayout from './ProjectLayout.jsx'
import { dateRangeField, getJson, sidebarItems } from '../data/spend.js'
import Tooltip from './Tooltip.jsx'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const count = new Intl.NumberFormat('en-US')
const day = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const PAGE_SIZE = 20
const num = 'block text-right tabular-nums'
const right = { align: 'right' }

/** Right-aligned whole-number column, e.g. countColumn('orders', 'Orders'). */
export const countColumn = (key, header) => ({
  accessorKey: key,
  header,
  meta: right,
  cell: ({ getValue }) => <span className={num}>{count.format(getValue())}</span>,
})

function SortChevron({ dir }) {
  return (
    <ChevronSortDown
      className={`size-5 shrink-0 transition-[transform,color] duration-150 ${dir === 'asc' ? 'rotate-180' : ''} ${
        dir ? 'text-slate-600' : 'text-slate-300'
      }`}
    />
  )
}

/**
 * A Spend page listing one row per supplier or category: search, sortable
 * columns, 20 rows a page, and a Filters panel for the *other* dimension.
 *
 * nameKey / nameLabel: the row's name column ('supplier', 'Supplier').
 * noun: ['supplier', 'suppliers'] for the count and search text.
 * endpoint: POST URL returning the rows for the current filters.
 * middleColumns: extra columns placed after Share (e.g. a Suppliers count).
 * filter: { key, label, optionsKey } for the second filter field.
 */
export default function SpendTablePage({ title, description, endpoint, nameKey, nameLabel, noun, middleColumns = [], filter }) {
  const emptyFilters = { start: '', end: '', [filter.key]: [] }
  const [options, setOptions] = useState(null)
  const [filters, setFilters] = useState(emptyFilters)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState([{ id: 'spend', desc: true }])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: PAGE_SIZE })

  const columns = useMemo(
    () => [
      {
        accessorKey: nameKey,
        header: nameLabel,
        cell: ({ getValue }) => (
          <Tooltip content={getValue()} whenTruncated className="block max-w-[360px] truncate font-medium text-slate-800">
            {getValue()}
          </Tooltip>
        ),
      },
      { accessorKey: 'spend', header: 'Spend', meta: right, cell: ({ getValue }) => <span className={num}>{money.format(getValue())}</span> },
      { accessorKey: 'share_pct', header: 'Share', meta: right, cell: ({ getValue }) => <span className={num}>{getValue()}%</span> },
      ...middleColumns,
      countColumn('orders', 'Orders'),
      countColumn('transactions', 'Transactions'),
      { accessorKey: 'last_order', header: 'Last order', cell: ({ getValue }) => <span className="whitespace-nowrap">{day(getValue())}</span> },
    ],
    [nameKey, nameLabel, middleColumns],
  )

  useEffect(() => {
    getJson('/api/options').then(setOptions).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    let stale = false
    getJson(endpoint, filters)
      .then((d) => {
        if (stale) return
        setRows(d)
        setError(null)
      })
      .catch((e) => !stale && setError(e.message))
      .finally(() => !stale && setLoading(false))
    return () => {
      stale = true
    }
  }, [endpoint, filters])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? rows.filter((r) => r[nameKey].toLowerCase().includes(q)) : rows
  }, [rows, search, nameKey])

  const table = useReactTable({
    data: shown,
    columns,
    getRowId: (r) => r[nameKey],
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    sortDescFirst: true,
  })
  const toFirstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }))
  const totalPages = table.getPageCount()

  return (
    <ProjectLayout title="Spend" items={sidebarItems}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-base font-medium">{title}</h1>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
        <FilterBar
          values={filters}
          onChange={(next) => {
            setLoading(true)
            toFirstPage()
            setFilters(next)
          }}
          fields={[
            dateRangeField,
            {
              type: 'search',
              key: filter.key,
              label: filter.label,
              options: options?.[filter.optionsKey],
              placeholder: `Search ${filter.optionsKey}`,
            },
          ]}
        />
      </div>

      {loading && <LoadingOverlay />}

      {error && (
        <p className="animate-fade-up mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Couldn't load the data: {error}. Is the API running on port 8000?
        </p>
      )}

      <section className="mt-6 flex flex-col rounded-xl border border-slate-200 bg-white pt-3">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 px-4 pb-3">
          <InputBase
            aria-label={`Search ${noun[1]}`}
            placeholder={`Search ${noun[1]}`}
            leadingIcon={RiSearchLine}
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              toFirstPage()
            }}
            fieldClassName="w-64 bg-background-secondary-default"
          />
          <p className="text-sm text-slate-500">
            <span className="font-medium text-slate-800">{count.format(shown.length)}</span>{' '}
            {shown.length === 1 ? noun[0] : noun[1]}
            {search && ` matching "${search.trim()}"`}
          </p>
        </div>

        <Table aria-label={title} size="sm" selectionMode="none">
          <TableHeader>
            {table.getHeaderGroups()[0].headers.map((header) => (
              <TableColumn key={header.id} id={header.id} isRowHeader={header.id === nameKey}>
                <button
                  type="button"
                  onClick={header.column.getToggleSortingHandler()}
                  className={`flex w-full cursor-pointer items-center gap-0.5 ${
                    header.column.columnDef.meta?.align === 'right' ? 'justify-end' : ''
                  }`}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  <SortChevron dir={header.column.getIsSorted()} />
                </button>
              </TableColumn>
            ))}
          </TableHeader>
          <TableBody
            renderEmptyState={() => (
              <div className="flex h-32 items-center justify-center text-sm text-slate-400">
                {loading ? '' : `No ${noun[1]} match.`}
              </div>
            )}
          >
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} id={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-4 py-3">
            <Pagination page={pagination.pageIndex + 1} totalPages={totalPages} onChange={(p) => table.setPageIndex(p - 1)} />
          </div>
        )}
      </section>
    </ProjectLayout>
  )
}
