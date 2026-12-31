// VideoCombiner — joins 2 to 12 clips into one film, on /ai/video?tab=combine.
//
// BuildTab: the cut (the picked clips in order), what it will be, and the
// places a clip can come from. LibraryTab: every film joined so far.
//
// Vault inheritance: the BE flags the combined row as vault=1 whenever
// ANY of the source videos was already in the Vault. The Library tab
// here surfaces both public AND vault rows when the FE has vault auth
// (handled server-side via maybeVault).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Input, Modal } from 'antd'
import { notice } from '../../lib/notice'
import { AppstoreOutlined, ArrowLeftOutlined, ArrowRightOutlined, CloseOutlined, PlusOutlined, ReloadOutlined, UploadOutlined, VideoCameraOutlined } from '@ant-design/icons'
import {
  combineCreate, combineList, combineDelete, combineFileUrl, fetchJobLogs,
  combineUpload,
  listVideos,
} from '../../api/ai'
import { useVault } from '../../contexts/VaultContext'
import useQueryState from '../../hooks/useQueryState'
import { keepOwn, ownWork, vaultOpen } from '../../lib/ownWork'
import { Arrive, Fill, send } from '../redesign/motion'
import EmptyState from '../redesign/studio/EmptyState'
import CategoryRail from '../redesign/ui/CategoryRail'
import { AutoLoad, Bone, Button, NearVideo, useAutoLoad } from '../ui'
import { Field } from './fields'
import DropFile from './DropFile'
import FilmTile from './FilmTile'
import { plainLog } from './logText'
import '../../styles/video-studio.css'
import '../../styles/cinema.css'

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
    const ids = Array.isArray(v) ? v.slice(-20) : []
    // Films joined before this browser kept a list of its own (lib/ownWork.js).
    if (!ownWork('combine').length) ids.forEach((id) => keepOwn('combine', id))
    return ids
  } catch { return [] }
}
const saveTracked = (ids) => {
  try { localStorage.setItem(TRACKED_KEY, JSON.stringify(ids.slice(-20))) } catch {}
}

