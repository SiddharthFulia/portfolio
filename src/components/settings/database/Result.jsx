// What a question or a line of SQL brought: its rows, and a chart when one was asked for.
import { useEffect, useMemo, useState } from 'react'
import { BarChartOutlined, TableOutlined } from '@ant-design/icons'
import { Bar, BarChart, Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import CategoryRail from '../../redesign/ui/CategoryRail'
import ChartLegend from '../apis/charts/ChartLegend'
import { fmtAxis } from '../apis/charts/LineChart'
import DonutChart from '../apis/charts/PieChart'
import { count } from '../house/say'
import Table from '../house/Table'
import { RowDetails, useColumns } from './cells'

const KINDS = ['bar', 'line', 'area', 'pie', 'scatter']
const COLORS = ['var(--hs-bar)', '#0891b2', '#d946ef', '#10b981', '#f43f5e', '#8b5cf6']
const withIcon = (Icon, label) => <span className="inline-flex items-center gap-2"><Icon aria-hidden />{label}</span>
const VIEWS = [{ key: 'chart', label: withIcon(BarChartOutlined, 'Chart') }, { key: 'table', label: withIcon(TableOutlined, 'Table') }]

/** A first line '-- chart:bar xKey=day yKeys=n,m title="Rows"' above the SQL asks for a chart. null: there is none, or it can't be read. */
export function chartLine(sql) {
  const [, type, rest] = /^\s*--\s*chart\s*:\s*(\w+)([^\n]*)/i.exec(sql ?? '') ?? []
  const x = /xKey\s*=\s*([\w".`]+)/i.exec(rest ?? '')?.[1].replace(/["`]/g, ''), y = /yKeys\s*=\s*([\w",.`]+)/i.exec(rest ?? '')?.[1].replace(/["`]/g, '').split(',').filter(Boolean)
  return KINDS.includes(type?.toLowerCase()) && x && y?.length ? { type: type.toLowerCase(), xKey: x, yKeys: y, title: /title\s*=\s*"([^"]+)"/i.exec(rest)?.[1] ?? '' } : null
}
/** The server refuses comments. */
export const withoutChartLine = (sql) => sql.replace(/^\s*--\s*chart\s*:[^\n]*\n?/i, '').trim()

/** Every column is there, and the first one to draw has numbers. */
const canDraw = (chart, rows) => !!chart && rows.length > 0 && KINDS.includes(chart.type) && !!chart.xKey && Array.isArray(chart.yKeys) && chart.yKeys.length > 0
  && [chart.xKey, ...chart.yKeys].every((k) => k in rows[0]) && rows.some((r) => r[chart.yKeys[0]] != null && Number.isFinite(Number(r[chart.yKeys[0]])))

const short = (v) => (String(v).length > 14 ? `${String(v).slice(0, 13)}…` : v)
const AXIS = { stroke: 'var(--line-strong)', tick: { fill: 'rgb(var(--ink-2-c))', fontSize: 12 }, tickLine: false }
const TIP = {
  contentStyle: { background: 'rgb(var(--surface-2-c))', border: '1px solid var(--line-strong)', borderRadius: 12, fontSize: 13, whiteSpace: 'normal', overflowWrap: 'anywhere' },
  labelStyle: { color: 'rgb(var(--ink-2-c))' }, itemStyle: { color: 'rgb(var(--ink-1-c))', whiteSpace: 'normal' }, cursor: { fill: 'rgb(var(--ink-1-c) / 0.05)', stroke: 'var(--line-strong)' }, wrapperStyle: { maxWidth: 220, zIndex: 5 }, isAnimationActive: false,
}

function Chart({ chart: { type, xKey, yKeys, title }, rows }) {
  const data = useMemo(() => rows.map((r) => ({ ...r, ...Object.fromEntries(yKeys.filter((y) => r[y] != null && r[y] !== '' && !Number.isNaN(Number(r[y]))).map((y) => [y, Number(r[y])])) })), [rows, yKeys])
  const still = { isAnimationActive: false }, color = (i) => COLORS[i % COLORS.length], room = { data, margin: { top: 8, right: 16, left: 0, bottom: 8 } }
  const axes = (numbers) => [
    <CartesianGrid key="grid" stroke="var(--line)" vertical={false} />,
    <XAxis key="x" dataKey={xKey} {...AXIS} type={numbers ? 'number' : undefined} tickFormatter={numbers ? fmtAxis : short} padding={numbers ? undefined : { left: 14, right: 14 }} />,
    <YAxis key="y" {...AXIS} dataKey={numbers ? yKeys[0] : undefined} axisLine={false} width={46} tickFormatter={fmtAxis} />,
    <Tooltip key="tip" {...TIP} />,
  ]
  const drawn = type === 'bar' ? <BarChart {...room}>{axes()}{yKeys.map((y, i) => <Bar key={y} dataKey={y} fill={color(i)} radius={[4, 4, 0, 0]} maxBarSize={44} {...still} />)}</BarChart>
    : type === 'line' ? <LineChart {...room}>{axes()}{yKeys.map((y, i) => <Line key={y} type="monotone" dataKey={y} stroke={color(i)} strokeWidth={2} dot={{ r: 2.5, fill: color(i), strokeWidth: 0 }} activeDot={{ r: 5 }} {...still} />)}</LineChart>
      : type === 'area' ? <AreaChart {...room}>{axes()}{yKeys.map((y, i) => <Area key={y} type="monotone" dataKey={y} stroke={color(i)} strokeWidth={2} fill={color(i)} fillOpacity={0.14} {...still} />)}</AreaChart>
        : type === 'scatter' ? <ScatterChart {...room} data={undefined}>{axes(true)}<Scatter data={data} fill={color(0)} {...still} /></ScatterChart> : null
  return (
    <figure className="db-chart">
      {title && <figcaption>{title}</figcaption>}
      {drawn ? <div className="h-80 w-full"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 320 }}>{drawn}</ResponsiveContainer></div> : <DonutChart data={data} nameKey={xKey} valueKey={yKeys[0]} height={220} />}
      {drawn && yKeys.length > 1 && <ChartLegend className="pt-3" items={yKeys.map((y, i) => ({ name: y, color: color(i) }))} />}
    </figure>
  )
}

export default function Result({ result, chart }) {
  const rows = result.rows ?? [], names = useMemo(() => result.columns ?? Object.keys(rows[0] ?? {}), [result]) // eslint-disable-line react-hooks/exhaustive-deps
  const drawable = canDraw(chart, rows), [view, setView] = useState(drawable ? 'chart' : 'table'), [columns, known] = useColumns(names, rows), at = useMemo(() => new Map(rows.map((r, i) => [r, i])), [rows])
  useEffect(() => setView(drawable ? 'chart' : 'table'), [result]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="db-result">
      <div className="db-result-head">
        <p><b>{count(result.rowCount ?? rows.length, 'row', 'rows')}</b>{names.length > 0 && ` with ${count(names.length, 'column', 'columns')}`}{typeof result.durationMs === 'number' && `, in ${result.durationMs} ms`}</p>
        {drawable && <CategoryRail small label="Show the rows as" value={view} onChange={setView} options={VIEWS} />}
      </div>
      {view === 'chart' && drawable ? <Chart chart={chart} rows={rows} />
        : <Table label="Rows of the answer" rows={rows} id={(r) => at.get(r)} columns={columns} wide={names.length > 3} dense tall={480} first={50} open={names.length > 3 ? (row) => <RowDetails row={row} columns={known} /> : undefined} empty="Nothing matches, the answer has no rows." />}
    </div>
  )
}
