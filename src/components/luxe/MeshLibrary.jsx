// MeshLibrary — paginated grid of every mesh-generation job on the
// account. Mirrors VideoCombiner's Library tab: antd Pagination with
// pageSizeOptions + custom-up-to-1000 InputNumber, status filter chips,
// per-row card with thumbnail (reference image if present), prompt,
// engine + params, download button for the generated GLB, and a click
// to expand the full param set.
//
// Live jobs (queued + processing) show inline alongside completed
// rows — clicking a processing card opens the inputs panel inline so
// the user can see exactly what's being generated. Refresh ticks every
// 2s when any job is in flight, slows to 15s otherwise.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Pagination, InputNumber, Progress, Tag } from 'antd'
import { notice } from '../../lib/notice'
import { sseSupported, watchJobEvents, pollBeside } from '../../lib/jobWatcher'
import {
  DownloadOutlined, DeleteOutlined, ReloadOutlined,
  CheckOutlined, EyeOutlined,
} from '@ant-design/icons'
import { listMeshJobs, deleteMeshJob } from '../../api/ai'
import notify from '../../utils/notify'
import useQueryState from '../../hooks/useQueryState'
import { saveFile } from '../../lib/saveFile'
import { resolveGlbUrl } from './MeshViewerCanvas'
import { Arrive, Roll } from '../redesign/motion'

const PAGE_SIZE_OPTIONS = ['10', '20', '30', '50', '100']
const DEFAULT_PAGE_SIZE = 20
const STATUSES = ['all', 'queued', 'processing', 'completed', 'failed']

