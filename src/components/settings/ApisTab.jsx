// Settings → APIs tab container.
//
// Two data sources:
//   • GET /api/api-catalog        — public catalog (list of endpoints + shape)
//   • GET /api/admin/api-usage    — vault-gated aggregated metrics (24h)
//
// Sibling agents are shipping these on the BE side in parallel — they may
// return 404 / 502 during the migration window. This container is
// deliberately forgiving: if either endpoint fails we show a friendly
// "waiting for BE" state with a Retry button. If the catalog succeeds but
// usage fails, we still render the endpoint list — just without metrics.
//
// The metrics + catalog are merged into a single `rows` array before the
// child views render, so downstream components don't need to know which
// stream a field came from.

import { useEffect, useMemo, useState, useCallback } from 'react'
import { Segmented, Tag } from 'antd'
import {
  ApiOutlined, ReloadOutlined, DashboardOutlined, WarningOutlined,
  BarsOutlined, TableOutlined,
} from '@ant-design/icons'
import { Button } from '../ui'
import { apiCatalog, apiUsage } from '../../api/ai'
import ApisOverview from './apis/ApisOverview'
import ApisTable    from './apis/ApisTable'
import ApiDetailPane from './apis/ApiDetailPane'

const CATEGORY_ORDER = [
  'All',
  'OSINT', 'NASA', 'Proxy', 'AI', 'Chess', 'City Graphs', 'QR', 'Admin',
  'Agents', 'Physics', 'Chernobyl', 'Games', 'Vision', 'Combine',
  'YTDL', 'Mesh', 'Audio', 'Video', 'Room', 'Cinema',
]

// Backend category id → chip label. Anything not listed gets its id spaced
// out and capitalised (gpuWorker → "Gpu Worker").
const CATEGORY_LABEL = {
  osint: 'OSINT', nasa: 'NASA', ai: 'AI', aiVideo: 'Video', qrSaves: 'QR', ytdl: 'YTDL', gpuWorker: 'GPU Worker',
}
const categoryLabel = (id) => CATEGORY_LABEL[id]
  || String(id || 'Other').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase())

// ── Merge catalog + usage into flat rows ──────────────────────────────
// Catalog entries carry the endpoint shape; usage entries carry metrics.
// The metrics table counts per path, not per method, so a path with both a
// GET and a POST shows the same numbers on both rows.
const pct = (ratio) => (ratio == null ? null : ratio * 100)

function mergeRows(catalog, usage) {
  const metricMap = new Map((usage?.endpoints || []).map(m => [m.endpoint, m]))
  return (catalog?.entries || []).map(ep => {
    const m = metricMap.get(ep.endpoint) || {}
    return {
      // catalog fields
      path:        ep.endpoint,
      method:      (ep.method || 'GET').toUpperCase(),
      category:    categoryLabel(ep.category),
      upstream:    ep.upstream || '',
      auth:        ep.auth_required === true ? 'required' : ep.auth_required || null,
      rateLimit:   ep.rate_limit || null,
      cacheTtl:    ep.cache_ttl_sec ?? null,
      params:      ep.params || [],
      exampleUrl:  ep.example_url || '',
      description: ep.description || '',
      // metric fields (all optional)
      calls24h:    m.calls_24h ?? null,
      calls7d:     m.calls_7d ?? null,
      errors24h:   m.errors_24h ?? null,
      avgMs:       m.avg_latency_ms ?? null,
      errorRate:   pct(m.error_rate),
      cacheHit:    pct(m.cache_hit_rate),
      hourly:      m.hourly?.calls || [],
      hourlyAvg:   m.hourly?.avg_ms || [],
      hourlyMax:   m.hourly?.max_ms || [],
    }
  })
}

// ── Friendly "BE not ready" fallback ──────────────────────────────────
function WaitingForBackend({ status, message, onRetry }) {
  const title = status === 404
    ? 'Endpoint not deployed yet'
    : status === 502 || status === 503
      ? 'Backend upgrading'
      : 'Waiting for backend'
  const helper = status === 404
    ? 'The BE catalog endpoint isn\'t live yet. Sibling agents are shipping it in parallel.'
    : 'The BE is momentarily unreachable. This is expected during the Oracle upgrade window.'
  return (
    <div className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.04] p-8 text-center">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/15 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] mb-3">
        <WarningOutlined style={{ fontSize: 22 }} />
      </div>
      <div className="text-sm font-bold text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] mb-1">{title}</div>
      <div className="text-xs text-ink-2 max-w-md mx-auto mb-4 font-mono leading-relaxed [overflow-wrap:anywhere]">
        {helper}
        {message && (
          <>
            <br />
            <span className="text-ink-3 text-[10px]">detail: {message}</span>
          </>
        )}
      </div>
      <Button variant="primary" size="small" onClick={onRetry}>
        <ReloadOutlined /> Retry
      </Button>
    </div>
  )
}

