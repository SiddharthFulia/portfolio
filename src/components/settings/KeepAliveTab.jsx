// Settings → Keep-alive tab.
//
// Fires POST /api/admin/keep-alive/trigger, polls
// GET /api/admin/keep-alive/status every 2s so a message published from
// this panel shows up in the "recent runs" list within a heartbeat.
//
// The BE runs a nightly cron at 00:00 IST that pushes exactly one message
// to the `keep_alive` queue. This tab is the manual button for firing
// on-demand + watching the consumer eat the message live.

import { useEffect, useRef, useState } from 'react'
import { ThunderboltOutlined, ReloadOutlined, CheckCircleFilled, CloseCircleFilled, GlobalOutlined } from '@ant-design/icons'
import { notice } from '../../lib/notice'
import { adminKeepAliveTrigger, adminKeepAliveStatus, adminCityGraphsCronTrigger, adminCityGraphsList } from '../../api/ai'
import { get } from '../../api/request'

const POLL_MS = 2000

function fmtDelta(iso) {
  if (!iso) return '—'
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return String(iso)
  const secs = Math.max(0, Math.round((Date.now() - then) / 1000))
  if (secs < 60) return `${secs}s ago`
  const mins = Math.floor(secs / 60)
  if (mins < 60) return `${mins}m ${secs % 60}s ago`
  const hrs = Math.floor(mins / 60)
  return `${hrs}h ${mins % 60}m ago`
}

function fmtTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return String(iso)
  return d.toTimeString().slice(0, 8)
}

