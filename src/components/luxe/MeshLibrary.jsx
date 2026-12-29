// MeshLibrary — grid of every mesh-generation job on the account, filled
// while scrolling. Mirrors VideoCombiner's Library tab: status filter chips,
// per-row card with thumbnail (reference image, else a drawn mesh), prompt,
// engine + params, download button for the generated GLB, and a click
// to expand the full param set.
//
// Live jobs (queued + processing) show inline alongside completed
// rows — clicking a processing card opens the inputs panel inline so
// the user can see exactly what's being generated. Refresh ticks every
// 2s when any job is in flight, slows to 15s otherwise.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Tag } from 'antd'
import { notice } from '../../lib/notice'
import { sseSupported, watchJobEvents, pollBeside } from '../../lib/jobWatcher'
import {
  DownloadOutlined, DeleteOutlined, ReloadOutlined, EyeOutlined,
} from '@ant-design/icons'
import { listMeshJobs, deleteMeshJob } from '../../api/ai'
import notify from '../../utils/notify'
import useQueryState from '../../hooks/useQueryState'
import { saveFile } from '../../lib/saveFile'
import { progressOf } from '../../lib/jobProgress'
import { resolveGlbUrl } from './MeshViewerCanvas'
import CategoryRail from '../redesign/ui/CategoryRail'
import { CountLine } from '../redesign/ui/CountRoll'
import { Fill } from '../redesign/motion'
import { AutoLoad, Bone, useAutoLoad } from '../ui'

const PAGE_SIZE = 20
const isLiveRow = (r) => r.status === 'queued' || r.status === 'processing'
const STATUSES = [
  { key: 'all', label: 'All' },
  { key: 'queued', label: 'Queued' },
  { key: 'processing', label: 'Processing', hue: 'var(--cat-eng)' },
  { key: 'completed', label: 'Completed' },
  { key: 'failed', label: 'Failed', hue: 'var(--rose)' },
]