const fmtBytes = (n) => {
  if (!n) return ''
  const mb = n / (1024 * 1024)
  return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`
}
const fmtSeconds = (s) => {
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60), sec = s % 60
  return `${m} min ${sec} s`
}

const STATE = { queued: ['In line', 'var(--cat-ai)'], processing: ['Joining', 'var(--cat-eng)'], failed: ['Failed', 'var(--rose)'] }

function CombineCard({ job, logs, onDelete }) {
  const live = job.status === 'queued' || job.status === 'processing'
  const film = job.status === 'completed' ? combineFileUrl(job.id) : null
  const last = logs?.[logs.length - 1]
  const [word, hue] = STATE[job.status] || [job.status]
  return (
    <FilmTile film={film} save={film} title={job.title || `Film ${job.id}`}
      word={live && job.progress ? `${word}, ${job.progress}%` : word} hue={hue} pct={live ? job.progress || 0 : null}
      note={job.error ? plainLog(job.error) : (live && last ? plainLog(last.msg || last.message) : '')}
      facts={[job.fileSize && fmtBytes(job.fileSize), job.vault ? 'in the Vault' : ''].filter(Boolean).join(', ')}
      onDelete={onDelete && (() => onDelete(job))} deleteLabel={`Delete ${job.title || `film ${job.id}`}`} />
  )
}

const SOURCES = [{ key: 'videos', label: 'My videos' }, { key: 'combined', label: 'Joined films' }, { key: 'file', label: 'A file' }, { key: 'link', label: 'A link' }]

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

  // The menu hides on the way down and comes back on the way up: the cut makes room.
  const dock = useRef(null)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (y !== last) dock.current?.toggleAttribute('data-below-nav', !(y > last && y > 160))   // as in Navbar.jsx
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // ── combined-library picker (chain combines together) ──
  const { isUnlocked } = useVault()
  const [source, setSource] = useState('videos')
  const combined = useAutoLoad({
    key: source === 'combined' ? `completed|${isUnlocked}` : null, size: PAGE_SIZE,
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
      notice.warning('Pick a video file')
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
    notice.success('Uploaded and added to the cut')
  }
  const addCombined = (row) => {
    if (picked.find(p => p.combineId === row.id)) {
      notice.info('This film is already in the cut')
      return
    }
    setPicked(prev => [...prev, {
      combineId: row.id,
      title: row.title?.slice(0, 60) || `Film ${row.id}`,
      bytes: row.fileSize || null,
    }])
  }

  // ── submit ──
  const onSubmit = async () => {
    if (picked.length < 2) return notice.warning('Pick at least two clips')
    if (picked.length > 12) return notice.warning('Twelve clips is the most')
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
    notice.info('Your film is being joined')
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

  const pictureOf = (p) => {
    if (p.combineId) return { video: combineFileUrl(p.combineId) }
    const src = p.url && resolveVideoUrl(p.url)
    const item = p.videoId && lib.items.find((v) => v.videoId === p.videoId)
    return { video: src, poster: item?.thumbnailUrl || thumbFromVideo(src) }
  }

  return (
    <div>
      {/* The cut: the chosen clips in their order. It stays in view while you pick. */}
      <div ref={dock} data-below-nav="" className="cut-dock">
        <div data-theme="dark" id="combine-picked" className="strip" tabIndex={0} role="group" aria-label={`The cut, ${picked.length} clips`}>
          <Arrive how="right" watch={picked}>
            <ol className="strip-film">
              {picked.map((p, idx) => {
                // Stable key across all source kinds. Falls back to idx if
                // nothing identifying is set (shouldn't happen).
                const key = p.videoId || p.uploadId || (p.combineId ? `cmb-${p.combineId}` : null) || `${p.url}-${idx}`
                const { video, poster } = pictureOf(p)
                return (
                  <li key={key} className="strip-frame cut-clip">
                    {poster
                      ? <img src={poster} alt="" />
                      : video ? <video src={`${video}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" /> : null}
                    <span className="cut-tools">
                      <b>{idx + 1}</b>
                      <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} title="Earlier" aria-label={`Move ${p.title} earlier`}><ArrowLeftOutlined /></button>
                      <button type="button" disabled={idx === picked.length - 1} onClick={() => move(idx, +1)} title="Later" aria-label={`Move ${p.title} later`}><ArrowRightOutlined /></button>
                      <button type="button" onClick={() => removeAt(idx)} title="Take out" aria-label={`Remove ${p.title}`}><CloseOutlined /></button>
                    </span>
                    <span className="cut-name" title={p.title}>{p.title}</span>
                  </li>
                )
              })}
              {picked.length < 12 && Array.from({ length: Math.max(1, 4 - picked.length) }, (_, i) => (
                <li key={`open-${i}`} aria-hidden className="strip-frame cut-open">{i === 0 && <span>{picked.length ? 'Pick the next clip' : 'Pick the first clip'}</span>}</li>
              ))}
            </ol>
          </Arrive>
        </div>
      </div>

      <section aria-label="The film" className="vs-panel mt-4">
        <div className="vs-part flex flex-wrap items-end gap-x-8 gap-y-5">
          <Field label="Title" className="min-w-0 flex-1 basis-64">
            <Input size="large" className="vs-beside" placeholder="Optional" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          {estimate && (
            <dl className="mo-rise flex gap-8 tabular-nums" title={estimate.unknownClips > 0 ? `${estimate.unknownClips} of ${picked.length} clips do not say how large they are, so this can be off.` : undefined}>
              {[['Length', `${Math.round(estimate.totalSecs)} s`], ['Size', fmtBytes(estimate.totalBytes)], ['Ready in', estimate.pessimisticSecs > estimate.optimisticSecs ? `${fmtSeconds(estimate.optimisticSecs)} to ${fmtSeconds(estimate.pessimisticSecs)}` : fmtSeconds(estimate.optimisticSecs)]].map(([name, value]) => (
                <div key={name}><dt className="text-sm text-ink-2">{name}</dt><dd className="mt-0.5 text-base font-semibold text-ink-1">{value}</dd></div>
              ))}
            </dl>
          )}
          <Button variant="primary" className="vs-go w-full sm:w-auto" onClick={onSubmit} loading={submitting} disabled={picked.length < 2} icon={<VideoCameraOutlined />}>
            {picked.length < 2 ? 'Combine' : `Combine ${picked.length} clips`}
          </Button>
        </div>
      </section>

      {mineHistory.length > 0 && (
        <section aria-label="Films from this visit" className="mt-12">
          <h2 className="mb-5 text-2xl font-semibold tracking-tight text-ink-1">Just joined</h2>
          <Arrive watch={mineHistory.map(j => j.id).join()}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {mineHistory.map(j => (
                <CombineCard key={j.id} job={j} logs={logsByJob[j.id]} onDelete={onDelete} />
              ))}
            </div>
          </Arrive>
        </section>
      )}

      <section aria-label="Clips to choose from" className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <CategoryRail kind="tabs" small marks={false} label="Where the clip comes from" value={source} onChange={setSource} options={SOURCES} panelId="combine-source" />
          {source === 'videos' && <Button size="large" variant="subtle" className="max-sm:-ml-4" onClick={() => lib.refresh()} icon={<ReloadOutlined />}>Refresh</Button>}
        </div>

        <div id="combine-source" role="tabpanel" aria-label={SOURCES.find((s) => s.key === source).label}>
          {source === 'videos' && (
            // Its own scroll area: the cut and the other sources stay in reach.
            <div className="-m-1 max-h-[70vh] overflow-y-auto p-1" data-lenis-prevent>
              <AutoLoad
                feed={lib} how="photo" unit={['video', 'videos']} first={9} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
                skeleton={<Bone className="aspect-video w-full !rounded-[18px]" />}
                empty={<EmptyState icon={<VideoCameraOutlined />} title="No videos yet" hint="Make one on the Generate tab, or bring your own file or link." />}
              >
                {lib.items.map((item) => {
                  const at = picked.findIndex(p => p.videoId === item.videoId)
                  const src = resolveVideoUrl(item.videoUrl)
                  const poster = item.thumbnailUrl || thumbFromVideo(src)
                  return (
                    <button
                      key={item.videoId}
                      type="button"
                      onClick={(e) => { toggleSelect(item); if (at < 0) send(e.currentTarget, document.getElementById('combine-picked')) }}
                      aria-pressed={at >= 0}
                      // the <video> lets clicks through, so the tile drives the preview
                      onMouseEnter={(e) => { e.currentTarget.querySelector('video')?.play().catch(() => {}) }}
                      onMouseLeave={(e) => { const v = e.currentTarget.querySelector('video'); if (v) { v.pause(); v.currentTime = 0 } }}
                      data-theme="dark" className="cut-pick"
                    >
                      {src
                        ? <NearVideo src={src} poster={poster || undefined} className="pointer-events-none h-full w-full object-cover" muted loop playsInline preload="metadata" />
                        : <span className="grid h-full place-items-center text-sm text-ink-2">No picture</span>}
                      {at >= 0 && <span className="mo-pop absolute right-2.5 top-2.5 grid h-9 min-w-9 place-items-center rounded-full bg-accent px-2 text-base font-bold tabular-nums text-accent-ink">{at + 1}</span>}
                      <span className="cut-name">{item.prompt || item.videoId}</span>
                    </button>
                  )
                })}
              </AutoLoad>
            </div>
          )}

          {source === 'combined' && (
            // A finished film can be a clip of the next one: the server feeds its file straight in.
            <div className="-m-1 max-h-[70vh] overflow-y-auto p-1" data-lenis-prevent>
              <AutoLoad
                feed={combined} how="photo" unit={['film', 'films']} first={6} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
                skeleton={<Bone className="aspect-video w-full !rounded-[18px]" />}
                empty={<EmptyState icon={<VideoCameraOutlined />} title="No combined films yet" hint="A film you join here can be a clip of the next one." />}
              >
                {combined.items.map(row => {
                  const at = picked.findIndex(p => p.combineId === row.id)
                  return (
                    <button key={row.id} type="button" aria-pressed={at >= 0} data-theme="dark" className="cut-pick"
                      onClick={(e) => { if (at >= 0) { removeAt(at); return } addCombined(row); send(e.currentTarget, document.getElementById('combine-picked')) }}>
                      <NearVideo src={`${combineFileUrl(row.id)}#t=0.1`} className="pointer-events-none h-full w-full object-cover" muted playsInline preload="metadata" />
                      {at >= 0 && <span className="mo-pop absolute right-2.5 top-2.5 grid h-9 min-w-9 place-items-center rounded-full bg-accent px-2 text-base font-bold tabular-nums text-accent-ink">{at + 1}</span>}
                      <span className="cut-name">{row.title || `Film ${row.id}`}, {fmtBytes(row.fileSize)}</span>
                    </button>
                  )
                })}
              </AutoLoad>
            </div>
          )}

          {/* The server keeps a list of uploads, so the file does not go through the video store. */}
          {source === 'file' && (
            <DropFile accept="video/*,.mp4" label="Video file" onFile={onPickFile} disabled={uploadPct !== null}>
              <UploadOutlined className="text-3xl text-accent" />
              {uploadPct === null ? (
                <>
                  <span className="mt-3 text-xl font-semibold text-ink-1">Drop a video here, or choose one</span>
                  <span className="mt-1 text-[15px] text-ink-2">MP4, up to 500 MB</span>
                </>
              ) : (
                <span role="status" className="mt-3 w-full max-w-sm">
                  <span className="block truncate text-base font-semibold text-ink-1">{uploadName || 'Uploading'}</span>
                  <span className="mt-3 block h-2 overflow-hidden rounded-full bg-ink-1/10"><Fill pct={uploadPct} className="bg-accent" /></span>
                  <span className="mt-2 block text-sm tabular-nums text-ink-2">{uploadPct}%</span>
                </span>
              )}
            </DropFile>
          )}

          {source === 'link' && (
            <div className="vs-panel vs-part flex flex-wrap items-end gap-3">
              <Field label="Address of the video" className="min-w-0 flex-1 basis-64">
                <Input size="large" type="url" inputMode="url" placeholder="https://example.com/video.mp4" value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} onPressEnter={addManual} />
              </Field>
              <Button size="large" onClick={addManual} disabled={!manualUrl.trim()} icon={<PlusOutlined />}>Add</Button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────
// Every past film, with a list of its own, so browsing it does not disturb what
// is being followed in BuildTab. Without the Vault: the films of this browser.
// ─────────────────────────────────────────────────────────────────────
function LibraryTab({ onDelete, refreshKey }) {
  // Filters mirrored to URL so refresh keeps them. `cl` (combine library) prefix
  // avoids collisions with parent useQueryState keys like AIVideo's tab.
  const [visibility, setVisibility] = useQueryState('clVis',  'public',           { allowed: ['public', 'vault'] })
  const [status, setStatus]     = useQueryState('clStatus',   '',                 { allowed: ['', 'queued', 'processing', 'completed', 'failed'] })
  const { isUnlocked } = useVault()
  const feed = useAutoLoad({
    key: `${visibility}|${status}|${isUnlocked}`, size: PAGE_SIZE, again: refreshKey,
    load: async ({ page, limit }) => {
      const { data, error } = await combineList({ visibility, status: status || undefined, page, pageSize: limit })
      return error ? { error } : { items: data?.items || [], total: Number(data?.total || 0) }
    },
  })

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <CategoryRail small marks={false} label="State" value={status || 'all'} onChange={(v) => setStatus(v === 'all' ? '' : v)}
          options={[{ key: 'all', label: 'All' }, { key: 'completed', label: 'Ready' }, { key: 'processing', label: 'Joining' }, { key: 'queued', label: 'In line' }, { key: 'failed', label: 'Failed' }]} />
        {isUnlocked && <CategoryRail small marks={false} label="Where it is kept" value={visibility} onChange={setVisibility}
          options={[{ key: 'public', label: 'Public' }, { key: 'vault', label: 'Vault' }]} />}
        <Button size="large" variant="subtle" className="max-sm:-ml-4 sm:ml-auto" onClick={() => feed.refresh()} icon={<ReloadOutlined />}>Refresh</Button>
      </div>

      <AutoLoad
        feed={feed} unit={['film', 'films']} first={6} className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
        skeleton={<><Bone className="aspect-video w-full !rounded-[22px]" /><Bone className="mt-3 h-4 w-full" /><Bone className="mt-2.5 h-4 w-1/2" /></>}
        empty={<EmptyState icon={<VideoCameraOutlined />} title={isUnlocked && visibility === 'vault' ? 'Nothing in the Vault' : 'Nothing here'} hint={status ? 'No film is in this state.' : isUnlocked ? 'Joined films are kept here.' : 'Films you join in this browser are kept here.'} />}
      >
        {feed.items.map(j => (
          <CombineCard key={j.id} job={j} logs={null} onDelete={onDelete && ((job) => onDelete(job, () => feed.remove(job.id)))} />
        ))}
      </AutoLoad>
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

  // Poll the list for tracked-job state changes only. The Library tab pulls its
  // own paginated view independently, this fetch drives "Just joined".
  const refreshHistory = useCallback(async () => {
    const { data, error } = await combineList({ page: 1, pageSize: vaultOpen() ? 50 : 12 })
    if (error) return   // keep what is on screen, the next tick retries
    const items = Array.isArray(data?.items) ? data.items : []
    setHistory(items)
    for (const j of items) {
      if (!trackedIds.includes(j.id)) continue
      if (j.status === 'queued' || j.status === 'processing') liveRef.current.add(j.id)
      else if (liveRef.current.delete(j.id)) {
        if (j.status === 'completed') notice.success(`${j.title || 'Your film'} is ready`)
        else notice.error(`${j.title || 'Your film'} failed: ${j.error || 'no reason given'}`)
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
          const { data } = await fetchJobLogs('combine', j.id, since, 50)
          const newLines = data?.logs || []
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
  const { isUnlocked } = useVault()
  const askDelete = (job, removed) => {
    Modal.confirm({
      title: 'Delete this film?',
      content: 'The file goes too. It can not be brought back.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      focusable: { autoFocusButton: 'cancel' },
      centered: true,
      onOk: async () => {
        const { error } = await combineDelete(job.id)
        if (error) { notice.error(error); return }
        notice.success('Deleted')
        removed?.()
        setTrackedIds(prev => prev.filter(x => x !== job.id))
        setLogsByJob(prev => { const c = { ...prev }; delete c[job.id]; return c })
        refreshHistory()
        setLibraryRefreshKey(k => k + 1)
      },
    })
  }

  const onDelete = isUnlocked ? askDelete : undefined

  // Both stay mounted once opened: the cut survives a look at the finished films.
  const [seen, setSeen] = useState(tab === 'library')
  const show = (t) => { setTab(t); if (t === 'library') setSeen(true) }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold tracking-tight text-ink-1">{tab === 'build' ? 'The cut' : 'Joined films'}</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{tab === 'build' ? 'Pick clips below, then put them in order. With a clip from the Vault the film goes there too.' : isUnlocked ? 'Every film that was joined here.' : 'The films you joined in this browser.'}</p>
        </div>
        <Button size="large" onClick={() => show(tab === 'build' ? 'library' : 'build')} icon={tab === 'build' ? <AppstoreOutlined /> : <PlusOutlined />}>{tab === 'build' ? 'Joined films' : 'Join clips'}</Button>
      </div>

      <div hidden={tab !== 'build'}>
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
      </div>
      {(seen || tab === 'library') && <div hidden={tab !== 'library'}><LibraryTab onDelete={onDelete} refreshKey={libraryRefreshKey} /></div>}
    </div>
  )
}