export default function KeepAliveTab() {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [firing, setFiring]   = useState(false)
  const [err, setErr]         = useState(null)
  const [now, setNow]         = useState(Date.now())
  const inFlight = useRef(false)

  const load = async () => {
    if (inFlight.current) return
    inFlight.current = true
    try {
      const { data, error } = await adminKeepAliveStatus()
      if (error) setErr(error)
      else { setErr(null); setStatus(data) }
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const t = setInterval(load, POLL_MS)
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => { clearInterval(t); clearInterval(tick) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fire = async () => {
    setFiring(true)
    const { data, error } = await adminKeepAliveTrigger()
    setFiring(false)
    if (error) {
      notice.error(`Trigger failed: ${error}`)
      return
    }
    if (data?.published) {
      notice.success(`Published (requestId=${data.requestId?.slice?.(-6) || '—'})`)
      setTimeout(load, 400)
    } else {
      notice.warning(data?.error || 'Broker returned no ack')
    }
  }

  const history = status?.history || []
  const consumerLive = !!status?.consumerStarted

  return (
    <div className="space-y-4">
      {/* Header + fire button */}
      <div className="rounded-lg border border-line bg-bg/60 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <ThunderboltOutlined className="text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]">
              Keep-alive queue
            </h2>
            <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
              consumerLive
                ? 'border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
                : 'border-rose-500/40 bg-rose-500/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
            }`}>
              consumer {consumerLive ? 'live' : 'down'}
            </span>
          </div>
          <p className="text-xs text-ink-2">
            Fires one message to <span className="font-mono text-ink-2">keep_alive</span>. Consumer probes <span className="font-mono text-ink-2">Server health</span> + <span className="font-mono text-ink-2">Server stats</span> and records the outcome below. Nightly cron runs at <span className="font-mono text-ink-2">00:00 IST</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted inline-flex items-center gap-1"
          >
            <ReloadOutlined /> Refresh
          </button>
          <button
            onClick={fire}
            disabled={firing}
            className="text-xs font-semibold px-4 py-2 rounded-full border border-amber-500/50 bg-gradient-to-r from-amber-500/20 to-rose-500/20 hover:from-amber-500/30 hover:to-rose-500/30 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <ThunderboltOutlined />
            {firing ? 'Publishing…' : 'Fire keep-alive'}
          </button>
        </div>
      </div>

      {err && (
        <p className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-xs font-mono [overflow-wrap:anywhere]">{err}</p>
      )}

      {/* City graphs sweep — manual trigger for the monthly cron */}
      <CityGraphsCronCard />

      {/* Recent runs */}
      <div className="rounded-lg border border-line bg-bg/60 overflow-hidden">
        <header className="px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
          <span className="uppercase tracking-wider text-ink-2 font-semibold">
            Recent runs · newest first
          </span>
          <span className="text-ink-3 font-mono">
            {history.length} / {status?.historyCount ?? 0} kept · polling {POLL_MS}ms
          </span>
        </header>
        <div className="p-3">
          {loading && history.length === 0 ? (
            <p className="text-xs text-ink-3 py-8 text-center">Loading…</p>
          ) : history.length === 0 ? (
            <p className="text-xs text-ink-3 py-8 text-center">
              No runs yet — hit <span className="font-mono text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]">Fire keep-alive</span> to publish one.
            </p>
          ) : (
            <ul className="space-y-2">
              {history.map((h) => (
                <li
                  key={h.requestId || `${h.startedAt}-${h.reason}`}
                  className="rounded-md border border-line bg-surface-1/40 p-3"
                >
                  <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {h.ok
                        ? <CheckCircleFilled className="text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]" />
                        : <CloseCircleFilled className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" />}
                      <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
                        h.reason === 'manual'
                          ? 'border-amber-500/40 bg-amber-500/10 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
                          : 'border-cyan-500/40 bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
                      }`}>
                        {h.reason || 'unknown'}
                      </span>
                      <span className="min-w-0 text-xs font-mono text-ink-2 [overflow-wrap:anywhere]">
                        {h.requestId || '—'}
                      </span>
                    </div>
                    <div className="text-[10px] text-ink-3 font-mono whitespace-nowrap tabular-nums">
                      {fmtTime(h.startedAt)} · {fmtDelta(h.startedAt)}
                      {now && null /* re-render on tick */}
                    </div>
                  </div>

                  {Array.isArray(h.probes) && h.probes.length > 0 && (
                    <table className="w-full text-[11px] font-mono">
                      <tbody>
                        {h.probes.map((p) => (
                          <tr key={p.path} className="border-t border-line first:border-0">
                            <td className="py-1 text-ink-2 [overflow-wrap:anywhere]">{p.path}</td>
                            <td className="py-1 text-right w-16">
                              <span className={p.ok ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'}>
                                {p.status || 'err'}
                              </span>
                            </td>
                            <td className="py-1 text-right text-ink-3 w-16 tabular-nums">
                              {p.durationMs != null ? `${p.durationMs}ms` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {h.probes?.some(p => !p.ok) && (
                    <p className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mt-1.5 font-mono [overflow-wrap:anywhere]">
                      {h.probes.filter(p => !p.ok).map(p => p.error || `HTTP ${p.status}`).join(' · ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

// ── City-graphs monthly cron ──────────────────────────────────────
// Fires the same routine the 1st-of-month cron runs: every catalogue city
// in turn, refreshing graphs + places. That takes tens of minutes, so the
// server runs it in the background and this card polls its progress (also
// after a reload, or when the cron itself is running). Overlap on the BE
// returns 409, so double-click is safe.
const SWEEP_POLL_MS = 5000

function fmtBytes(kb) {
  if (kb == null || !Number.isFinite(kb)) return '—'
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`
  return `${Math.round(kb)} KB`
}

function fmtWhen(ts) {
  if (!ts) return 'never'
  const d = new Date(ts)
  const days = Math.round((Date.now() - d.getTime()) / 86400000)
  if (days === 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days}d ago`
  return d.toISOString().slice(0, 10)
}

function CityGraphsCronCard() {
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [sweep, setSweep] = useState(null)   // { running, total, ok, failed, startedAt }
  const running = !!sweep?.running
  const inFlight = useRef(false)

  const load = async () => {
    if (inFlight.current) return
    inFlight.current = true
    try {
      const { data } = await adminCityGraphsList()
      if (Array.isArray(data?.items)) setCities(data.items)
      else if (Array.isArray(data)) setCities(data)
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }

  const wasRunning = useRef(false)
  const loadSweep = async () => {
    let next
    try { next = await get('/api/admin/city-graphs/cron/status', {}, { timeout: 10000, once: true }) } catch { return }
    setSweep(next)
    if (wasRunning.current && !next.running) {
      const ok = next.ok?.length ?? 0
      const failed = next.failed?.length ?? 0
      if (failed > 0) notice.warning(`Sweep done: ${ok} ok, ${failed} failed`)
      else notice.success(`Sweep done: ${ok} cities refreshed`)
      load()
    }
    wasRunning.current = !!next.running
  }

  useEffect(() => { load(); loadSweep() }, [])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return
    const t = setInterval(loadSweep, SWEEP_POLL_MS)
    return () => clearInterval(t)
  }, [running])   // eslint-disable-line react-hooks/exhaustive-deps

  const fire = async () => {
    setStarting(true)
    const { error } = await adminCityGraphsCronTrigger()
    setStarting(false)
    if (error) notice.error(`City-graphs sweep failed: ${error}`)
    else notice.success('Sweep started. It keeps running if you leave this page.')
    loadSweep()
  }

  const total = cities.length
  const staleCount = cities.filter((c) => {
    if (!c.updated_at && !c.fetched_at) return true
    const age = Date.now() - new Date(c.updated_at || c.fetched_at).getTime()
    return age > 30 * 86400000
  }).length
  const emptyCount = cities.filter((c) => !c.node_count).length
  const done = (sweep?.ok?.length ?? 0) + (sweep?.failed?.length ?? 0)

  return (
    <div className="rounded-lg border border-line bg-bg/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <GlobalOutlined className="text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
              City-graphs sweep
            </h2>
            <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
              staleCount === 0
                ? 'border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
                : 'border-amber-500/40 bg-amber-500/10 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]'
            }`}>
              {staleCount === 0 ? 'all fresh' : `${staleCount} stale`}
            </span>
          </div>
          <p className="text-xs text-ink-2">
            Overpass sweep of {total ? `all ${total}` : 'all'} catalogue cities, one at a time (tens of minutes). Refreshes graphs + place labels. Cron runs <span className="font-mono text-ink-2">03:15 UTC on the 1st</span> (~<span className="font-mono text-ink-2">08:45 IST</span>). Multi-mirror fallback handles Overpass 5xx.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted inline-flex items-center gap-1"
          >
            <ReloadOutlined /> Refresh
          </button>
          <button
            onClick={fire}
            disabled={starting || running}
            className="text-xs font-semibold px-4 py-2 rounded-full border border-cyan-500/50 bg-gradient-to-r from-cyan-500/20 to-sky-500/20 hover:from-cyan-500/30 hover:to-sky-500/30 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <ThunderboltOutlined />
            {running ? `Sweeping… ${done}/${sweep.total}` : starting ? 'Starting…' : 'Run sweep now'}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-ink-3 py-4 text-center">Loading city cache…</p>
      ) : total === 0 ? (
        <p className="text-xs text-ink-3 py-4 text-center">
          No cities cached yet — hit <span className="font-mono text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">Run sweep now</span>.
        </p>
      ) : (
        <div className="overflow-x-auto show-scrollbar rounded-md border border-line">
          <table className="w-full text-[11px] font-mono">
            <thead className="bg-surface-1/40 text-ink-3 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="text-left px-3 py-1.5">City</th>
                <th className="text-right px-3 py-1.5">Nodes</th>
                <th className="text-right px-3 py-1.5">Edges</th>
                <th className="text-right px-3 py-1.5">Size</th>
                <th className="text-right px-3 py-1.5">Updated</th>
              </tr>
            </thead>
            <tbody>
              {cities.map((c) => {
                const age = c.updated_at || c.fetched_at
                const days = age ? Math.round((Date.now() - new Date(age).getTime()) / 86400000) : Infinity
                const stale = days > 30
                return (
                  <tr key={c.slug} className="border-t border-line">
                    <td className="px-3 py-1.5 text-ink-2 capitalize">
                      {c.name || c.slug}
                    </td>
                    <td className="px-3 py-1.5 text-right text-ink-2 tabular-nums">
                      {(c.node_count || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-1.5 text-right text-ink-2 tabular-nums">
                      {(c.edge_count || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-1.5 text-right text-ink-3 tabular-nums">
                      {fmtBytes(c.kb ?? (c.bytes ? c.bytes / 1024 : null))}
                    </td>
                    <td className={`px-3 py-1.5 text-right tabular-nums ${stale ? 'text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
                      {fmtWhen(age)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {emptyCount > 0 && (
        <p className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] mt-2 font-mono">
          {emptyCount} {emptyCount === 1 ? 'city' : 'cities'} in the catalog {emptyCount === 1 ? 'is' : 'are'} empty — sweep will populate.
        </p>
      )}
    </div>
  )
}
