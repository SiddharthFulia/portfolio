// VideoCombiner — multi-mp4 concatenation tab on /ai/video.
//
// Two sub-tabs:
//   • Build   — pick 2-12 clips, see a pre-flight estimate, fire the
//               ffmpeg-concat job, watch the live log tail.
//   • Library — every past combine (vault-aware). Replays
//               status + offers Download / Delete.
//
// Both the source picker and the library fill themselves while scrolling.
//
// Vault inheritance: the BE flags the combined row as vault=1 whenever
// ANY of the source videos was already in the Vault. The Library tab
// here surfaces both public AND vault rows when the FE has vault auth
// (handled server-side via maybeVault).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Progress, Tag, Input, Tabs } from 'antd'
import { notice } from '../../lib/notice'
import { DownloadOutlined, DeleteOutlined, ReloadOutlined, CheckOutlined, LockOutlined, GlobalOutlined, ToolOutlined, BookOutlined, ThunderboltOutlined, RocketOutlined, VideoCameraOutlined } from '@ant-design/icons'
import {
  combineCreate, combineList, combineDelete, combineFileUrl,
  combineUpload,
  listVideos,
} from '../../api/ai'
import useQueryState from '../../hooks/useQueryState'
import { Arrive, Roll, send } from '../redesign/motion'
import { AutoLoad, Bone, NearVideo, useAutoLoad } from '../ui'

const POLL_MS = 1500
const TRACKED_KEY = 'sid-combine-tracked'
const PAGE_SIZE = 20

// Resolve a stored video URL to an absolute one. listVideos() can return
// either fully-qualified Cloudinary URLs (`https://res.cloudinary.com/…`)
// or BE-relative paths (`/api/files/…`) for self-hosted clips. Without
// this prefix, relative URLs resolve against the FE origin and 404 — the
// <video> element silently renders an empty box (the bug the user saw:
// "I can't see the videos"). Mirrors the helper in pages/AIVideo.jsx.
const BE_URL = import.meta.env.VITE_BE_URL || ''
const resolveVideoUrl = (url) => {
  if (!url) return ''
  return url.startsWith('http') ? url : `${BE_URL}${url}`
}
// Build a Cloudinary poster (single-frame JPG) so the picker tile shows
// a thumbnail instead of a black box before hover. No-op for non-
// Cloudinary URLs — `poster={null}` is harmless on <video>.
const thumbFromVideo = (videoUrl) => {
  if (!videoUrl || !/cloudinary\.com\/.+\/video\/upload\//.test(videoUrl)) return null
  return videoUrl
    .replace('/video/upload/', '/video/upload/so_1,w_400,c_fill,q_auto,f_jpg/')
    .replace(/\.(mp4|webm|mov)$/i, '.jpg')
}

const loadTracked = () => {
  try {
    const v = JSON.parse(localStorage.getItem(TRACKED_KEY) || '[]')
    return Array.isArray(v) ? v.slice(-20) : []
  } catch { return [] }
}
const saveTracked = (ids) => {
  try { localStorage.setItem(TRACKED_KEY, JSON.stringify(ids.slice(-20))) } catch {}
}

const fmtBytes = (n) => {
  if (!n) return '—'
  const mb = n / (1024 * 1024)
  return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`
}
const fmtSeconds = (s) => {
  if (s < 60) return `~${s}s`
  const m = Math.floor(s / 60), sec = s % 60
  return `~${m}m ${sec}s`
}

// ── status pill (shared by Build right-rail + Library) ──────────────
function StatusTag({ status }) {
  const map = {
    queued:     { color: 'default',    label: 'Queued' },
    processing: { color: 'processing', label: 'Working', text: '!text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]' },
    completed:  { color: 'success',    label: 'Ready', text: '!text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' },
    failed:     { color: 'error',      label: 'Failed', text: '!text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' },
  }
  const m = map[status] || { color: 'default', label: status || 'Unknown' }
  return <Tag color={m.color} className={`!text-[10px] !uppercase !tracking-wider !m-0 ${m.text || ''}`}>{m.label}</Tag>
}

// ── one combine row card (used by both right-rail and Library tab) ──
function CombineCard({ job, logs, onDelete }) {
  return (
    <li className='rounded-lg border border-line bg-surface-elevated p-3'>
      <div className='flex items-center justify-between mb-1'>
        <span className='text-[10px] uppercase tracking-wider text-fg-muted font-mono'>
          #{job.id} · {job.strategy || job.status}
          {job.vault ? <span className='ml-1.5 text-accent inline-flex items-center gap-0.5'><LockOutlined /> Vault</span> : null}
        </span>
        <StatusTag status={job.status} />
      </div>
      <p className='text-xs text-fg-secondary font-mono truncate'>{job.title || `Combine #${job.id}`}</p>
      {(job.status === 'queued' || job.status === 'processing') && (
        <Progress percent={job.progress || 0} size='small' showInfo={false}
          strokeColor='#fbbf24' railColor='rgb(var(--ink-1-c) / 0.12)'
          className='!mb-0 !mt-2' />
      )}
      {logs?.length > 0 && (job.status === 'queued' || job.status === 'processing') && (
        <div className='mt-2 p-2 rounded bg-surface-overlay border border-line max-h-32 overflow-y-auto'>
          {logs.slice(-5).map((line, i) => (
            <p key={i} className='text-[10px] font-mono text-fg-muted leading-snug truncate'>
              {line.msg || line.message || JSON.stringify(line)}
            </p>
          ))}
        </div>
      )}
      {job.error && (
        <p className='mt-2 text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] break-words'>{job.error}</p>
      )}
      <div className='flex items-center justify-between gap-2 mt-2'>
        <span className='text-[10px] font-mono text-fg-muted'>
          {job.fileSize ? fmtBytes(job.fileSize) : `${job.progress || 0}%`}
        </span>
        <div className='flex items-center gap-1'>
          {job.status === 'completed' && (
            <a href={combineFileUrl(job.id)}
              className='max-md:min-h-[44px] text-[10px] font-semibold px-2 py-1 rounded border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] hover:bg-emerald-500/20 inline-flex items-center gap-1'>
              <DownloadOutlined /> Save
            </a>
          )}
          <button onClick={() => onDelete(job)} aria-label={`Remove combine ${job.id}`}
            className='text-[10px] font-semibold px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/20'>
            <DeleteOutlined />
          </button>
        </div>
      </div>
    </li>
  )
}