function fmtBytes(n) {
  if (!n) return '—'
  const mb = n / (1024 * 1024)
  return mb < 1 ? `${(n / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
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

// Stands in for the reference picture of a mesh that was made from words.
const MeshMark = ({ className }) => (
  <svg viewBox="0 0 48 48" aria-hidden className={`h-14 w-14 sm:h-16 sm:w-16 ${className}`}
    fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
    <path d="M24 4 41.3 14v20L24 44 6.7 34V14Z" />
    <path d="M24 14.5 33.2 30.5H14.8Z" fill="currentColor" fillOpacity="0.12" />
    <path d="M24 4v10.5M6.7 14 24 14.5 41.3 14M6.7 14l8.1 16.5L6.7 34M41.3 14l-8.1 16.5 8.1 3.5M14.8 30.5 24 44l9.2-13.5" strokeOpacity="0.6" />
  </svg>
)

// Single library card. Click toggles the inputs panel so the user can
// see every param + the reference image that drove this generation.
function MeshCard({ row, onView, onDelete }) {
  const [open, setOpen] = useState(false)
  const [noPicture, setNoPicture] = useState(!row.imageUrl)
  const isLive = isLiveRow(row)
  const { pct, step } = row.status === 'processing' ? progressOf(row) : { pct: null, step: '' }
  return (
    <li className="rounded-lg border border-line bg-surface-1/40 overflow-hidden">
      <div className="flex flex-col sm:flex-row gap-3 p-3">
        {/* Thumbnail — reference image if provided, otherwise a drawn mesh,
            in a low box on phones. A light passes over it while the job runs. */}
        <div className={`shrink-0 w-full sm:w-32 sm:aspect-square sm:self-start rounded-md overflow-hidden border border-line bg-bg/80 grid place-items-center ${
          noPicture ? 'aspect-[3/1]' : 'aspect-square'} ${isLive ? 'mo-sweep' : ''}`}>
          {noPicture ? (
            <MeshMark className={row.status === 'failed' ? 'text-rose-brand' : row.status === 'queued' ? 'text-ink-3' : 'text-accent'} />
          ) : (
            <img src={row.imageUrl} alt="Reference"
              className="w-full h-full object-cover"
              onError={() => setNoPicture(true)} />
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
          <p className="text-xs text-ink-1 leading-snug break-words line-clamp-2" title={row.prompt}>
            {row.prompt}
          </p>
          {pct != null && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"><Fill pct={pct} className="bg-accent" /></div>
          )}
          {isLive && (
            <p className="mt-1.5 text-xs text-ink-2 break-words line-clamp-2">
              {row.status === 'queued' ? 'Waiting for its turn' : [pct != null && `${pct}%`, step || row.progressMessage].filter(Boolean).join(' · ') || 'Working on it'}
            </p>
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
  // Status filter mirrored to URL so refresh keeps it. The prefix (libStatus)
  // avoids collisions with parent state on the same route (Dragon3D's `tab`, etc.).
  const [statusFilter, setStatusFilter] = useQueryState('libStatus', 'all', {
    allowed: ['all', 'queued', 'processing', 'completed', 'failed'],
  })
  // Consecutive refresh failures — one friendly message at 5 instead of
  // failing silently forever; resets on the next successful refresh.
  const failsRef = useRef(0)
  const feed = useAutoLoad({
    key: statusFilter, id: (r) => r.jobId, size: PAGE_SIZE, live: isLiveRow, maxSize: 1000, again: refreshKey,
    load: async ({ page, limit }) => {
      const { data, error } = await listMeshJobs({ status: statusFilter, page, pageSize: limit })
      failsRef.current = error ? failsRef.current + 1 : 0
      if (failsRef.current === 5) notice.error("Can't reach the server — retrying in the background.")
      return error ? { error } : { items: Array.isArray(data?.items) ? data.items : [], total: Number(data?.total || 0) }
    },
  })
  const { items, refresh } = feed
  const total = feed.total ?? 0
  const load = useCallback(() => refresh({ quiet: true }), [refresh])

  // Auto-poll: fast when anything's in flight, slower otherwise. This
  // way the library acts as the live-jobs feed too — no separate panel.
  // When SSE is available we also subscribe to each in-flight job's event
  // stream and refresh (debounced) on every event — so the fast interval
  // can relax from 2s → 15s; it stays only as a safety net.
  useEffect(() => {
    const live = items.filter(isLiveRow)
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
        feed.remove(row.jobId)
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
          <CountLine count={total} unit={['job', 'jobs']} />
        </div>
        <div className="flex min-w-0 items-center gap-2 flex-wrap">
          <CategoryRail small label="Mesh status" options={STATUSES} value={statusFilter} onChange={(s) => setStatusFilter(s)} />
          <button onClick={() => refresh()}
            className="max-sm:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded-md border border-line hover:border-gray-700 text-ink-2 inline-flex items-center gap-1">
            <ReloadOutlined /> Refresh
          </button>
        </div>
      </div>

      <AutoLoad
        feed={feed} as="ul" how="photo" className="grid grid-cols-1 lg:grid-cols-2 gap-2" first={6} unit={['job', 'jobs']}
        skeleton={
          <div className="flex flex-col gap-3 p-3 sm:flex-row">
            <Bone className="aspect-square w-full shrink-0 sm:w-32" />
            <div className="flex-1 space-y-2"><Bone className="h-3 w-1/4" /><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /><Bone className="h-5 w-1/2" /></div>
          </div>
        }
        empty={
          <p className="mo-rise text-xs text-ink-3 py-10 text-center">
            No mesh jobs{statusFilter !== 'all' ? ` with status "${statusFilter}"` : ''} yet.
          </p>
        }
      >
        {items.map(row => (
          <MeshCard key={row.jobId}
            row={row}
            onView={onPickRow}
            onDelete={requestDelete} />
        ))}
      </AutoLoad>
    </div>
  )
}