export default function ApisTab() {
  const [catalog, setCatalog]     = useState(null)
  const [usage, setUsage]         = useState(null)
  const [catStatus, setCatStatus] = useState(0)      // 0 = pending, 200 = ok, other = failed
  const [useStatus, setUseStatus] = useState(0)
  const [catError, setCatError]   = useState(null)
  const [useError, setUseError]   = useState(null)
  const [loading, setLoading]     = useState(true)

  const [view, setView]           = useState('overview')  // 'overview' | 'detail'
  const [selected, setSelected]   = useState(null)        // full row from merged list
  const [category, setCategory]   = useState('All')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setCatError(null); setUseError(null)
    const [catRes, useRes] = await Promise.all([apiCatalog(), apiUsage({ range: '24h' })])
    setCatalog(catRes.data)
    setCatStatus(catRes.status || (catRes.data ? 200 : 0))
    setCatError(catRes.error)
    setUsage(useRes.data)
    setUseStatus(useRes.status || (useRes.data ? 200 : 0))
    setUseError(useRes.error)
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  // Merged rows fed into every child view.
  const allRows = useMemo(() => {
    if (!catalog) return []
    try { return mergeRows(catalog, usage) } catch { return [] }
  }, [catalog, usage])

  // Chips for the categories the catalog really has, in the preferred order.
  const categories = useMemo(() => {
    const have = new Set(allRows.map(r => r.category))
    const known = CATEGORY_ORDER.filter(c => c === 'All' || have.has(c))
    return [...known, ...[...have].filter(c => !CATEGORY_ORDER.includes(c)).sort()]
  }, [allRows])

  const rows = useMemo(() => {
    if (category === 'All') return allRows
    return allRows.filter(r => (r.category || '').toLowerCase() === category.toLowerCase())
  }, [allRows, category])

  // The catalog is the hard dependency — no catalog = no table = show
  // the fallback. Usage is soft; without it we just show 0-count columns.
  const catalogMissing = !loading && !catalog

  const handleSelect = (row) => {
    setSelected(row)
    setView('detail')
    // Scroll to top so the header is visible.
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
  }
  const handleBack = () => {
    setView('overview')
    setSelected(null)
  }

  return (
    <div className="space-y-4">
      {/* ── Header strip — pills + reload + view toggle ──────── */}
      <div className="flex flex-wrap items-center gap-2">
        <Tag color="cyan" className="!flex !items-center !gap-1 !text-[11px] !font-mono">
          <ApiOutlined /> API observatory
        </Tag>
        <Tag color="default" className="!text-[11px] !font-mono">
          {allRows.length} endpoints
        </Tag>
        {useStatus !== 200 && !loading && (
          <Tag color="orange" className="!text-[10px] !font-mono">
            metrics offline
          </Tag>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Segmented
            size="small"
            value={view}
            onChange={setView}
            options={[
              { value: 'overview', label: <span className="inline-flex items-center gap-1"><DashboardOutlined /> Overview</span> },
              { value: 'detail',   label: <span className="inline-flex items-center gap-1"><BarsOutlined /> Detail</span>, disabled: !selected },
            ]}
          />
          <Button
            variant="subtle"
            size="small"
            onClick={loadAll}
            disabled={loading}
          >
            <ReloadOutlined spin={loading} /> Reload
          </Button>
        </div>
      </div>

      {/* Field helper: what the user is looking at + how it's sourced. */}
      <p className="text-[11px] text-ink-3 font-mono leading-relaxed">
        Every endpoint mounted by the backend, plus 24h aggregated metrics.
        Upstream hosts shown as hostname only; secrets never leave the server.
      </p>

      {/* ── Category filter chips ────────────────────────────── */}
      {!catalogMissing && (
        <div className="flex flex-wrap gap-1.5">
          {categories.map(c => {
            const active = category === c
            const count = c === 'All'
              ? allRows.length
              : allRows.filter(r => (r.category || '').toLowerCase() === c.toLowerCase()).length
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={[
                  'px-2.5 py-1 rounded-full border font-mono text-[10px] transition-colors flex items-center gap-1.5 font-bold',
                  active
                    ? 'bg-amber-500/15 border-amber-400/40 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
                    : 'bg-ink-1/[0.02] border-line text-ink-2 hover:text-ink-1 hover:border-line-strong',
                ].join(' ')}
              >
                {c}
                <span className={active ? 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* ── Body ─────────────────────────────────────────────── */}
      {loading && !catalog ? (
        <div className="rounded-2xl border border-line bg-ink-1/[0.02] p-8 text-center">
          <ReloadOutlined spin className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] text-2xl mb-2" />
          <div className="text-xs text-ink-2 font-mono">Loading API catalog…</div>
        </div>
      ) : catalogMissing ? (
        <WaitingForBackend
          status={catStatus}
          message={catError}
          onRetry={loadAll}
        />
      ) : view === 'detail' && selected ? (
        <>
          <ApiDetailPane key={`${selected.method} ${selected.path} ${selected.exampleUrl}`} endpoint={selected} hours={usage?.hours} onBack={handleBack} />
          <div className="pt-2">
            <div className="text-[11px] font-bold text-ink-2 mb-2 uppercase tracking-wider">
              All endpoints
            </div>
            <ApisTable
              rows={rows}
              onSelect={handleSelect}
              selectedPath={selected?.path}
            />
          </div>
        </>
      ) : (
        <>
          <ApisOverview rows={rows} usage={usage} />
          <div className="pt-2">
            <div className="text-[11px] font-bold text-ink-2 mb-2 uppercase tracking-wider">
              All endpoints · {category}
            </div>
            <ApisTable
              rows={rows}
              onSelect={handleSelect}
              selectedPath={selected?.path}
            />
          </div>
        </>
      )}

      {/* ── Soft metrics warning ─────────────────────────────── */}
      {!loading && catalog && useStatus !== 200 && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.03] p-2.5 text-[10px] text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] font-mono flex items-center gap-2">
          <WarningOutlined className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]" />
          <span className="min-w-0">
            Aggregated metrics endpoint isn't live yet. Catalog is shown without call counts + latency.
          </span>
          <Button variant="ghost" size="small" onClick={loadAll} className="!ml-auto">
            <ReloadOutlined /> Retry
          </Button>
        </div>
      )}
    </div>
  )
}
