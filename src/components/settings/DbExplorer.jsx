// Database Explorer — Settings → Database tab.
//
// Two-column layout:
//   • Left  (1/4): searchable table list, ordered by rowCount desc.
//                  Click a table to load its rows in the right pane.
//   • Right (3/4): paginated row browser for the selected table, plus
//                  a "Query mode" toggle that reveals a split-pane
//                  with either "Ask in English" (Groq → SELECT) or
//                  "Write SQL" (direct SELECT).
//
// Safety contract — every call hits a vault-gated endpoint. The BE rejects
// any non-SELECT SQL with a clear reason; we display the rejection inline
// in red. The "Read-only sandbox" pill at the top makes the contract
// visible to the user.

import { useEffect, useMemo, useState, useRef } from 'react'
import { Tabs, Pagination, Select, Empty, Tag, Tooltip, Input } from 'antd'
import {
  DatabaseOutlined, ReloadOutlined, SearchOutlined, ThunderboltOutlined,
  CodeOutlined, BulbOutlined, SafetyOutlined, RightOutlined,
  BarChartOutlined, TableOutlined,
} from '@ant-design/icons'
import {
  ResponsiveContainer,
  BarChart, Bar,
  LineChart, Line,
  AreaChart, Area,
  ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid,
  Tooltip as RTooltip,
} from 'recharts'
import { Button } from '../ui'
import useQueryState from '../../hooks/useQueryState'
import CategoryRail from '../redesign/ui/CategoryRail'
import '../../styles/picked.css'
import DonutChart from './apis/charts/PieChart'
import ChartLegend from './apis/charts/ChartLegend'
import { fmtAxis } from './apis/charts/LineChart'
import { notice } from '../../lib/notice'
import {
  adminDbTables, adminDbTable, adminDbQuery, adminDbAsk,
} from '../../api/ai'

// Portfolio palette — cycled for multi-series charts. Order chosen so the
// first 3 read as the brand gradient (amber → rose → fuchsia).
const CHART_COLORS = ['#f59e0b', '#f43f5e', '#d946ef', '#10b981', '#06b6d4', '#8b5cf6']
const VALID_CHART_TYPES = new Set(['bar', 'line', 'pie', 'area', 'scatter'])

