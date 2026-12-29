import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from 'antd'
import { DeleteOutlined, DownloadOutlined, ReloadOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { cancelCinemaRender, deleteCinemaRender, getCinemaDiskStats, listCinemaRenders } from '../../api/ai'
import { notice } from '../../lib/notice'
import { pollBeside, sseSupported, watchJobEvents } from '../../lib/jobWatcher'
import { SelectCheckbox } from '../StudioLibrary'
import { NearVideo } from '../ui'
import { Arrive, Roll } from '../redesign/motion'

// CinemaDiskStatsBanner — pulls /api/cinema/disk-stats and renders a
// thin header strip above the library showing how much disk Cinema is
// using IN TOTAL, separate from the rest of the BE's storage. Per the
// user's ask: "tell me total space used for cinema specifically so I
// know". Stat is computed from combined_videos.fileSize joined against
// cinema_renders.combineJobId, so it only counts Cinema-driven combines
// (ad-hoc Build-tab combines are excluded).
// ── ActiveRendersPanel ────────────────────────────────────────────
// "Manage Cinema" — lists every cinema_render that's NOT completed
// (queued, processing, rendering, combining, failed, cancelled) with
// per-row Cancel (stop the chain) and Purge (delete the render row)
// buttons. Lets the user kill a runaway render that's tying up the
// 5090 — important on Hunyuan where a single shot can crash Windows
// via TDR if VRAM tops out.
//
// Polls every 4s when there's anything active, every 20s when only
// failed/cancelled rows remain. Auto-hides when there's nothing to
// manage (so the card doesn't clutter a clean library view).
export function ActiveRendersPanel({ refreshKey, onChanged }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(null)   // renderId mid-action
  const navigate = useNavigate()

  const ACTIVE_STATES = ['queued', 'processing', 'rendering', 'combining', 'extracting', 'uploading']
  const TERMINAL_BAD  = ['failed', 'cancelled']

  // Consecutive refresh failures — one friendly message at 5 instead of
  // failing silently forever; resets on the next successful refresh.
  const failsRef = useRef(0)
  const firstLoadRef = useRef(true)

  const load = async () => {
    if (firstLoadRef.current) setLoading(true)
    // Pull a page big enough for the worst-case "user spammed Render"
    // case. 50 is plenty.
    const { data, error: err } = await listCinemaRenders({ page: 1, pageSize: 50 })
    if (err) {
      failsRef.current += 1
      if (failsRef.current === 5) notice.error("Can't reach the server — retrying in the background.")
      setLoading(false)
      return
    }
    failsRef.current = 0
    const items = Array.isArray(data?.items) ? data.items : []
    // Show only rows the user can act on — completed renders live in
    // the library below, not in the manage panel.
    const filtered = items.filter(r =>
      ACTIVE_STATES.includes(r.status) || TERMINAL_BAD.includes(r.status)
    )
    setRows(filtered)
    firstLoadRef.current = false
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey])

  // When SSE is available we also subscribe to each live render's event
  // stream and reload (debounced) on every event — the fast interval can
  // relax from 4s → 20s; it stays only as a safety net.
  useEffect(() => {
    const live = rows.filter(r => ACTIVE_STATES.includes(r.status))
    const anyLive = live.length > 0
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(load, 300)
    }
    const subs = (anyLive && sseSupported())
      ? live.map(r => watchJobEvents(r.renderId, ping)).filter(Boolean)
      : []
    const stopPoll = pollBeside(subs, load, anyLive ? 4000 : 20000, 20000)
    return () => {
      stopPoll()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.map(r => `${r.renderId}:${r.status}`).join(',')])

  if (rows.length === 0) return null

  const onCancel = (row) => {
    Modal.confirm({
      title: `Cancel render ${row.renderId.slice(-10)}?`,
      content: (
        <div className="text-xs space-y-2">
          <p>Marks the render as cancelled, drops any queued shot jobs, and tells the chain to stop. The shot the GPU is CURRENTLY rendering will finish on its own — we can't kill ComfyUI mid-shot — but no new shots will be queued.</p>
          <p className="text-fg-muted">After cancel, you can hit <span className="text-accent">Resume</span> on the render page to keep going from the last completed shot.</p>
        </div>
      ),
      okText: 'Cancel render', cancelText: 'Back',
      okType: 'danger', okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        setActing(row.renderId)
        const { data, error: err } = await cancelCinemaRender(row.renderId)
        setActing(null)
        if (err) { notice.error(`Cancel failed: ${err}`); return }
        notice.success(`Cancelled · ${data?.cancelledShotJobs?.length || 0} pending shot jobs dropped`)
        load()
        onChanged?.()
      },
    })
  }

  const onPurge = (row) => {
    Modal.confirm({
      title: `Purge render ${row.renderId.slice(-10)}?`,
      content: (
        <div className="text-xs space-y-2">
          <p>Deletes the render row entirely. The parent Cinema project + its planned shots stay; only this render attempt is removed.</p>
          <p className="text-fg-muted">Use Cancel first if the render is still active — Purge alone doesn't stop the chain.</p>
        </div>
      ),
      okText: 'Purge', cancelText: 'Back',
      okType: 'danger', okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        setActing(row.renderId)
        const { error: err } = await deleteCinemaRender(row.renderId)
        setActing(null)
        if (err) { notice.error(`Purge failed: ${err}`); return }
        notice.success('Render purged.')
        load()
        onChanged?.()
      },
    })
  }

  const statusTone = (s) =>
    s === 'failed' || s === 'cancelled' ? 'bg-rose-500/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border-rose-500/40'
    : s === 'processing' || s === 'rendering' ? 'bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-cyan-500/40 animate-pulse'
    : s === 'combining' || s === 'extracting' || s === 'uploading' ? 'bg-fuchsia-500/15 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] border-fuchsia-500/40'
    : 'bg-amber-500/15 text-accent border-amber-500/40'

  return (
    <div className="luxe-card p-4 mb-3 border-amber-500/30">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent">Manage Cinema · {rows.length} render{rows.length === 1 ? '' : 's'}</p>
          <p className="text-[11px] text-fg-muted mt-0.5">
            Running, failed and cancelled renders. Cancel lets the current shot finish and queues no more. Purge deletes the render.
          </p>
        </div>
        <button onClick={load} disabled={loading}
          className="text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted inline-flex items-center gap-1">
          <ReloadOutlined /> Refresh
        </button>
      </div>

      <Arrive watch={rows.map((r) => r.renderId).join()}>
      <ul className="space-y-2">
        {rows.map((r) => {
          const completed = r.shotJobIds?.filter(Boolean).length || 0
          const total     = r.shotCount || 0
          return (
            <li key={r.renderId} className="rounded-lg border border-line bg-surface-elevated p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span key={r.status} className={`mo-pop text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusTone(r.status)}`}>
                      {r.status}
                    </span>
                    <span className="text-[10px] font-mono text-ink-3">
                      shot {Math.min(completed, total) || 0}/{total}
                    </span>
                    {r.phase && (
                      <span className="text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
                        · phase {r.phase}
                      </span>
                    )}
                    {r.provider && (
                      <span className="text-[10px] font-mono text-fg-muted">
                        · {r.provider}{r.beastModel ? ` · ${r.beastModel}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-ink-2 truncate" title={r.renderId}>
                    render <span className="text-ink-1">{r.renderId}</span>
                  </p>
                  {r.error && (
                    <p className="text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mt-1 break-words">{r.error}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button onClick={() => navigate(`/ai/video/cinema/render/${r.renderId}`)}
                    className="text-[10px] font-semibold px-2 py-1 rounded border border-cyan-400/40 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] hover:bg-cyan-500/10">
                    Open
                  </button>
                  {ACTIVE_STATES.includes(r.status) && (
                    <button onClick={() => onCancel(r)} disabled={acting === r.renderId}
                      className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-500/40 text-accent hover:bg-amber-500/10 disabled:opacity-40">
                      Cancel
                    </button>
                  )}
                  <button onClick={() => onPurge(r)} disabled={acting === r.renderId}
                    className="text-[10px] font-semibold px-2 py-1 rounded border border-rose-500/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/10 disabled:opacity-40 inline-flex items-center gap-1">
                    <DeleteOutlined /> Purge
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      </Arrive>
    </div>
  )
}

export function CinemaDiskStatsBanner({ refreshKey }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    let cancelled = false
    getCinemaDiskStats().then(({ data }) => { if (!cancelled) setStats(data || null) })
    return () => { cancelled = true }
  }, [refreshKey])
  if (!stats) return null
  const total = stats.total || { count: 0, bytes: 0 }
  const fmt = (n) => {
    if (!n) return '0 MB'
    const mb = n / (1024 * 1024)
    return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`
  }
  return (
    <div className="luxe-card p-3 mb-3 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-accent">Cinema disk usage</p>
        <p className="text-sm text-ink-1 mt-1 tabular-nums">
          <span className="font-mono text-accent"><Roll value={total.count.toLocaleString()} /></span> finished film{total.count === 1 ? '' : 's'} ·{' '}
          <span className="font-mono text-accent"><Roll value={fmt(total.bytes)} /></span> on disk
        </p>
      </div>
      <p className="text-[10px] text-ink-3 font-mono max-w-md text-right">
        Finished Cinema films only. Videos stitched in the Combine tab aren't counted.
      </p>
    </div>
  )
}


export function CinemaCard({ item, selectMode, checked, onToggleSelect, onDelete }) {
  const navigate = useNavigate()
  const handleClick = (e) => {
    if (selectMode) { e.preventDefault(); onToggleSelect?.(); return }
    // Anywhere else on the card → open the project detail page so the user
    // sees the master prompt + planned shots + render buttons in one shot.
    if (e.target.closest('button') || e.target.closest('a')) return
    navigate(`/ai/video/cinema/${encodeURIComponent(item.projectId)}`)
  }
  // Resolve the final mp4 download URL. `outputUrl` is patched onto the
  // cinema_projects row by the BE orchestrator on combine-success
  // (`/api/combine/file/<combineId>`). Prepend VITE_BE_URL so the FE
  // doesn't try to fetch from its own domain.
  const beBase = import.meta.env.VITE_BE_URL || ''
  const downloadHref = item.outputUrl
    ? (item.outputUrl.startsWith('http') ? item.outputUrl : `${beBase}${item.outputUrl}`)
    : null
  return (
    <div onClick={handleClick}
      className={`group relative rounded-lg overflow-hidden border transition-colors bg-surface-1/40 cursor-pointer ${
        checked
          ? 'border-amber-400 ring-2 ring-amber-400/40'
          : 'border-line hover:border-amber-400/50'
      }`}>
      {/* Video preview thumb (Cloudinary-style) — completed cinemas
          inline-stream the combined mp4 right in the card. Click to
          play; muted + preload="metadata" so the grid stays cheap on
          first paint. Falls back to a flat gradient for non-completed
          rows so the card height stays consistent across statuses. */}
      {item.status === 'completed' && downloadHref ? (
        <NearVideo
          src={downloadHref}
          className="w-full aspect-video object-cover bg-bg"
          muted
          playsInline
          preload="metadata"
          controls
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <div className="w-full aspect-video bg-gradient-to-br from-amber-500/10 to-fuchsia-500/10 flex items-center justify-center">
          <VideoCameraOutlined className="text-3xl text-accent" />
        </div>
      )}

      <div className="p-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-2">
          <VideoCameraOutlined className="text-accent" />
          <span className="text-[10px] uppercase tracking-wider text-ink-3 font-mono">
            {item.shotCount} shots · {item.aspectRatio}
          </span>
          <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${
            item.status === 'completed' ? 'bg-emerald-500/20 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
            : item.status === 'failed' ? 'bg-rose-500/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
            : 'bg-amber-500/20 text-accent'
          }`}>{item.status}</span>
        </div>
        <p className="text-[11px] text-ink-2 line-clamp-3 leading-snug" title={item.masterPrompt}>{item.masterPrompt}</p>

        {/* Download chip — only on completed renders. Stop-prop so
            clicking it doesn't fire the card's navigate handler. */}
        {downloadHref && item.status === 'completed' && !selectMode && (
          <a href={downloadHref}
            onClick={(e) => e.stopPropagation()}
            className="mt-2 inline-flex items-center justify-center gap-1 w-full max-md:min-h-[44px] text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] hover:bg-emerald-500/20 transition-colors">
            <DownloadOutlined /> Download mp4
          </a>
        )}
      </div>

      {selectMode && <SelectCheckbox checked={checked} onToggle={onToggleSelect} />}
      {!selectMode && onDelete && (
        // Always visible (was hover-only). Touch users couldn't find it
        // before; the new contract is "delete is one tap away".
        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete() }}
          title="Delete this Cinema project"
          aria-label="Delete this Cinema project"
          className="absolute top-1.5 right-1.5 w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/30 hover:text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] transition-colors">
          <DeleteOutlined className="text-xs" />
        </button>
      )}
    </div>
  )
}