function fmtBytes(n) {
  if (!n) return '—'
  const mb = n / (1024 * 1024)
  return mb < 1 ? `${(n / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
}

function PageSizeStrip({ pageSize, setPageSize }) {
  const [draft, setDraft] = useState(pageSize)
  useEffect(() => { setDraft(pageSize) }, [pageSize])
  const apply = () => {
    const n = Math.max(1, Math.min(1000, parseInt(draft, 10) || pageSize))
    setPageSize(n)
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-[10px] uppercase tracking-wider text-ink-3">Custom</span>
      <InputNumber size="small" min={1} max={1000} value={draft}
        onChange={setDraft} onPressEnter={apply}
        style={{ width: 80 }} />
      <button onClick={apply}
        className="max-sm:min-h-[44px] text-[10px] px-2 py-1 rounded border border-gray-700 hover:border-gray-500 text-ink-2 inline-flex items-center">
        <CheckOutlined />
      </button>
    </span>
  )
}

function StatusTag({ status }) {
  const map = {
    queued:     { color: 'default',    label: 'Queued' },
    processing: { color: 'processing', label: 'Working' },
    completed:  { color: 'success',    label: 'Ready' },
    failed:     { color: 'error',      label: 'Failed' },
  }
  const meta = map[status] || { color: 'default', label: status || '—' }
  return <Tag key={status} color={meta.color} className="mo-pop !text-[10px] !uppercase !tracking-wider !m-0">{meta.label}</Tag>
}

// Single library card. Click toggles the inputs panel so the user can
// see every param + the reference image that drove this generation.
function MeshCard({ row, onView, onDelete }) {
  const [open, setOpen] = useState(false)
  const isLive = row.status === 'queued' || row.status === 'processing'
  return (
    <li className="rounded-lg border border-line bg-surface-1/40 overflow-hidden">
      <div className="flex flex-col sm:flex-row gap-3 p-3">
        {/* Thumbnail — reference image if provided, otherwise a neutral
            placeholder so the row height stays consistent. */}
        <div className="shrink-0 w-full sm:w-32 aspect-square rounded-md overflow-hidden border border-line bg-bg/80 grid place-items-center">
          {row.imageUrl ? (
            <img src={row.imageUrl} alt="Reference"
              className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none' }} />
          ) : (
            <span className="text-[10px] font-mono text-ink-3">no ref image</span>
          )}
        </div>
        {/* Body */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-wider text-accent">
              {row.model}
            </span>
            <StatusTag status={row.status} />
          </div>
          <p className="text-xs text-ink-1 leading-snug break-words line-clamp-2">
            {row.prompt}
          </p>
          {isLive && (
            <Progress percent={row.progress || 0} size="small" showInfo={false}
              strokeColor="#fbbf24" trailColor="#1f2937"
              className="!mt-2 !mb-0" />
          )}
          {row.error && (
            <p className="mt-1.5 text-[10px] font-mono text-rose-brand break-words">{row.error}</p>
          )}
          {/* Param chip row — only render the params that exist on the row */}
          <div className="mt-2 flex flex-wrap items-center gap-1 text-[10px] font-mono">
            {row.steps != null && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">steps {row.steps}</span>
            )}
            {row.meshQuality != null && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">mesh {row.meshQuality}</span>
            )}
            {row.textureQuality != null && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">tex {row.textureQuality}</span>
            )}
            {row.textureResolution && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">{row.textureResolution}px</span>
            )}
            {row.polygonTarget && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">{(row.polygonTarget / 1000).toFixed(0)}k tris</span>
            )}
            {row.seed != null && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">seed {row.seed}</span>
            )}
            {row.bytes != null && (
              <span className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">{fmtBytes(row.bytes)}</span>
            )}
          </div>
          {/* Actions */}
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            {row.glbUrl && (
              <>
                <button onClick={() => onView?.(row)}
                  className="max-sm:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 inline-flex items-center gap-1">
                  <EyeOutlined /> Open in viewer
                </button>
                <button onClick={() => saveFile(resolveGlbUrl(row.glbUrl), `${row.model}-${row.jobId}.glb`)}
                  className="max-sm:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded border border-emerald-500/40 bg-emerald-500/10 text-ink-1 hover:bg-emerald-500/20 inline-flex items-center gap-1">
                  <DownloadOutlined /> GLB
                </button>
              </>
            )}
            <button onClick={() => setOpen(o => !o)}
              className="max-sm:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded border border-gray-700 hover:border-gray-500 text-ink-2">
              {open ? 'Hide inputs' : 'Inputs'}
            </button>
            <button onClick={() => onDelete?.(row)} aria-label="Delete" title="Delete"
              className="max-sm:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-rose-brand hover:bg-rose-500/20 inline-flex items-center gap-1">
              <DeleteOutlined />
            </button>
          </div>
        </div>
      </div>
      {/* Full inputs panel — appears below when the row is expanded.
          Live progress message included so a processing card answers
          "what's happening right now" without an extra modal hop. */}
      {open && (
        <div className="mo-unfold border-t border-line bg-bg/40 px-3 py-2 text-[11px] font-mono space-y-1">
          <div><span className="text-ink-3">jobId · </span>{row.jobId}</div>
          <div><span className="text-ink-3">created · </span>{row.createdAt}</div>
          {row.completedAt && (
            <div><span className="text-ink-3">completed · </span>{row.completedAt}</div>
          )}
          {row.guidance != null && (
            <div><span className="text-ink-3">guidance · </span>{row.guidance}</div>
          )}
          {row.negativePrompt && (
            <div><span className="text-ink-3">negative · </span>{row.negativePrompt}</div>
          )}
          {isLive && row.progressMessage && (
            <div><span className="text-ink-3">step · </span>{row.progressMessage}</div>
          )}
          {row.imageUrl && (
            <div className="break-all"><span className="text-ink-3">imageUrl · </span>{row.imageUrl}</div>
          )}
          {row.glbUrl && (
            <div className="break-all"><span className="text-ink-3">glbUrl · </span>{row.glbUrl}</div>
          )}
        </div>
      )}
    </li>
  )
}

export default function MeshLibrary({ onPickRow, refreshKey = 0 }) {
  const [items, setItems]       = useState([])
  const [total, setTotal]       = useState(0)
  // Pagination + status filter mirrored to URL so refresh keeps the
  // user on the same page of the library (e.g. "page 3 of failed jobs").
  // Prefixed keys (libPage / libPageSize / libStatus) avoid collisions
  // with parent state on the same route (Dragon3D's `tab`, etc.).
  const [page, setPage]         = useQueryState('libPage',     1, { parse: Number })
  const [pageSize, setPageSize] = useQueryState('libPageSize', DEFAULT_PAGE_SIZE, { parse: Number })
  const [statusFilter, setStatusFilter] = useQueryState('libStatus', 'all', {
    allowed: ['all', 'queued', 'processing', 'completed', 'failed'],
  })
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')
  // Which list is on screen: the old one dims while another one is fetched.
  const query = `${statusFilter} ${page} ${pageSize}`
  const [shown, setShown]       = useState(query)
  // Consecutive refresh failures — one friendly message at 5 instead of
  // failing silently forever; resets on the next successful refresh.
  const failsRef = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error: err } = await listMeshJobs({ status: statusFilter, page, pageSize })
    setLoading(false)
    setError(err || '')
    if (err) {
      failsRef.current += 1
      if (failsRef.current === 5) notice.error("Can't reach the server — retrying in the background.")
    } else {
      failsRef.current = 0
      setItems(Array.isArray(data?.items) ? data.items : [])
      setTotal(Number(data?.total || 0))
      setShown(`${statusFilter} ${page} ${pageSize}`)
      // Deleting the last row of the last page leaves an empty page behind.
      if (data?.total > 0 && !data.items?.length && page > 1) setPage(Math.ceil(data.total / pageSize))
    }
  }, [statusFilter, page, pageSize])

  useEffect(() => { load() }, [load, refreshKey])

  // Auto-poll: fast when anything's in flight, slower otherwise. This
  // way the library acts as the live-jobs feed too — no separate panel.
  // When SSE is available we also subscribe to each in-flight job's event
  // stream and refresh (debounced) on every event — so the fast interval
  // can relax from 2s → 15s; it stays only as a safety net.
  useEffect(() => {
    const live = items.filter(r => r.status === 'queued' || r.status === 'processing')
    const anyLive = live.length > 0
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(load, 300)
    }
    const subs = (anyLive && sseSupported())
      ? live.map(r => watchJobEvents(r.jobId, ping)).filter(Boolean)
      : []
    const stopPolling = pollBeside(subs, load, anyLive ? 2000 : 15000, 15000)
    return () => {
      stopPolling()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
  }, [items, load])

  const requestDelete = (row) => {
    Modal.confirm({
      title: `Delete this mesh job?`,
      content: row.prompt,
      okText: 'Delete', okType: 'danger', okButtonProps: { danger: true },
      cancelText: 'Keep', autoFocusButton: 'cancel', centered: true,
      onOk: async () => {
        const { error } = await deleteMeshJob(row.jobId)
        if (error) { notice.error(error); return }
        notify.success('Deleted')
        load()
      },
    })
  }

  return (
    <div className="luxe-card p-4 sm:p-5">
      {/* Header — title + status filter chips + refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-ink-1">
            Mesh library
          </h3>
          <span className="text-[10px] text-ink-3 font-mono">
            <Roll quiet value={total.toLocaleString()} /> job{total === 1 ? '' : 's'}
          </span>
        </div>
        <div data-mo-tabs="frame" className="flex items-center gap-1 flex-wrap">
          {STATUSES.map(s => (
            <button key={s} aria-pressed={statusFilter === s}
              onClick={() => { setStatusFilter(s); setPage(1) }}
              className={`max-sm:min-h-[44px] text-[10px] px-2 py-1 rounded-md border transition-colors ${
                statusFilter === s
                  ? 'border-amber-400/60 bg-amber-500/12 text-accent'
                  : 'border-line text-ink-2 hover:border-gray-700'
              }`}>
              {s}
            </button>
          ))}
          <button onClick={load}
            className="max-sm:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded-md border border-line hover:border-gray-700 text-ink-2 inline-flex items-center gap-1">
            <ReloadOutlined /> Refresh
          </button>
        </div>
      </div>

      {loading && !items.length && <p className="text-xs text-ink-3">Loading…</p>}
      {!loading && !items.length && error && (
        <p role="alert" className="mo-rise text-xs text-accent-rose py-10 text-center">
          Couldn't load the library: {error}. Retrying in the background.
        </p>
      )}
      {!loading && !items.length && !error && (
        <p className="mo-rise text-xs text-ink-3 py-10 text-center">
          No mesh jobs{statusFilter !== 'all' ? ` with status "${statusFilter}"` : ''} yet.
        </p>
      )}

      <Arrive how="photo" watch={items.map(r => r.jobId).join()}>
      <ul data-mo-wait={(loading && shown !== query) || undefined} className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {items.map(row => (
          <MeshCard key={row.jobId}
            row={row}
            onView={onPickRow}
            onDelete={requestDelete} />
        ))}
      </ul>
      </Arrive>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-line">
        <Pagination
          current={page}
          pageSize={pageSize}
          total={total}
          showSizeChanger
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          size="small"
          showQuickJumper
          showTotal={(t, [a, b]) => `${a}-${b} of ${t.toLocaleString()}`}
          onChange={(p, s) => { setPage(p); if (s !== pageSize) setPageSize(s) }}
          onShowSizeChange={(_p, s) => { setPageSize(s); setPage(1) }}
        />
        <PageSizeStrip pageSize={pageSize} setPageSize={(n) => { setPageSize(n); setPage(1) }} />
      </div>
    </div>
  )
}