// ─────────────────────────────────────────────────────────────────────
// Build tab — the existing flow (picker + selection rail + live jobs).
// ─────────────────────────────────────────────────────────────────────
function BuildTab({
  trackedIds, onQueued, history, logsByJob, onDelete, refreshHistory,
}) {
  // ── library picker ──
  const lib = useAutoLoad({
    key: 'videos', id: (v) => v.videoId, size: PAGE_SIZE,
    load: async ({ page, limit }) => {
      const { data, error } = await listVideos({ page, limit })
      return error ? { error } : { items: data.items, total: data.total }
    },
  })

  // ── selection (ordered) ──
  const [picked, setPicked] = useState([])
  const [manualUrl, setManualUrl] = useState('')
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // ── upload state (local mp4s) ──
  const [uploadPct, setUploadPct] = useState(null)
  const [uploadName, setUploadName] = useState('')
  const fileInputRef = useRef(null)

  // ── combined-library picker (chain combines together) ──
  const [showCombined, setShowCombined] = useState(false)
  const combined = useAutoLoad({
    key: showCombined ? 'completed' : null, size: PAGE_SIZE,
    load: async ({ page, limit }) => {
      const { data, error } = await combineList({ status: 'completed', page, pageSize: limit })
      return error ? { error } : { items: data?.items || [], total: Number(data?.total || 0) }
    },
  })

  // ── selection ops ──
  const toggleSelect = (item) => {
    // When the row has a videoId the BE resolves the source from the DB
    // (so a relative URL is fine to keep around for UI), but for the
    // pasted/external case we want an absolute URL.
    const url = resolveVideoUrl(item.videoUrl || item.outputUrl)
    if (!url && !item.videoId) return
    const exists = picked.find(p => p.videoId === item.videoId)
    if (exists) {
      setPicked(picked.filter(p => p.videoId !== item.videoId))
    } else {
      setPicked([...picked, {
        videoId: item.videoId,
        url,
        title: (item.prompt || item.title || item.videoId).slice(0, 60),
        bytes:    item.bytes || item.fileSize || null,
        duration: item.duration || item.durationSec || null,
      }])
    }
  }
  const move = (idx, dir) => {
    const j = idx + dir
    if (j < 0 || j >= picked.length) return
    const next = [...picked]
    ;[next[idx], next[j]] = [next[j], next[idx]]
    setPicked(next)
  }
  const removeAt = (idx) => setPicked(picked.filter((_, i) => i !== idx))
  const addManual = () => {
    const u = manualUrl.trim()
    if (!u) return
    if (!/^https?:\/\/\S+\.\S+/i.test(u)) { notice.warning('Paste a full link that starts with https://'); return }
    setPicked([...picked, { url: u, title: u.split('/').pop()?.slice(0, 60) || 'pasted clip' }])
    setManualUrl('')
  }

  // ── local mp4 upload — sends multipart to /api/combine/upload,
  // receives an uploadId, and adds an entry to the picked list with
  // that id so the BE can resolve it when /api/combine fires.
  const onPickFile = async (file) => {
    if (!file) return
    if (!/^video\//i.test(file.type) && !/\.mp4$/i.test(file.name)) {
      notice.warning('Only mp4 / video uploads')
      return
    }
    setUploadName(file.name)
    setUploadPct(0)
    const { data, error: err } = await combineUpload(file, { onProgress: setUploadPct })
    setUploadPct(null)
    setUploadName('')
    if (err) { notice.error(`Upload failed: ${err}`); return }
    setPicked(prev => [...prev, {
      uploadId: data.uploadId,
      title: data.name?.slice(0, 60) || `upload-${data.uploadId.slice(0, 6)}`,
      bytes: data.size || null,
    }])
    notice.success('Uploaded — added to selection')
  }
  const onFileInputChange = (e) => {
    const f = e.target.files?.[0]
    onPickFile(f)
    e.target.value = ''     // allow re-uploading the same file
  }
  const onDropFile = (e) => {
    e.preventDefault()
    const f = e.dataTransfer?.files?.[0]
    onPickFile(f)
  }

  const addCombined = (row) => {
    if (picked.find(p => p.combineId === row.id)) {
      notice.info(`Combine #${row.id} is already in your selection`)
      return
    }
    setPicked(prev => [...prev, {
      combineId: row.id,
      title: row.title?.slice(0, 60) || `combine-${row.id}`,
      bytes: row.fileSize || null,
    }])
  }

  // ── submit ──
  const onSubmit = async () => {
    if (picked.length < 2) return notice.warning('Pick at least 2 videos to combine')
    if (picked.length > 12) return notice.warning('Cap is 12 videos per combine')
    setSubmitting(true)
    // Pass through whichever source-shape the row carries. The BE's
    // resolveSource handles videoId / url / combineId / uploadId.
    const sources = picked.map(p => {
      if (p.videoId)   return { videoId: p.videoId,     title: p.title }
      if (p.combineId) return { combineId: p.combineId, title: p.title }
      if (p.uploadId)  return { uploadId: p.uploadId,   title: p.title }
      return { url: p.url, title: p.title }
    })
    const { data, error } = await combineCreate({ sources, title: title.trim() || null })
    setSubmitting(false)
    if (error) { notice.error(error); return }
    onQueued(data.jobId)
    notice.info(`Combine #${data.jobId} queued — ffmpeg working`)
    setPicked([]); setTitle('')
    refreshHistory()
  }

  // ── pre-flight estimate ──
  const estimate = useMemo(() => {
    if (picked.length < 2) return null
    const knownBytes    = picked.filter(p => p.bytes).reduce((s, p) => s + p.bytes, 0)
    const knownDuration = picked.filter(p => p.duration).reduce((s, p) => s + p.duration, 0)
    const knownClips    = picked.filter(p => p.bytes).length
    const avgBytes    = knownClips ? knownBytes    / knownClips : 5 * 1024 * 1024
    const avgDuration = knownClips ? knownDuration / knownClips : 5
    const totalBytes  = knownBytes + avgBytes * (picked.length - knownClips)
    const totalSecs   = knownDuration + avgDuration * (picked.length - knownClips)
    const downloadSecs = totalBytes / (5 * 1024 * 1024)
    const optimisticSecs = Math.ceil(downloadSecs + 5)
    const pessimisticSecs = Math.ceil(downloadSecs + totalSecs)
    return {
      totalBytes, totalSecs, optimisticSecs, pessimisticSecs,
      knownClips, unknownClips: picked.length - knownClips,
    }
  }, [picked])

  const mineHistory = useMemo(
    () => history.filter(j => trackedIds.includes(j.id)),
    [history, trackedIds]
  )

  return (
    <div className='grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5'>
      {/* ── Picker ──────────────────────────────────────────────── */}
      <div className='space-y-4'>
        <div className='luxe-card p-4 sm:p-5'>
          <div className='flex items-center justify-between mb-3 flex-wrap gap-2'>
            <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary'>Library</h3>
            <div className='flex items-center gap-2'>
              <span className='text-[10px] text-fg-muted font-mono'>
                {(lib.total ?? 0).toLocaleString()} videos
              </span>
              <button onClick={() => lib.refresh()}
                className='text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted inline-flex items-center gap-1'>
                <ReloadOutlined /> Refresh
              </button>
            </div>
          </div>

          {/* Its own scroll area: the selection and the other sources stay in reach. */}
          <div className='-m-1 max-h-[60vh] overflow-y-auto p-1' data-lenis-prevent>
          <AutoLoad
            feed={lib} how='photo' unit={['video', 'videos']} first={9} className='grid grid-cols-2 sm:grid-cols-3 gap-3'
            skeleton={<Bone className='aspect-video w-full' />}
            empty={<p className='text-xs text-fg-muted py-6 text-center'>No videos in the library yet — generate some on the Generate tab first.</p>}
          >
            {lib.items.map((item) => {
              const isPicked = !!picked.find(p => p.videoId === item.videoId)
              // listVideos() returns either an absolute Cloudinary URL or a
              // BE-relative path — both need resolving. The poster gives the
              // tile a real thumbnail in its idle state (instead of a black
              // box); hover triggers .play() and mouse-leave pauses + rewinds
              // so the next hover always starts from frame 0. preload stays
              // at 'metadata' so a 30-tile page doesn't drag every clip
              // across the wire on mount.
              const src    = resolveVideoUrl(item.videoUrl)
              const poster = item.thumbnailUrl || thumbFromVideo(src)
              return (
                <button
                  key={item.videoId}
                  type='button'
                  onClick={(e) => { toggleSelect(item); if (!isPicked) send(e.currentTarget, document.getElementById('combine-picked')) }}
                  aria-pressed={isPicked}
                  // the <video> lets clicks through, so the tile drives the preview
                  onMouseEnter={(e) => { e.currentTarget.querySelector('video')?.play().catch(() => {}) }}
                  onMouseLeave={(e) => { const v = e.currentTarget.querySelector('video'); if (v) { v.pause(); v.currentTime = 0 } }}
                  className={`group relative aspect-video rounded-lg overflow-hidden border transition-colors bg-black/40
                    ${isPicked ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-line hover:border-line-strong'}`}
                >
                  {src ? (
                    <NearVideo
                      src={src}
                      poster={poster || undefined}
                      className='w-full h-full object-cover pointer-events-none'
                      muted
                      loop
                      playsInline
                      preload='metadata'
                    />
                  ) : (
                    <div className='w-full h-full flex items-center justify-center text-[10px] uppercase tracking-wider text-fg-muted'>
                      no preview
                    </div>
                  )}
                  {isPicked && (
                    <span className='mo-pop absolute top-1 right-1 z-10 text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500 text-black inline-flex items-center gap-0.5'>
                      <CheckOutlined /> {picked.findIndex(p => p.videoId === item.videoId) + 1}
                    </span>
                  )}
                  <span className='absolute inset-x-0 bottom-0 z-10 px-2 py-1 text-[10px] bg-gradient-to-t from-black/90 to-transparent text-white truncate'>
                    {(item.prompt || item.videoId).slice(0, 40)}
                  </span>
                </button>
              )
            })}
          </AutoLoad>
          </div>
        </div>

        {/* Paste-a-URL alternative */}
        <div className='luxe-card p-4 sm:p-5'>
          <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary mb-2'>Or paste a URL</h3>
          <div className='flex gap-2'>
            <Input
              placeholder='https://…/video.mp4'
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              onPressEnter={addManual}
            />
            <button onClick={addManual}
              className='text-xs font-semibold px-4 py-2 rounded-lg border border-line hover:border-line-strong text-fg-secondary tap-44 whitespace-nowrap'>
              + Add
            </button>
          </div>
        </div>

        {/* Local-mp4 upload — drag-drop or file-picker. The BE keeps a
            registry of uploadIds so the source spec can reference one
            without copying bytes through Cloudinary. */}
        <div className='luxe-card p-4 sm:p-5'>
          <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary mb-2'>Or upload a local mp4</h3>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDropFile}
            onClick={() => fileInputRef.current?.click()}
            className='cursor-pointer rounded-lg border-2 border-dashed border-line hover:border-amber-400/50 hover:bg-amber-500/5 transition-colors p-5 text-center'
          >
            <input
              ref={fileInputRef}
              type='file'
              accept='video/*,.mp4'
              onChange={onFileInputChange}
              className='hidden'
            />
            {uploadPct === null ? (
              <p className='text-xs text-fg-muted'>
                Drag an mp4 here or <span className='text-accent'>click to pick</span> — up to 500 MB.
              </p>
            ) : (
              <div className='space-y-1.5'>
                <p className='text-[11px] font-mono text-fg-secondary truncate'>{uploadName || 'Uploading…'}</p>
                <Progress percent={uploadPct} size='small' strokeColor='#fbbf24' railColor='rgb(var(--ink-1-c) / 0.12)' />
              </div>
            )}
          </div>
        </div>

        {/* Pick from the Combine Library — chain combines together
            (combine the output of A+B with C, etc.). The BE feeds the
            previous combine's local file straight into ffmpeg. */}
        <div className='luxe-card p-4 sm:p-5'>
          <div className='flex items-center justify-between mb-2'>
            <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary'>Or chain a previous combine</h3>
            <button onClick={() => setShowCombined(s => !s)}
              className='text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted'>
              {showCombined ? 'Hide' : 'Browse'}
            </button>
          </div>
          {showCombined && (
            <>
              <div className='max-h-64 overflow-y-auto' data-lenis-prevent>
              <AutoLoad
                feed={combined} as='ul' how='row' unit={['combine', 'combines']} first={4} className='space-y-1.5'
                skeleton={<div className='space-y-1.5 p-2.5'><Bone className='h-3 w-1/2' /><Bone className='h-2.5 w-1/4' /></div>}
                empty={<p className='text-xs text-fg-muted py-2'>No completed combines yet.</p>}
              >
                {combined.items.map(row => (
                  <li key={row.id}
                    className='flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-elevated border border-line'>
                    <div className='min-w-0 flex-1'>
                      <p className='text-xs text-fg-secondary truncate'>{row.title || `Combine #${row.id}`}</p>
                      <p className='text-[10px] font-mono text-fg-muted'>#{row.id} · {fmtBytes(row.fileSize)}</p>
                    </div>
                    <button onClick={() => addCombined(row)}
                      className='text-[10px] font-semibold px-2 py-1 rounded border border-amber-500/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 shrink-0'>
                      + Add
                    </button>
                  </li>
                ))}
              </AutoLoad>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Right rail: ordered selection + submit + tracked jobs ─── */}
      <aside className='space-y-4'>
        <div id='combine-picked' className='luxe-card p-4 sm:p-5'>
          <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary mb-2'>
            Selected · <Roll quiet value={picked.length} />
          </h3>
          {!picked.length && (
            <p className='text-xs text-fg-muted py-4 text-center'>Pick 2 or more videos from the library</p>
          )}
          <Arrive how='right' watch={picked}>
          <ul className='space-y-1.5'>
            {picked.map((p, idx) => {
              // Stable key across all source kinds. Falls back to idx if
              // nothing identifying is set (shouldn't happen).
              const key = p.videoId || p.uploadId || (p.combineId ? `cmb-${p.combineId}` : null) || `${p.url}-${idx}`
              const kindBadge =
                p.uploadId  ? <span className='text-[9px] text-accent font-mono'>UPLOAD</span>
                : p.combineId ? <span className='text-[9px] text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] font-mono'>COMBINE #{p.combineId}</span>
                : p.url     ? <span className='text-[9px] text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] font-mono'>URL</span>
                : null
              return (
              <li key={key}
                className='flex items-center gap-2 text-xs p-2 rounded-lg bg-surface-elevated border border-line'>
                <span className='font-mono text-fg-muted shrink-0 w-5 text-center'>{idx + 1}</span>
                <span className='flex-1 truncate text-fg-secondary'>
                  {kindBadge && <span className='mr-1.5'>{kindBadge}</span>}
                  {p.title}
                </span>
                <div className='flex items-center gap-0.5 shrink-0'>
                  <button aria-label={`Move ${p.title} up`} onClick={() => move(idx, -1)} disabled={idx === 0}
                    className='tap-44 text-fg-muted hover:text-fg-primary disabled:opacity-30'>↑</button>
                  <button aria-label={`Move ${p.title} down`} onClick={() => move(idx, +1)} disabled={idx === picked.length - 1}
                    className='tap-44 text-fg-muted hover:text-fg-primary disabled:opacity-30'>↓</button>
                  <button aria-label={`Remove ${p.title}`} onClick={() => removeAt(idx)} className='tap-44 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'>
                    <DeleteOutlined />
                  </button>
                </div>
              </li>
            )})}
          </ul>
          </Arrive>
          {picked.length >= 2 && (
            <div className='mo-unfold mt-3 space-y-2'>
              <Input
                size='small'
                placeholder='Title (optional)'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              {estimate && (
                <div className='rounded-lg border border-line bg-surface-overlay p-2.5 text-[10px] font-mono space-y-1' style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <div className='flex items-center justify-between text-fg-secondary'>
                    <span>Output size</span>
                    <span className='text-fg-primary'>~{fmtBytes(estimate.totalBytes)}</span>
                  </div>
                  <div className='flex items-center justify-between text-fg-secondary'>
                    <span>Output length</span>
                    <span className='text-fg-primary'>~{Math.round(estimate.totalSecs)}s</span>
                  </div>
                  <div className='flex items-center justify-between text-fg-secondary'>
                    <span>ETA (fast path)</span>
                    <span className='text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'>{fmtSeconds(estimate.optimisticSecs)}</span>
                  </div>
                  <div className='flex items-center justify-between text-fg-muted'>
                    <span>ETA (re-encode)</span>
                    <span>{fmtSeconds(estimate.pessimisticSecs)}</span>
                  </div>
                  {estimate.unknownClips > 0 && (
                    <p className='text-fg-muted/70 text-[9px] pt-1 border-t border-line'>
                      {estimate.unknownClips} of {picked.length} clips have no size metadata — estimate may drift up to ~20%.
                    </p>
                  )}
                </div>
              )}

              <button
                onClick={onSubmit}
                disabled={submitting || picked.length < 2}
                className='w-full text-sm font-bold px-5 py-2.5 rounded-lg border border-amber-500/50 bg-amber-500/15 text-accent hover:bg-amber-500/25 disabled:opacity-50 min-h-[44px] inline-flex items-center justify-center gap-1.5'>
                {submitting ? 'Queuing…' : <><VideoCameraOutlined /> Combine {picked.length} videos</>}
              </button>
            </div>
          )}
        </div>

        {/* In-flight + recently-tracked jobs */}
        <div className='luxe-card p-4 sm:p-5'>
          <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary mb-2'>Recent (this session)</h3>
          {!mineHistory.length && <p className='text-xs text-fg-muted py-3 text-center'>No combines yet.</p>}
          <Arrive watch={mineHistory.map(j => j.id).join()}>
          <ul className='space-y-2'>
            {mineHistory.map(j => (
              <CombineCard key={j.id} job={j} logs={logsByJob[j.id]} onDelete={onDelete} />
            ))}
          </ul>
          </Arrive>
        </div>
      </aside>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────
// Library tab — every past combine across all sessions (vault-aware). Independent state from the Build tab's `history` so the
// user can browse without losing the live-tail context.
// ─────────────────────────────────────────────────────────────────────
function LibraryTab({ onDelete, refreshKey }) {
  // Filters mirrored to URL so refresh keeps them. `cl` (combine library) prefix
  // avoids collisions with parent useQueryState keys like AIVideo's tab.
  const [visibility, setVisibility] = useQueryState('clVis',  'public',           { allowed: ['public', 'vault'] })
  const [status, setStatus]     = useQueryState('clStatus',   '',                 { allowed: ['', 'queued', 'processing', 'completed', 'failed'] })
  const feed = useAutoLoad({
    key: `${visibility}|${status}`, size: PAGE_SIZE, again: refreshKey,
    load: async ({ page, limit }) => {
      const { data, error } = await combineList({ visibility, status: status || undefined, page, pageSize: limit })
      return error ? { error } : { items: data?.items || [], total: Number(data?.total || 0) }
    },
  })
  const total = feed.total ?? 0

  return (
    <div className='space-y-4'>
      <div className='luxe-card p-4 sm:p-5'>
        <div className='flex flex-wrap items-center justify-between gap-3 mb-3'>
          <div className='flex items-center gap-2 flex-wrap'>
            <h3 className='text-sm font-semibold uppercase tracking-wider text-fg-primary'>
              Combined library
            </h3>
            <span className='text-[10px] text-fg-muted font-mono'>
              {total.toLocaleString()} combine{total === 1 ? '' : 's'}
            </span>
          </div>
          <div className='flex items-center gap-2 flex-wrap'>
            {/* Visibility */}
            <div data-mo-tabs className='flex items-center gap-1'>
              {['public', 'vault'].map(v => (
                <button key={v} aria-pressed={visibility === v}
                  onClick={() => setVisibility(v)}
                  className={`text-[10px] font-semibold px-2.5 py-1 rounded-lg border transition-colors inline-flex items-center gap-1 ${
                    visibility === v
                      ? 'border-amber-400/60 bg-amber-500/15 text-accent'
                      : 'border-line text-fg-muted hover:border-line-strong'
                  }`}>
                  {v === 'vault' ? <><LockOutlined /> Vault</> : <><GlobalOutlined /> Public</>}
                </button>
              ))}
            </div>
            {/* Status filter */}
            <div data-mo-tabs className='flex flex-wrap items-center gap-1'>
              {['', 'queued', 'processing', 'completed', 'failed'].map(s => (
                <button key={s || 'all'} aria-pressed={status === s}
                  onClick={() => setStatus(s)}
                  className={`text-[10px] px-2 py-1 rounded-lg border transition-colors ${
                    status === s
                      ? 'border-amber-400/60 bg-amber-500/15 text-accent'
                      : 'border-line text-fg-muted hover:border-line-strong'
                  }`}>
                  {s || 'all'}
                </button>
              ))}
            </div>
            <button onClick={() => feed.refresh()}
              className='text-[10px] font-semibold px-2 py-1 rounded-full border border-line hover:border-line-strong text-fg-muted inline-flex items-center gap-1'>
              <ReloadOutlined /> Refresh
            </button>
          </div>
        </div>

        <AutoLoad
          feed={feed} as='ul' unit={['combine', 'combines']} first={6} className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3'
          skeleton={<div className='space-y-2.5 p-3'><Bone className='h-3 w-2/5' /><Bone className='h-3 w-4/5' /><Bone className='h-6 w-full' /></div>}
          empty={
            <p className='text-xs text-fg-muted py-10 text-center'>
              No combines{status ? ` with status “${status}”` : ''}{visibility === 'vault' ? ' in the Vault' : ''} yet.
            </p>
          }
        >
          {feed.items.map(j => (
            <CombineCard key={j.id} job={j} logs={null} onDelete={(job) => onDelete(job, () => feed.remove(job.id))} />
          ))}
        </AutoLoad>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────
// Outer component — owns the shared state that both tabs care about
// (tracked jobs + the polling history of those tracked jobs).
// ─────────────────────────────────────────────────────────────────────
export default function VideoCombiner({ refreshKey = 0 } = {}) {
  const [tab, setTab] = useQueryState('cTab', 'build', { allowed: ['build', 'library'] })
  const [trackedIds, setTrackedIds] = useState(loadTracked)
  const [history, setHistory] = useState([])
  const [logsByJob, setLogsByJob] = useState({})
  const logSinceRef = useRef({})   // job id → ts of its newest line
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0)
  const liveRef = useRef(new Set())   // jobs seen running here, so "ready" is said once

  // Parent (AIVideo Tabs) bumps `refreshKey` on every tab change so the
  // library + tracked-history view both reload their counts. Mirrors
  // the same plumbing Cinema uses.
  useEffect(() => {
    if (refreshKey) setLibraryRefreshKey(k => k + 1)
  }, [refreshKey])

  useEffect(() => { saveTracked(trackedIds) }, [trackedIds])

  // Poll the public list for tracked-job state changes only. The Library
  // tab pulls its own paginated view independently — this fetch is only
  // here to drive the right-rail completion toasts.
  const refreshHistory = useCallback(async () => {
    const { data, error } = await combineList({ page: 1, pageSize: 50 })
    if (error) return   // keep what is on screen, the next tick retries
    const items = Array.isArray(data?.items) ? data.items : []
    setHistory(items)
    for (const j of items) {
      if (!trackedIds.includes(j.id)) continue
      if (j.status === 'queued' || j.status === 'processing') liveRef.current.add(j.id)
      else if (liveRef.current.delete(j.id)) {
        if (j.status === 'completed') notice.success(`#${j.id} is ready, press Save to download it`)
        else notice.error(`#${j.id} failed: ${j.error || 'unknown error'}`)
      }
    }
  }, [trackedIds])

  useEffect(() => {
    if (trackedIds.length) refreshHistory()
  }, [trackedIds.join(',')])   // eslint-disable-line react-hooks/exhaustive-deps

  // Poll only while a job started here is running (or not listed yet).
  const waiting = trackedIds.some(id => {
    const j = history.find(h => h.id === id)
    return j ? j.status === 'queued' || j.status === 'processing' : liveRef.current.has(id)
  })
  useEffect(() => {
    if (!waiting) return undefined
    const id = setInterval(refreshHistory, 1500)
    return () => clearInterval(id)
  }, [waiting, refreshHistory])

  // Log tail for in-flight tracked jobs.
  useEffect(() => {
    const live = history.filter(j => trackedIds.includes(j.id) && (j.status === 'queued' || j.status === 'processing'))
    if (!live.length) return
    let cancelled = false
    const tickLogs = async () => {
      for (const j of live) {
        const since = logSinceRef.current[j.id] || 0
        try {
          const base = import.meta.env.VITE_BE_URL || ''
          const r = await fetch(`${base}/api/job-logs/combine/${j.id}?since=${since}&limit=50`)
          const body = await r.json()
          const newLines = body?.data?.logs || []
          if (newLines.length && !cancelled && since === (logSinceRef.current[j.id] || 0)) {
            logSinceRef.current[j.id] = newLines[newLines.length - 1].ts
            setLogsByJob(prev => ({ ...prev, [j.id]: [...(prev[j.id] || []), ...newLines].slice(-200) }))
          }
        } catch {}
      }
    }
    tickLogs()
    const id = setInterval(tickLogs, POLL_MS)
    return () => { cancelled = true; clearInterval(id) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history.map(h => `${h.id}:${h.status}`).join(',')])

  // Two-step destructive delete — shared by both tabs.
  const onDelete = (job, removed) => {
    Modal.confirm({
      title: `Remove combine #${job.id}?`,
      content: 'Removes the row + on-disk file. Can\'t be undone.',
      okText: 'Remove',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      autoFocusButton: 'cancel',
      centered: true,
      onOk: async () => {
        const { error } = await combineDelete(job.id)
        if (error) { notice.error(error); return }
        notice.success('Removed')
        removed?.()
        setTrackedIds(prev => prev.filter(x => x !== job.id))
        setLogsByJob(prev => { const c = { ...prev }; delete c[job.id]; return c })
        refreshHistory()
        setLibraryRefreshKey(k => k + 1)
      },
    })
  }

  return (
    <div className='space-y-6'>
      <div>
        <p className='eyebrow-mono'>Tools · combine</p>
        <h2 className='text-accent text-h2 mt-2 font-bold'>Combine videos</h2>
        <p className='mt-2 text-fg-secondary max-w-2xl text-sm'>
          Stitch any 2–12 clips into one mp4. Pick from your library or paste URLs.
          Runs on the server with live progress. If any source is in the Vault,
          the result goes there too.
        </p>
      </div>

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: 'build',
            label: <span className='text-sm inline-flex items-center gap-1.5'><ToolOutlined /> Build</span>,
            children: (
              <BuildTab
                trackedIds={trackedIds}
                onQueued={(id) => {
                  liveRef.current.add(id)
                  setTrackedIds(prev => [...prev.filter(x => x !== id), id])
                }}
                history={history}
                logsByJob={logsByJob}
                onDelete={onDelete}
                refreshHistory={() => { refreshHistory(); setLibraryRefreshKey(k => k + 1) }}
              />
            ),
          },
          {
            key: 'library',
            label: <span className='text-sm inline-flex items-center gap-1.5'><BookOutlined /> Library</span>,
            children: <LibraryTab onDelete={onDelete} refreshKey={libraryRefreshKey} />,
          },
        ]}
      />
    </div>
  )
}