// Parse a leading "-- chart:<type> xKey=<col> yKeys=<col[,col...]>" directive
// from the Write-SQL textarea so power users can preview charts without going
// through Groq. Anything malformed → null and we fall back to table-only.
function parseChartDirective(rawSql) {
  if (!rawSql) return null
  const first = String(rawSql).split('\n')[0].trim()
  if (!first.startsWith('--')) return null
  const m = first.match(/--\s*chart\s*:\s*(\w+)([^\n]*)/i)
  if (!m) return null
  const type = m[1].toLowerCase()
  if (!VALID_CHART_TYPES.has(type)) return null
  const rest = m[2] || ''
  const xKeyM  = rest.match(/xKey\s*=\s*([\w".`]+)/i)
  const yKeysM = rest.match(/yKeys\s*=\s*([\w",.`]+)/i)
  const titleM = rest.match(/title\s*=\s*"([^"]+)"/i)
  if (!xKeyM || !yKeysM) return null
  const xKey = xKeyM[1].replace(/["`]/g, '')
  const yKeys = yKeysM[1].replace(/["`]/g, '').split(',').map(s => s.trim()).filter(Boolean)
  if (!xKey || yKeys.length === 0) return null
  return { type, xKey, yKeys, title: titleM ? titleM[1] : '' }
}

// Validate that a chart spec's keys exist in the rendered columns and that
// at least the first yKey is numeric across the rows. Returns true/false —
// chart container short-circuits to a friendly "chart not renderable"
// message when this fails.
function chartIsRenderable(spec, rows) {
  if (!spec || !rows || rows.length === 0) return false
  if (!VALID_CHART_TYPES.has(spec.type)) return false
  if (!spec.xKey || !Array.isArray(spec.yKeys) || spec.yKeys.length === 0) return false
  const cols = new Set(Object.keys(rows[0] || {}))
  if (!cols.has(spec.xKey)) return false
  for (const y of spec.yKeys) if (!cols.has(y)) return false
  // First yKey should be numeric somewhere — pie/scatter/bar all need a number.
  const firstY = spec.yKeys[0]
  return rows.some(r => Number.isFinite(Number(r?.[firstY])))
}

const PAGE_SIZES = [25, 50, 100, 200, 500]

function fmtBytes(n) {
  if (!n) return '0 B'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

// Stringify cell values for the table view. JSON-detect objects/arrays
// (sometimes columns hold JSON strings), truncate long blobs.
function renderCell(v) {
  if (v == null) return <span className="text-ink-3 italic">null</span>
  if (typeof v === 'boolean') return v ? '1' : '0'
  if (typeof v === 'number') return <span className="tabular-nums">{v.toLocaleString()}</span>
  if (typeof v === 'object') {
    if (v.kind === 'blob' && typeof v.bytes === 'number') {
      return <Tag color="default" className="!font-mono !text-[10px]">BLOB {fmtBytes(v.bytes)}</Tag>
    }
    const s = JSON.stringify(v)
    return <span className="font-mono text-[11px]">{s.length > 200 ? s.slice(0, 200) + '…' : s}</span>
  }
  const s = String(v)
  if (s.length > 200) {
    return (
      <Tooltip title={s.slice(0, 1000)}>
        <span className="font-mono text-[11px]">{s.slice(0, 200)}…</span>
      </Tooltip>
    )
  }
  return <span className="font-mono text-[11px]">{s}</span>
}

// Cells are one line high; the title holds the rest of a long value. Text over
// 200 characters has its own tooltip in renderCell.
function cellTitle(v) {
  if (v == null || typeof v === 'number' || v.kind === 'blob') return undefined
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v)
  return s.length > 30 && (typeof v === 'object' || s.length <= 200) ? s.slice(0, 1000) : undefined
}

const withIcon = (Icon, label) => <span className="inline-flex items-center gap-2"><Icon aria-hidden />{label}</span>
const QUERY_TABS = [{ key: 'ask', label: withIcon(BulbOutlined, 'Ask in English') }, { key: 'sql', label: withIcon(CodeOutlined, 'Write SQL') }]
const ROW_VIEWS = [{ key: 'chart', label: withIcon(BarChartOutlined, 'Chart') }, { key: 'table', label: withIcon(TableOutlined, 'Table') }]

export default function DbExplorer() {
  // ── Schema (left pane) ──────────────────────────────────────
  const [tables, setTables]   = useState([])
  const [tablesLoading, setTablesLoading] = useState(true)
  const [filter, setFilter]   = useState('')
  const [selected, setSelected] = useState(null)   // table name
  const [wanted, setWanted] = useQueryState('table', '') // ?table=: another tab led here to look into this one

  const loadTables = async ({ refresh = false } = {}) => {
    setTablesLoading(true)
    const { data, error } = await adminDbTables({ refresh })
    setTablesLoading(false)
    if (error) {
      notice.error(`Schema load failed: ${error}`)
      return
    }
    const list = (data?.tables || []).slice().sort((a, b) => (b.rowCount || 0) - (a.rowCount || 0))
    setTables(list)
    // Auto-select the first table on initial load if none is selected.
    if (!selected && list.length) setSelected(list.some((t) => t.name === wanted) ? wanted : list[0].name)
  }
  useEffect(() => { loadTables() }, [])      // eslint-disable-line react-hooks/exhaustive-deps

  const visibleTables = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return tables
    return tables.filter(t => t.name.toLowerCase().includes(q))
  }, [tables, filter])

  // ── Row browser (right pane, default mode) ──────────────────
  const [pageSize, setPageSize] = useState(50)
  const [page, setPage]         = useState(1)
  const [rowsData, setRowsData] = useState(null)
  const [rowsLoading, setRowsLoading] = useState(false)
  const [orderBy, setOrderBy]   = useState('')
  const [order, setOrder]       = useState('desc')

  const rowsReq = useRef(0)
  const loadRows = async () => {
    if (!selected) return
    const req = ++rowsReq.current
    setRowsLoading(true)
    const { data, error } = await adminDbTable(selected, {
      limit:  pageSize,
      offset: (page - 1) * pageSize,
      orderBy,
      order,
    })
    if (req !== rowsReq.current) return   // a newer table / page was picked meanwhile
    setRowsLoading(false)
    if (error) {
      notice.error(`Browse failed: ${error}`)
      setRowsData(null)
      return
    }
    setRowsData(data)
  }
  // Page + sort belong to one table: reset them in the same update as the
  // switch, or the next table is asked to sort by the old one's column.
  const selectTable = (name) => {
    setSelected(name)
    setPage(1)
    setOrderBy('')
  }
  const pickTable = (name) => { if (wanted) setWanted(''); selectTable(name) }
  // Led here while the tables are on show already.
  useEffect(() => { if (wanted && wanted !== selected && tables.some((t) => t.name === wanted)) selectTable(wanted) }, [wanted]) // eslint-disable-line react-hooks/exhaustive-deps
  // Re-load rows whenever the selected table / pagination / order changes.
  useEffect(() => { loadRows() }, [selected, page, pageSize, orderBy, order])  // eslint-disable-line react-hooks/exhaustive-deps

  // ── Query mode (right pane, expandable) ─────────────────────
  const [queryOpen, setQueryOpen] = useState(false)
  const [queryTab,  setQueryTab]  = useState('ask')   // 'ask' | 'sql'
  // The panel opens under the row browser, usually below the fold.
  const queryPanelRef = useRef(null)
  useEffect(() => {
    if (queryOpen) queryPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [queryOpen])

  // Natural-language Q&A state
  const [question, setQuestion] = useState('')
  const [askResult, setAskResult] = useState(null)
  const [askError, setAskError]   = useState(null)
  const [askLoading, setAskLoading] = useState(false)

  // Direct SQL state
  const [sql, setSql] = useState('SELECT name FROM sqlite_master WHERE type=\'table\' LIMIT 50')
  const [sqlResult, setSqlResult] = useState(null)
  const [sqlError, setSqlError]   = useState(null)
  const [sqlLoading, setSqlLoading] = useState(false)

  // Refs to scroll the result panes into view when a query completes.
  const askResultRef = useRef(null)
  const sqlResultRef = useRef(null)

  // ── Auto-populate SQL + clear stale state on table switch ────
  // When the user clicks a table in the sidebar we want the SQL editor
  // to snap to `SELECT * FROM <table> LIMIT 100` (that's what people
  // want 95% of the time). We also flush the previous table's ask/SQL
  // results so the results pane below doesn't lie about which table
  // it belongs to. Skips the first render (initial auto-select) so the
  // opening state of the tab doesn't clobber the default SQL.
  const isFirstTableRef = useRef(true)
  useEffect(() => {
    if (!selected) return
    if (isFirstTableRef.current) { isFirstTableRef.current = false; return }
    setSql(`SELECT * FROM ${selected} LIMIT 100`)
    setSqlResult(null); setSqlError(null)
    setAskResult(null); setAskError(null); setQuestion('')
  }, [selected])

  const runAsk = async () => {
    const q = question.trim()
    if (!q) return
    setAskLoading(true); setAskError(null); setAskResult(null)
    // Pass the currently-selected table so the BE shrinks the prompt
    // to that table's schema + curated context — much cheaper on tokens.
    const r = await adminDbAsk(q, { table: selected || undefined })
    setAskLoading(false)
    if (r.error) {
      // BE returns the generated SQL even on rejection — display both.
      setAskError({ message: r.error, data: r.data, status: r.status })
      // If the rejection includes a generatedSql, surface it.
      return
    }
    setAskResult(r.data)
    setTimeout(() => askResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
  }

  const runSql = async () => {
    const s = sql.trim()
    if (!s) return
    // Strip the optional leading `-- chart:` directive before sending —
    // the BE rejects any SQL containing comments, but we still want to
    // honour the directive client-side to render a chart.
    const cleaned = s
      .split('\n')
      .filter((ln, i) => !(i === 0 && /^\s*--\s*chart\s*:/i.test(ln)))
      .join('\n')
      .trim()
    setSqlLoading(true); setSqlError(null); setSqlResult(null)
    const r = await adminDbQuery(cleaned)
    setSqlLoading(false)
    if (r.error) {
      setSqlError({ message: r.error, data: r.data, status: r.status })
      return
    }
    setSqlResult(r.data)
    setTimeout(() => sqlResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
  }

  const useGeneratedSqlInSqlTab = (g) => {
    if (!g) return
    setSql(g)
    setQueryTab('sql')
  }

  const selectedMeta = useMemo(() => tables.find(t => t.name === selected), [tables, selected])

  // A long table can only be sorted by some columns and looked at up to a certain row. The
  // server says which and how far; one that doesn't say so allows all of it.
  const canSort = (name) => !rowsData?.sortable || rowsData.sortable.includes(name)
  const reach = Math.min(rowsData?.total ?? 0, rowsData?.reach ?? Infinity)

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Header strip — read-only pill + refresh + query-mode toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <Tag color="cyan" className="!flex !items-center !gap-1 !text-[11px] !font-mono">
          <SafetyOutlined /> Read-only sandbox
        </Tag>
        <Tag color="default" className="!text-[11px] !font-mono">
          {tables.length} tables
        </Tag>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="subtle"
            size="small"
            onClick={() => loadTables({ refresh: true })}
            disabled={tablesLoading}
          >
            <ReloadOutlined spin={tablesLoading} /> Refresh schema
          </Button>
          <Button
            variant={queryOpen ? 'primary' : 'secondary'}
            size="small"
            onClick={() => setQueryOpen(o => !o)}
          >
            <ThunderboltOutlined /> {queryOpen ? 'Hide query' : 'Run query'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* ── Left: table list ───────────────────────────── */}
        <aside className="lg:col-span-1 rounded-2xl border border-line bg-ink-1/[0.02] p-3 max-h-[70vh] overflow-y-auto show-scrollbar" data-lenis-prevent>
          <Input
            allowClear
            size="small"
            placeholder="Filter tables…"
            prefix={<SearchOutlined />}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="mb-2"
          />
          {tablesLoading && tables.length === 0 ? (
            <div className="text-xs text-ink-3 px-2 py-3">Loading schema…</div>
          ) : visibleTables.length === 0 ? (
            <div className="text-xs text-ink-3 px-2 py-3">No tables match.</div>
          ) : (
            <ul className="space-y-1">
              {visibleTables.map(t => {
                const active = t.name === selected
                return (
                  <li key={t.name}>
                    <Button
                      variant="bare" aria-pressed={active}
                      onClick={() => pickTable(t.name)}
                      className="picked-glass !flex min-h-[44px] w-full items-center justify-between gap-2 !rounded-xl px-3 text-left text-ink-2 hover:bg-ink-1/[0.05] aria-pressed:text-ink-1"
                    >
                      <span className="font-mono text-[11px] min-w-0 flex items-center gap-1.5">
                        {active && <RightOutlined className="text-[8px]" />}
                        <span className="truncate" title={t.name}>{t.name}</span>
                      </span>
                      <span className="text-[10px] tabular-nums text-ink-2 shrink-0">
                        {(t.rowCount || 0).toLocaleString()}
                      </span>
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        {/* ── Right: rows + query mode ──────────────────── */}
        <section className="lg:col-span-3 space-y-3">
          <div className="rounded-2xl border border-line bg-ink-1/[0.02] p-3">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <DatabaseOutlined className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]" />
              <span className="min-w-0 font-mono text-xs text-ink-1 [overflow-wrap:anywhere]">
                {selected || '—'}
              </span>
              {selectedMeta && (
                <Tag color="default" className="!text-[10px] !font-mono">
                  {selectedMeta.columns?.length || 0} cols · {(selectedMeta.rowCount || 0).toLocaleString()} rows
                </Tag>
              )}
              <div className="ml-auto flex items-center gap-2">
                <Select
                  size="small"
                  value={pageSize}
                  onChange={(v) => { setPage(1); setPageSize(v) }}
                  options={PAGE_SIZES.map(n => ({ value: n, label: `${n}/page` }))}
                  className="!w-24"
                />
                <Button
                  variant="subtle"
                  size="small"
                  onClick={loadRows}
                  disabled={rowsLoading}
                >
                  <ReloadOutlined spin={rowsLoading} />
                </Button>
              </div>
            </div>

            {/* Rows table */}
            {!selected ? (
              <Empty description="Pick a table on the left." />
            ) : rowsLoading && !rowsData ? (
              <div className="text-xs text-ink-3 py-6 text-center">Loading rows…</div>
            ) : rowsData?.rows?.length ? (
              // max-h cap + sticky header — keeps the Groq query panel
              // always visible below the fold instead of pushed off-screen
              // when the user picks 200 rows/page on a wide table.
              <div className="overflow-auto show-scrollbar max-h-[55vh] rounded-lg border border-line" data-lenis-prevent>
                <table className="w-full text-[11px]">
                  <thead className="bg-ink-1/[0.03] border-b border-line sticky top-0 z-10 backdrop-blur">
                    <tr>
                      {(rowsData.columns || []).map(c => {
                        const colName = c.name || c
                        const active = orderBy === colName
                        return (
                          <th key={colName} className="text-left px-2 py-1.5 font-mono text-[10px] text-ink-2 uppercase tracking-wider">
                            {!canSort(colName) ? <span title="This table is too long to be sorted by this column">{colName}</span> : <button
                              type="button"
                              onClick={() => {
                                if (orderBy === colName) {
                                  setOrder(o => o === 'desc' ? 'asc' : 'desc')
                                } else {
                                  setOrderBy(colName); setOrder('desc')
                                }
                              }}
                              className={active ? 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]' : 'hover:text-ink-1'}
                            >
                              {colName}{active ? (order === 'desc' ? ' ↓' : ' ↑') : ''}
                            </button>}
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {rowsData.rows.map((row, i) => (
                      <tr key={i} className="border-b border-ink-1/[0.04] last:border-0 hover:bg-ink-1/[0.02]">
                        {(rowsData.columns || []).map(c => {
                          const colName = c.name || c
                          return (
                            <td key={colName} className="px-2 py-1 align-top max-w-[260px] truncate" title={cellTitle(row[colName])}>
                              {renderCell(row[colName])}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty description="No rows." />
            )}

            {/* Pagination */}
            {rowsData?.total > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
                {reach < rowsData.total && (
                  <p className="text-xs text-ink-2">
                    Only the first {reach.toLocaleString()} of {rowsData.total.toLocaleString()} rows can be looked at.{rowsData.sortable?.length ? ' Sort the other way round for the last ones.' : ''}
                  </p>
                )}
                <Pagination
                  size="small"
                  current={page}
                  pageSize={pageSize}
                  total={reach}
                  showSizeChanger={false}
                  onChange={(p) => setPage(p)}
                />
              </div>
            )}
          </div>

          {/* ── Query mode panel ─────────────────────────── */}
          {queryOpen && (
            <div ref={queryPanelRef} className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.04] p-3">
              <Tabs
                id="db-query"
                activeKey={queryTab}
                onChange={setQueryTab}
                renderTabBar={() => <CategoryRail kind="tabs" small label="Ways to ask" panelId={`db-query-panel-${queryTab}`} options={QUERY_TABS} value={queryTab} onChange={setQueryTab} className="mb-3" />}
                items={[
                  {
                    key: 'ask',
                    children: (
                      <div className="space-y-2">
                        <Input.TextArea
                          rows={3}
                          value={question}
                          onChange={(e) => setQuestion(e.target.value)}
                          placeholder="e.g. How many videos completed in the last 7 days, grouped by provider?"
                          className="!font-mono !text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="small"
                            onClick={runAsk}
                            disabled={askLoading || !question.trim()}
                          >
                            <BulbOutlined /> {askLoading ? 'Asking Groq…' : 'Ask Groq'}
                          </Button>
                          <span className="min-w-0 text-[10px] text-ink-3 font-mono [overflow-wrap:anywhere]">
                            {selected ? `asks about ${selected} only` : 'pick a table first'} · gpt-oss-120b · read-only SELECT
                          </span>
                        </div>

                        {askError && (
                          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-xs space-y-1">
                            <div className="font-mono [overflow-wrap:anywhere]">{askError.message}</div>
                            {askError.data?.explanation && <div className="[overflow-wrap:anywhere]">{askError.data.explanation}</div>}
                            {askError.data?.generatedSql && (
                              <>
                                <div className="text-[10px] uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mt-1">Generated SQL (not executed):</div>
                                <pre className="font-mono text-[11px] whitespace-pre-wrap [overflow-wrap:anywhere] bg-surface-elevated p-2 rounded">{askError.data.generatedSql}</pre>
                                <Button
                                  variant="ghost"
                                  size="small"
                                  onClick={() => useGeneratedSqlInSqlTab(askError.data.generatedSql)}
                                >
                                  Edit in SQL tab
                                </Button>
                              </>
                            )}
                          </div>
                        )}

                        {askResult && (
                          <div ref={askResultRef} className="space-y-2">
                            <div className="rounded-lg border border-line bg-ink-1/[0.05] p-2">
                              <div className="text-[10px] uppercase tracking-wider text-ink-2 mb-1">Generated SQL</div>
                              <pre className="font-mono text-[11px] whitespace-pre-wrap [overflow-wrap:anywhere] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">{askResult.generatedSql}</pre>
                            </div>
                            {askResult.explanation && (
                              <div className="rounded-lg border border-line bg-ink-1/[0.05] p-2 text-xs text-ink-2 [overflow-wrap:anywhere]">
                                <BulbOutlined className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] mr-1" />
                                {askResult.explanation}
                              </div>
                            )}
                            <ResultViewer result={askResult} chart={askResult.chart} />
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    key: 'sql',
                    children: (
                      <div className="space-y-2">
                        <Input.TextArea
                          rows={5}
                          value={sql}
                          onChange={(e) => setSql(e.target.value)}
                          placeholder="SELECT … FROM …"
                          className="!font-mono !text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="small"
                            onClick={runSql}
                            disabled={sqlLoading || !sql.trim()}
                          >
                            <ThunderboltOutlined /> {sqlLoading ? 'Running…' : 'Run SQL'}
                          </Button>
                          <span className="min-w-0 text-[10px] text-ink-3 font-mono">
                            SELECT only · auto-LIMIT 200 · prefix `-- chart:bar xKey=… yKeys=…` to render
                          </span>
                        </div>

                        {sqlError && (
                          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-xs space-y-1">
                            <div className="font-mono [overflow-wrap:anywhere]">{sqlError.message}</div>
                          </div>
                        )}

                        {sqlResult && (
                          <div ref={sqlResultRef}>
                            <ResultViewer
                              result={sqlResult}
                              chart={parseChartDirective(sql)}
                            />
                          </div>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

// Two-view result panel: switches between the data table and a Recharts
// rendering when the BE (or a `-- chart:` directive in the SQL tab) supplied
// a chart spec. Defaults to the chart view if one is available, table view
// otherwise. Toggle only renders when both views make sense.
function ResultViewer({ result, chart }) {
  const cols = useMemo(
    () => result?.columns || (result?.rows?.[0] ? Object.keys(result.rows[0]) : []),
    [result],
  )
  const rows = result?.rows || []
  const chartOk = chartIsRenderable(chart, rows)
  const [view, setView] = useState(chartOk ? 'chart' : 'table')

  // If the chart suggestion arrived after the panel rendered (e.g. user
  // re-ran the same panel with a chartable question), bump the default
  // view back to chart. Don't override an explicit user choice within the
  // same chart spec.
  const lastSpecKey = useRef('')
  useEffect(() => {
    const key = chart ? `${chart.type}|${chart.xKey}|${(chart.yKeys || []).join(',')}` : ''
    if (key && key !== lastSpecKey.current) {
      lastSpecKey.current = key
      setView(chartOk ? 'chart' : 'table')
    } else if (!chartOk && view === 'chart') {
      setView('table')
    }
  }, [chart, chartOk]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!result) return null

  return (
    <div className="rounded-lg border border-line bg-ink-1/[0.05]">
      <div className="px-2 py-1.5 border-b border-line flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-ink-2 font-mono">
        <span>{result.rowCount} rows</span>
        {typeof result.durationMs === 'number' && <span>· {result.durationMs} ms</span>}
        {cols.length > 0 && <span>· {cols.length} cols</span>}
        {chartOk && (
          <div className="ml-auto">
            <CategoryRail small label="Show the rows as" value={view} onChange={setView} options={ROW_VIEWS} />
          </div>
        )}
      </div>

      {view === 'chart' && chartOk ? (
        <QueryChart chart={chart} rows={rows} />
      ) : (
        <ResultTable rows={rows} cols={cols} />
      )}
    </div>
  )
}

function ResultTable({ rows, cols }) {
  if (!rows?.length) {
    return <div className="px-2 py-3 text-xs text-ink-3">Empty result.</div>
  }
  return (
    <div className="overflow-x-auto show-scrollbar">
      <table className="w-full text-[11px]">
        <thead className="bg-ink-1/[0.03] border-b border-line">
          <tr>
            {cols.map(c => (
              <th key={c} className="text-left px-2 py-1 font-mono text-[10px] text-ink-2 uppercase tracking-wider">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-ink-1/[0.04] last:border-0 hover:bg-ink-1/[0.02]">
              {cols.map(c => (
                <td key={c} className="px-2 py-1 align-top max-w-[260px] truncate" title={cellTitle(row[c])}>
                  {renderCell(row[c])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Recharts wrapper. Reads the {type, xKey, yKeys, title} spec from the BE,
// picks the matching chart family, cycles the portfolio palette for any
// multi-series rendering. Wrapped in a luxe-card container so the chart
// matches the rest of the Settings dashboard chrome.
function QueryChart({ chart, rows }) {
  const { type, xKey, yKeys, title } = chart
  const data = useMemo(() => rows.map(r => {
    // Coerce numeric strings → numbers so Recharts axes auto-scale
    // properly. Leave xKey as-is (often a category label).
    const out = { ...r }
    for (const y of yKeys) {
      const n = Number(out[y])
      if (!Number.isNaN(n) && out[y] !== null && out[y] !== '') out[y] = n
    }
    return out
  }), [rows, yKeys])

  // Axis room for a name is about one slot; the tooltip has it in full.
  const shortTick = (v) => (String(v).length > 14 ? `${String(v).slice(0, 13)}…` : v)

  // Common Recharts theming — dark axes, subtle grid, gradient legend.
  const axisProps = {
    stroke: '#475569',
    tick: { fill: '#94a3b8', fontSize: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
    style: { fontVariantNumeric: 'tabular-nums' },
  }
  const tooltipProps = {
    contentStyle: {
      background: 'rgba(10, 10, 14, 0.95)',
      border: '1px solid rgb(var(--ink-1-c) / 0.1)',
      borderRadius: 8,
      fontSize: 11,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      whiteSpace: 'normal',
      overflowWrap: 'anywhere',
    },
    labelStyle: { color: '#f59e0b' },
    itemStyle: { color: '#e5e7eb', whiteSpace: 'normal' },
    cursor: { fill: 'rgba(245,158,11,0.06)', stroke: 'rgba(245,158,11,0.2)' },
    wrapperStyle: { maxWidth: 220, zIndex: 5 },
  }
  const gridProps = { stroke: 'rgb(var(--ink-1-c) / 0.06)', strokeDasharray: '3 3', vertical: false }

  let chartEl = null
  if (type === 'bar') {
    chartEl = (
      <BarChart data={data} margin={{ top: 8, right: 30, left: 0, bottom: 8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey={xKey} {...axisProps} tickFormatter={shortTick} padding={{ left: 14, right: 14 }} />
        <YAxis {...axisProps} width={44} tickFormatter={fmtAxis} />
        <RTooltip {...tooltipProps} />
        {yKeys.map((y, i) => (
          <Bar key={y} dataKey={y} fill={CHART_COLORS[i % CHART_COLORS.length]} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    )
  } else if (type === 'line') {
    chartEl = (
      <LineChart data={data} margin={{ top: 8, right: 30, left: 0, bottom: 8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey={xKey} {...axisProps} tickFormatter={shortTick} padding={{ left: 14, right: 14 }} />
        <YAxis {...axisProps} width={44} tickFormatter={fmtAxis} />
        <RTooltip {...tooltipProps} />
        {yKeys.map((y, i) => (
          <Line
            key={y}
            type="monotone"
            dataKey={y}
            stroke={CHART_COLORS[i % CHART_COLORS.length]}
            strokeWidth={2}
            dot={{ r: 2, fill: CHART_COLORS[i % CHART_COLORS.length] }}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    )
  } else if (type === 'area') {
    chartEl = (
      <AreaChart data={data} margin={{ top: 8, right: 30, left: 0, bottom: 8 }}>
        <defs>
          {yKeys.map((y, i) => {
            const c = CHART_COLORS[i % CHART_COLORS.length]
            return (
              <linearGradient key={y} id={`db-area-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"  stopColor={c} stopOpacity={0.6} />
                <stop offset="100%" stopColor={c} stopOpacity={0.05} />
              </linearGradient>
            )
          })}
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey={xKey} {...axisProps} tickFormatter={shortTick} padding={{ left: 14, right: 14 }} />
        <YAxis {...axisProps} width={44} tickFormatter={fmtAxis} />
        <RTooltip {...tooltipProps} />
        {yKeys.map((y, i) => (
          <Area
            key={y}
            type="monotone"
            dataKey={y}
            stroke={CHART_COLORS[i % CHART_COLORS.length]}
            strokeWidth={2}
            fill={`url(#db-area-${i})`}
          />
        ))}
      </AreaChart>
    )
  } else if (type === 'pie') {
    chartEl = (
      <DonutChart data={data} nameKey={xKey} valueKey={yKeys[0]} height={220} />
    )
  } else if (type === 'scatter') {
    chartEl = (
      <ScatterChart margin={{ top: 8, right: 30, left: 0, bottom: 8 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey={xKey} type="number" {...axisProps} tickFormatter={fmtAxis} />
        <YAxis dataKey={yKeys[0]} type="number" {...axisProps} width={44} tickFormatter={fmtAxis} />
        <RTooltip {...tooltipProps} cursor={{ strokeDasharray: '3 3', stroke: 'rgba(245,158,11,0.3)' }} />
        <Scatter data={data} fill={CHART_COLORS[0]} />
      </ScatterChart>
    )
  } else {
    return (
      <div className="px-3 py-6 text-xs text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] text-center font-mono">
        Chart type "{String(type)}" not recognised. Showing table instead.
      </div>
    )
  }

  return (
    <div className="px-2 py-2">
      {title && (
        <div className="text-[11px] font-mono text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] mb-1 px-1 tracking-wide [overflow-wrap:anywhere]">
          {title}
        </div>
      )}
      {type === 'pie' ? chartEl : (
        <div className="w-full" style={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            {chartEl}
          </ResponsiveContainer>
        </div>
      )}
      {type !== 'pie' && yKeys.length > 1 && (
        <ChartLegend className="px-1 pt-2" items={yKeys.map((y, i) => ({ name: y, color: CHART_COLORS[i % CHART_COLORS.length] }))} />
      )}
    </div>
  )
}
