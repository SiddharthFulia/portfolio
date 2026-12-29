// Grid overview for the APIs tab — big stat cards + 24h call-volume line
// chart + category breakdown donut + three "top-N" horizontal bar charts
// (hottest, slowest, error-iest endpoints).
//
// All numbers tolerate undefined so the panel renders skeleton-like
// placeholders while the BE catches up. The parent (ApisTab) has already
// decided to render this — meaning either usage came back OK, or we're
// in a partial-catalog-only state — so we don't gate anything here.

import { useMemo } from 'react'
import { Tag } from 'antd'
import {
  ApiOutlined, RiseOutlined, WarningOutlined, ThunderboltOutlined,
  DatabaseOutlined, ClockCircleOutlined,
} from '@ant-design/icons'
import LineChart from './charts/LineChart'
import BarChart from './charts/BarChart'
import PieChart from './charts/PieChart'

// Strip the leading /api/ so labels don't leak the routing prefix.
function displayPath(path) {
  if (!path) return '—'
  return String(path).replace(/^\/api\//, '').replace(/^\//, '')
}

function fmtNum(n) {
  if (n == null || !Number.isFinite(Number(n))) return '—'
  const v = Number(n)
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`
  return v.toLocaleString()
}
function fmtPct(n) {
  if (n == null || !Number.isFinite(Number(n))) return '—'
  return `${Number(n).toFixed(1)}%`
}
function fmtMs(n) {
  if (n == null || !Number.isFinite(Number(n))) return '—'
  return Number(n) >= 10_000 ? `${(Number(n) / 1000).toFixed(1)} s` : `${Math.round(Number(n))} ms`
}

// Hour buckets arrive as ISO strings; show them in the viewer's own time.
export const hourLabel = (iso) => `${String(new Date(iso).getHours()).padStart(2, '0')}:00`

// A stat card. Tint colours the accent stripe + number. Every card gets
// a "helper" line under the value so the number never sits alone.
function StatCard({ icon, label, value, helper, tint = 'amber' }) {
  const tintMap = {
    amber:   { border: 'border-amber-400/30',   glow: 'bg-amber-500/[0.03]',   num: 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]',  chip: 'bg-amber-500/15 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]' },
    cyan:    { border: 'border-cyan-400/30',    glow: 'bg-cyan-500/[0.03]',    num: 'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',   chip: 'bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]' },
    rose:    { border: 'border-rose-400/30',    glow: 'bg-rose-500/[0.03]',    num: 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]',   chip: 'bg-rose-500/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' },
    fuchsia: { border: 'border-fuchsia-400/30', glow: 'bg-fuchsia-500/[0.03]', num: 'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]',chip: 'bg-fuchsia-500/15 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]' },
    emerald: { border: 'border-emerald-400/30', glow: 'bg-emerald-500/[0.03]', num: 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',chip: 'bg-emerald-500/15 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' },
    violet:  { border: 'border-violet-400/30',  glow: 'bg-violet-500/[0.03]',  num: 'text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))]', chip: 'bg-violet-500/15 text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))]' },
  }[tint] || {}
  return (
    <div className={`rounded-2xl border ${tintMap.border} ${tintMap.glow} p-3`}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className={`w-6 h-6 inline-flex items-center justify-center rounded-lg ${tintMap.chip}`}>
          {icon}
        </span>
        <span className="text-[10px] uppercase tracking-wider text-ink-2 font-bold">{label}</span>
      </div>
      <div className={`text-2xl font-bold tabular-nums leading-none [overflow-wrap:anywhere] ${tintMap.num}`}>{value}</div>
      <div className="text-[10px] text-ink-3 mt-1.5 font-mono">{helper}</div>
    </div>
  )
}

// Section wrapper — same chrome as DbExplorer's panels so both tabs feel
// like siblings. Panel titles are font-bold per house rules.
function Panel({ title, subtitle, children, className = '', right }) {
  return (
    <div className={`rounded-2xl border border-line bg-ink-1/[0.02] p-3 ${className}`}>
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <div>
          <div className="text-xs font-bold text-ink-1">{title}</div>
          {subtitle && <div className="text-[10px] text-ink-3 font-mono mt-0.5">{subtitle}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  )
}

export default function ApisOverview({ rows = [], usage = null }) {
  // Metrics are counted per path, and several rows can share one (GET and
  // POST, or the 31 OSINT tools), so totals and charts use each path once.
  const paths = useMemo(() => [...new Map(rows.map(r => [r.path, r])).values()], [rows])

  const stats = useMemo(() => {
    const sum = (f) => paths.reduce((s, r) => s + f(r), 0)
    const calls24 = sum(r => r.calls24h || 0)
    const perCall = (f) => (calls24 ? sum(r => (f(r) || 0) * (r.calls24h || 0)) / calls24 : null)
    return {
      totalEndpoints: rows.length,
      calls24h: calls24,
      calls7d: sum(r => r.calls7d || 0),
      avgLatencyMs: perCall(r => r.avgMs),
      errorRatePct: perCall(r => r.errorRate),
      cacheHitPct: perCall(r => r.cacheHit),
    }
  }, [rows, paths])

  // 24h volume: per-endpoint series share one axis (usage.hours).
  const hourlyData = useMemo(() => (usage?.hours || []).map((iso, i) => ({
    label: hourLabel(iso),
    calls: paths.reduce((s, r) => s + (r.hourly[i] || 0), 0),
  })), [usage, paths])

  const categoryData = useMemo(() => {
    const map = new Map()
    for (const r of paths) {
      const cat = r.category || 'Other'
      const v = r.calls24h || 0
      map.set(cat, (map.get(cat) || 0) + v)
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .filter(d => d.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [paths])

  // Top-N helpers. Rows come pre-fused so we can just sort.
  const topHot = useMemo(() =>
    [...paths]
      .filter(r => (r.calls24h || 0) > 0)
      .sort((a, b) => (b.calls24h || 0) - (a.calls24h || 0))
      .slice(0, 10)
      .map(r => ({ label: displayPath(r.path), value: r.calls24h || 0 }))
  , [paths])

  const topSlow = useMemo(() =>
    [...paths]
      .filter(r => (r.avgMs || 0) > 0 && (r.calls24h || 0) > 0)
      .sort((a, b) => (b.avgMs || 0) - (a.avgMs || 0))
      .slice(0, 5)
      .map(r => ({ label: displayPath(r.path), value: Math.round(r.avgMs || 0) }))
  , [paths])

  const topErr = useMemo(() =>
    [...paths]
      .filter(r => (r.errorRate || 0) > 0 && (r.calls24h || 0) > 0)
      .sort((a, b) => (b.errorRate || 0) - (a.errorRate || 0))
      .slice(0, 5)
      .map(r => ({ label: displayPath(r.path), value: Number((r.errorRate || 0).toFixed(2)) }))
  , [paths])

  return (
    <div className="space-y-4">
      {/* ── Big stats row ────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:[grid-template-columns:repeat(auto-fit,minmax(11rem,1fr))] gap-3">
        <StatCard
          icon={<ApiOutlined />}
          label="Endpoints"
          value={fmtNum(stats.totalEndpoints)}
          helper="cataloged & routed"
          tint="amber"
        />
        <StatCard
          icon={<RiseOutlined />}
          label="Calls today"
          value={fmtNum(stats.calls24h)}
          helper="last 24 hours"
          tint="cyan"
        />
        <StatCard
          icon={<DatabaseOutlined />}
          label="Calls this week"
          value={fmtNum(stats.calls7d)}
          helper="last 7 days"
          tint="fuchsia"
        />
        <StatCard
          icon={<ClockCircleOutlined />}
          label="Avg latency"
          value={fmtMs(stats.avgLatencyMs)}
          helper="mean response time"
          tint="violet"
        />
        <StatCard
          icon={<WarningOutlined />}
          label="Error rate"
          value={fmtPct(stats.errorRatePct)}
          helper="4xx + 5xx over 24h"
          tint="rose"
        />
        <StatCard
          icon={<ThunderboltOutlined />}
          label="Cache hit"
          value={fmtPct(stats.cacheHitPct)}
          helper="served from memory"
          tint="emerald"
        />
      </div>

      {/* ── 24h volume + category pie ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Panel
          title="Call volume · last 24h"
          subtitle="Per-hour bucket count across all endpoints."
          className="flex flex-col lg:col-span-2"
          right={<Tag color="cyan" className="!text-[10px] !font-mono !m-0">hourly</Tag>}
        >
          {/* as tall as its card, which follows the legend next to it */}
          <div className="relative min-h-[220px] flex-1">
            <div className="absolute inset-0">
              <LineChart
                data={hourlyData}
                xKey="label"
                series={[{ key: 'calls', name: 'Calls', color: '#f59e0b' }]}
                height="100%"
                showLegend={false}
              />
            </div>
          </div>
        </Panel>
        <Panel
          title="By category · 24h"
          subtitle="Share of traffic per endpoint group."
        >
          <PieChart data={categoryData} nameKey="name" valueKey="value" height={170} />
        </Panel>
      </div>

      {/* ── Top-N leaderboards ─────────────────────────────── */}
      <div className="grid grid-cols-1 items-start lg:grid-cols-3 gap-3">
        <Panel
          title="Hottest endpoints · 24h"
          subtitle="Top 10 by call volume."
        >
          <BarChart data={topHot} gradient />
        </Panel>
        <Panel
          title="Slowest endpoints · 24h"
          subtitle="Top 5 by avg latency (ms)."
        >
          <BarChart data={topSlow} color="#8b5cf6" unit=" ms" />
        </Panel>
        <Panel
          title="Error-iest endpoints · 24h"
          subtitle="Top 5 by 4xx + 5xx rate."
        >
          <BarChart data={topErr} color="#f43f5e" unit="%" />
        </Panel>
      </div>
    </div>
  )
}
