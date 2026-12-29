// /yt-dl — paste a YouTube link, pick format + quality, download.
//
// The BE wraps yt-dlp; this page just submits a job and polls until
// the file is ready. As soon as the user downloads the file, the BE
// deletes it from disk (privacy). A daily cron sweeps anything left
// over after 48h.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Input, Segmented, Select, Modal, Alert, Tag, Tooltip } from 'antd'
import { LinkOutlined, DownloadOutlined, DeleteOutlined, ReloadOutlined, FileTextOutlined, ClockCircleOutlined, ThunderboltOutlined, VideoCameraOutlined, CustomerServiceOutlined, CopyOutlined, CloudOutlined, CheckOutlined, CloseOutlined, LockOutlined, ClockCircleFilled } from '@ant-design/icons'
import { ytdlCreate, ytdlStatus, ytdlList, ytdlDelete, ytdlFileUrl } from '../api/ai'
import useQueryState from '../hooks/useQueryState'
import { sseSupported, watchJobEvents, pollBeside } from '../lib/jobWatcher'
import { notice } from '../lib/notice'
import { AutoLoad, Bone, Button, WorkerPulse, WorkerWait, useAutoLoad } from '../components/ui'
import { useWorkerBusy } from '../hooks/useWorkerStatus'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Arrive, Fill, Roll } from '../components/redesign/motion'

// Locally-tracked job IDs we care about. Persisted so a page refresh
// keeps us showing the jobs the user submitted in this browser even
// though the BE doesn't know anything about session identity.
const TRACKED_KEY = 'sid-ytdl-tracked'
const loadTracked = () => {
  try {
    const v = JSON.parse(localStorage.getItem(TRACKED_KEY) || '[]')
    return Array.isArray(v) ? v.slice(-30) : []
  } catch { return [] }
}
const saveTracked = (ids) => {
  try { localStorage.setItem(TRACKED_KEY, JSON.stringify(ids.slice(-30))) } catch {}
}

const AUDIO_QUALITIES = [
  { value: '128', label: '128 kbps · small' },
  { value: '192', label: '192 kbps · balanced' },
  { value: '320', label: '320 kbps · studio' },
]
const VIDEO_QUALITIES = [
  { value: '360',  label: '360p · light · ~50 MB / 10 min' },
  { value: '720',  label: '720p · standard · ~150 MB / 10 min' },
  { value: '1080', label: '1080p · HD · ~400 MB / 10 min' },
  { value: 'best', label: 'Best available · 4K when YouTube has it' },
]

const fmtBytes = (n) => {
  if (!n) return '—'
  const mb = n / (1024 * 1024)
  if (mb < 1024) return `${mb.toFixed(1)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}
const fmtDur = (s) => {
  if (!s) return null
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60)
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`
}

// Same rule as the server, so a link that passes here isn't refused there.
const isYtUrl = (s) => /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be)\/.+/i.test((s || '').trim())

export default function YoutubeDl() {
  const [url, setUrl] = useState('')
  // Format / quality / worker mirrored to URL so refresh restores the
  // same "mp4 · 720p · cobalt" combo the user picked.
  const [format,  setFormat]  = useQueryState('format',  'mp4', { allowed: ['mp4', 'mp3'] })
  const [pickedQuality, setQuality] = useQueryState('quality', '720', { allowed: [...AUDIO_QUALITIES, ...VIDEO_QUALITIES].map(q => q.value) })
  // Each format has its own list: switching format falls back to its default.
  const qualities = format === 'mp3' ? AUDIO_QUALITIES : VIDEO_QUALITIES
  const quality = qualities.some(q => q.value === pickedQuality) ? pickedQuality : (format === 'mp3' ? '320' : '720')
  // worker: 'home' (5090 worker on a residential IP, default) | 'cobalt'
  // (online API — the public one dropped YouTube, so it needs a self-hosted one)
  const [worker, setWorker] = useQueryState('worker', 'home', { allowed: ['home', 'cobalt'] })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  // Job IDs submitted from THIS browser. Persisted in localStorage so a
  // refresh shows the user's own in-flight downloads without surfacing
  // jobs submitted by anyone else who happens to hit the BE.
  const [trackedIds, setTrackedIds] = useState(loadTracked)
  // Remembers which terminal job IDs we've already toasted about so a
  // re-poll after refresh doesn't spam a fresh toast for each.
  const notifiedRef = useRef(new Set())

  useEffect(() => { document.title = 'YouTube Downloader · Sid' }, [])

  // Persist tracked IDs.
  useEffect(() => { saveTracked(trackedIds) }, [trackedIds])

  // This browser's jobs, newest first — we cross-reference against trackedIds
  // to know which rows are "ours".
  const feed = useAutoLoad({
    key: 'downloads', size: 30, maxSize: 1000, live: (j) => j.status === 'queued' || j.status === 'processing',
    load: async ({ page, limit }) => {
      const { data, error } = await ytdlList({ page, limit })
      if (error) return { error }
      const items = Array.isArray(data?.items) ? data.items : []
      // No toasts on terminal transitions — the job card flips to its
      // "Save" / "Failed + Retry" state visually, which is enough signal.
      // Still mark notified so any future logic that depends on it works.
      for (const j of items) {
        if (!trackedIds.includes(j.id)) continue
        if (j.status === 'completed' || j.status === 'failed') notifiedRef.current.add(j.id)
      }
      return { items, total: data?.total }
    },
  })
  const { items: history, refresh } = feed
  const loadHistory = () => refresh()

  useEffect(() => {
    const poll = () => refresh({ quiet: true })
    // Faster polling while we have an in-flight job; slow down once
    // everything's terminal so we don't hammer the BE for no reason.
    // When SSE is available we also subscribe to each in-flight job's
    // event stream and refresh (debounced) on every event — the fast
    // interval relaxes from 1s → 15s and stays only as a safety net.
    const inFlight = history.filter(j =>
      trackedIds.includes(j.id) && (j.status === 'queued' || j.status === 'processing')
    )
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(poll, 300)
    }
    const subs = (inFlight.length && sseSupported())
      ? inFlight.map(j => watchJobEvents(j.id, ping)).filter(Boolean)
      : []
    const stopPolling = inFlight.length ? pollBeside(subs, poll, 1000, 15000) : pollBeside([], poll, 4000, 4000)
    return () => {
      stopPolling()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackedIds.join(','), history.map(h => `${h.id}:${h.status}`).join(',')])

  const handlePaste = async () => {
    try {
      const txt = await navigator.clipboard.readText()
      if (!txt) return
      setUrl(txt.trim()); setFormError('')
      // Invalid URLs surface via the form's error state on submit — no toast.
    } catch {
      // Clipboard blocked — Ctrl+V still works.
    }
  }

  const submitJob = async (job) => {
    setSubmitting(true)
    setFormError('')
    const { data, error } = await ytdlCreate(job)
    setSubmitting(false)
    if (error) { setFormError(error); return false }
    setTrackedIds(prev => [...prev.filter(id => id !== data.jobId), data.jobId])
    // No "queued" toast — the new job card appears inline below, which is
    // the only signal we need.
    loadHistory()
    return true
  }

  const onSubmit = async () => {
    const trimmed = (url || '').trim()
    if (submitting || !trimmed || !isYtUrl(trimmed)) return
    if (await submitJob({ url: trimmed, format, quality, worker })) setUrl('')
  }

  // Take a job off "my jobs" without touching the server row (deleting that
  // needs the vault; the daily cron clears it anyway).
  const untrack = (id) => setTrackedIds(prev => prev.filter(x => x !== id))

  // Always on the 5090: the online lane is what usually fails.
  const retry = async (job) => {
    if (await submitJob({ url: job.url, format: job.format, quality: job.quality, worker: 'home' })) untrack(job.id)
  }

  // The server deletes a file once it has been saved, and its error answer
  // would replace this page. Ask for one byte first (that never deletes).
  const save = async (e, job) => {
    e.preventDefault()
    const fileUrl = ytdlFileUrl(job.id)
    try {
      const res = await fetch(fileUrl, { headers: { Range: 'bytes=0-0' } })
      if (!res.ok) {
        untrack(job.id)
        notice.warning('That file is gone: files are deleted after the first save, or after 48 hours. Download it again from its link.')
        return
      }
    } catch {
      notice.error("Couldn't reach the server. Try again in a moment.")
      return
    }
    untrack(job.id)
    window.location.href = fileUrl
  }

  // Delete a single job — wrapped in antd Modal.confirm so neither a
  // mid-download cancel nor a tap on the wrong row is one-click
  // catastrophic. Red OK button, cancel auto-focused.
  const requestDelete = (job) => {
    const isCancel = job.status === 'queued' || job.status === 'processing'
    Modal.confirm({
      title: isCancel ? `Cancel #${job.id}?` : `Remove #${job.id}?`,
      content: isCancel
        ? 'This kills the yt-dlp worker and removes the row. Any progress is lost.'
        : 'This removes the row + on-disk file. Can\'t be undone.',
      okText: isCancel ? 'Cancel job' : 'Remove',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      autoFocusButton: 'cancel',
      centered: true,
      onOk: async () => {
        const { error } = await ytdlDelete(job.id)
        if (error) { notice.error(`Couldn't remove it: ${error}`); return }
        setTrackedIds(prev => prev.filter(x => x !== job.id))
        notifiedRef.current.delete(job.id)
        loadHistory()
      },
    })
  }

  // Bulk delete — N jobs at once. Shows the count + breakdown in the
  // confirm so the user can't blow away in-flight work without realising.
  const requestBulkDelete = (jobs, label) => {
    if (!jobs.length) return
    const counts = jobs.reduce((acc, j) => { acc[j.status] = (acc[j.status] || 0) + 1; return acc }, {})
    const breakdown = Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(' · ')
    Modal.confirm({
      title: `${label} — ${jobs.length} job(s)?`,
      content: (
        <div>
          <p>This will remove rows + on-disk files for every job listed.</p>
          <p className='text-xs font-mono text-ink-3 mt-1'>{breakdown}</p>
          <p className='text-[11px] text-rose-brand mt-2'>Can't be undone.</p>
        </div>
      ),
      okText: `Yes, ${label.toLowerCase()}`,
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      autoFocusButton: 'cancel',
      centered: true,
      width: 460,
      onOk: async () => {
        const ids = jobs.map(j => j.id)
        // Fire all deletes in parallel — they're independent.
        const results = await Promise.all(ids.map(id => ytdlDelete(id)))
        const failed = results.filter(r => r.error)
        const gone = ids.filter((_, i) => !results[i].error)
        // Silent on success — the rows disappear from the list, which is the
        // only signal needed.
        setTrackedIds(prev => prev.filter(x => !gone.includes(x)))
        gone.forEach(id => notifiedRef.current.delete(id))
        if (failed.length) notice.error(`Couldn't remove ${failed.length} of ${ids.length}: ${failed[0].error}`)
        loadHistory()
      },
    })
  }

  // Jobs the user is currently waiting on — same browser, not terminal.
  const inFlightJobs = useMemo(
    () => history.filter(j => trackedIds.includes(j.id) && (j.status === 'queued' || j.status === 'processing')),
    [history, trackedIds]
  )
  const running = inFlightJobs.filter(j => j.worker === 'home' && j.status === 'processing')
  useWorkerBusy(running.length > 0, running.map(j => j.progress).join())
  // Jobs the user submitted and that are ready to grab (cross-refresh).
  const readyJobs = useMemo(
    () => history.filter(j => trackedIds.includes(j.id) && j.status === 'completed' && j.hasFile),
    [history, trackedIds]
  )
  // Failed jobs the user submitted — surfaced as antd Alerts so the
  // error is readable + the user has a one-click retry.
  const failedJobs = useMemo(
    () => history.filter(j => trackedIds.includes(j.id) && j.status === 'failed'),
    [history, trackedIds]
  )

  // yt-dlp's error lines are very noisy ("ERROR: [youtube] ID:
  // Sign in to confirm..."). Strip the cruft so the FE can show a clean
  // human-readable first sentence + classify into a friendlier reason.
  const humaniseError = (raw) => {
    const text = String(raw || '').trim()
    if (!text) return { title: 'Download failed', detail: '' }
    if (/Sign in to confirm you.?re not a bot/i.test(text)) {
      return { title: 'YouTube blocked the request', detail: 'This video has a per-video gate (age, region, members-only, or Premium) that the server\'s cookies don\'t satisfy. Open the URL in your normal browser to see which gate.' }
    }
    if (/Video unavailable/i.test(text)) {
      return { title: 'Video unavailable', detail: 'YouTube reports the video is removed or private.' }
    }
    if (/Premieres in/i.test(text) || /upcoming/i.test(text)) {
      return { title: 'Premiere not started yet', detail: 'This video hasn\'t aired — come back after it premieres.' }
    }
    if (/yt-dlp not available/i.test(text)) {
      return { title: 'Server misconfigured', detail: 'yt-dlp + ffmpeg aren\'t installed on the BE. Ping Sid.' }
    }
    if (/Cobalt no longer accepts/i.test(text)) {
      return { title: 'Online downloader unavailable', detail: 'The online service no longer handles YouTube links. Retry runs this on the 5090 worker instead.' }
    }
    // Generic — keep the cleaned-up tail end of the error.
    const cleaned = text
      .replace(/^ERROR:\s*\[[^\]]+\]\s*[A-Za-z0-9_-]+:\s*/i, '')   // strip "ERROR: [youtube] ABC:"
      .slice(0, 400)
    return { title: 'Download failed', detail: cleaned }
  }

  const stats = useMemo(() => {
    const done = history.filter(j => j.status === 'completed')
    return {
      total: history.length,
      done: done.length,
      bytes: done.reduce((sum, j) => sum + (j.fileSize || 0), 0),
    }
  }, [history])

  return (
    <section className='relative min-h-screen bg-bg text-ink-1 pt-24 sm:pt-32 pb-16 px-4 sm:px-6 overflow-hidden'>
      <AmbientBackdrop hues={['var(--cat-tool)', 'var(--accent)']} />
      <div className='relative max-w-5xl mx-auto'>
        {/* ── Hero ── */}
        <header className='mb-6'>
          <SplitHeading as='h1' className='text-h1 font-extrabold tracking-tight' text='Paste a link, *keep the file*' />
          <p className='mt-3 text-sm text-ink-2 max-w-2xl'>
            Any YouTube link — save the video or just the audio. Files delete from the server the moment you grab them.
          </p>
        </header>

        {/* ── Stat strip ── */}
        {history.length > 0 && (
          <div className='mb-5 grid grid-cols-3 gap-2 sm:gap-3' style={{ fontVariantNumeric: 'tabular-nums' }}>
            <StatBubble icon={<FileTextOutlined />} label='Downloads' value={stats.total} />
            <StatBubble icon={<ThunderboltOutlined />} label='Ready'    value={stats.done} accent='emerald' />
            <StatBubble icon={<ClockCircleOutlined />} label='Pulled' value={fmtBytes(stats.bytes)} accent='amber' />
          </div>
        )}

        <div className='grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5'>
          {/* ── Form + active job ── */}
          <div className='space-y-5'>
            <div className='glass-surface rounded-card p-5 sm:p-6 space-y-5'>
              <div>
                <label className='block text-[11px] uppercase tracking-wider text-ink-2 mb-1.5'>YouTube URL</label>
                <div className='flex items-stretch gap-2'>
                  <Input
                    size='large'
                    prefix={<LinkOutlined className='text-ink-3' />}
                    placeholder='Paste a YouTube link'
                    value={url}
                    onChange={(e) => { setUrl(e.target.value); setFormError('') }}
                    onPressEnter={onSubmit}
                    allowClear
                  />
                  <Tooltip title='Paste from clipboard'>
                    <button
                      onClick={handlePaste}
                      className='shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-3 rounded-lg border border-line-strong hover:border-accent text-ink-2 hover:text-ink-1 transition-colors min-h-[44px]'>
                      <CopyOutlined /> Paste
                    </button>
                  </Tooltip>
                </div>
                {url && !isYtUrl(url) && (
                  <p className='mo-rise mt-1.5 text-[10px] font-mono text-rose-brand'>That doesn't look like a YouTube URL.</p>
                )}
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                <div>
                  <label className='block text-[11px] uppercase tracking-wider text-ink-2 mb-1.5'>Format</label>
                  <Segmented
                    block
                    value={format}
                    onChange={setFormat}
                    options={[
                      { value: 'mp4', label: <span className='inline-flex items-center gap-1.5'><VideoCameraOutlined /> MP4 · video</span> },
                      { value: 'mp3', label: <span className='inline-flex items-center gap-1.5'><CustomerServiceOutlined /> MP3 · audio</span> },
                    ]}
                  />
                </div>
                <div>
                  <label className='block text-[11px] uppercase tracking-wider text-ink-2 mb-1.5'>Quality</label>
                  <Select
                    size='large'
                    style={{ width: '100%' }}
                    value={quality}
                    onChange={setQuality}
                    options={qualities}
                  />
                </div>
              </div>

              {/* Worker selector is an advanced choice most users can't
                  make intelligently, so it sits inside a disclosure and
                  defaults to the 5090. */}
              <details className='text-[10px] font-mono text-ink-3'>
                <summary className='cursor-pointer hover:text-ink-2 select-none py-1'>
                  Advanced · worker = <span className='text-ink-2'>{worker === 'cobalt' ? 'Online' : '5090'}</span>
                </summary>
                <div className='mt-2'>
                  <Segmented
                    size='small'
                    value={worker}
                    onChange={setWorker}
                    options={[
                      { value: 'home',   label: <span className='inline-flex items-center gap-1.5'><ThunderboltOutlined /> 5090 (default)</span> },
                      { value: 'cobalt', label: <span className='inline-flex items-center gap-1.5'><CloudOutlined /> Online</span> },
                    ]}
                  />
                </div>
              </details>

              <Button
                variant='primary'
                onClick={onSubmit}
                loading={submitting}
                disabled={submitting || !url.trim() || !isYtUrl(url)}
                className='w-full min-h-[48px] rounded-full text-sm font-bold'>
                {submitting
                  ? 'Queuing…'
                  : (<><DownloadOutlined /> {`Download as ${format.toUpperCase()}${format === 'mp4' ? ` · ${quality === 'best' ? 'best quality' : quality + 'p'}` : ` · ${quality} kbps`}`}</>)}
              </Button>
              {worker === 'home' && (
                <div className='flex justify-center'>
                  <WorkerPulse className='wp-wrap' labels={{
                    online: '5090 online. Your download starts right after you press the button.',
                    busy: '5090 working. Your download is on its way.',
                    offline: "5090 offline. Your download waits and starts when it's back.",
                  }} />
                </div>
              )}
              {formError && <p key={formError} role='alert' className='mo-nudge text-xs text-rose-brand text-center break-words'>{formError}</p>}
              <p className='text-[11px] text-ink-3 text-center inline-flex items-center justify-center gap-1.5 w-full'>
                <LockOutlined aria-hidden /> File deletes from the server the moment you save it.
              </p>
            </div>

            {/* Ready-to-grab jobs (completed but the user hasn't saved yet) */}
            {readyJobs.length > 0 && (
              <div className='mo-rise glass-surface rounded-card p-5 sm:p-6'>
                <p className='text-[10px] uppercase tracking-wider text-ink-2 font-mono mb-3 inline-flex items-center gap-1.5'><CheckOutlined className='text-accent-emerald' /> Ready · click to save</p>
                <Arrive how='row' watch={readyJobs.map((j) => j.id).join()}>
                <ul className='space-y-2'>
                  {readyJobs.map(j => (
                    <li key={j.id} className='flex items-center justify-between gap-2 rounded-lg border border-accent-emerald/30 bg-accent-emerald/5 p-3 flex-wrap'>
                      <div className='min-w-0 flex-1'>
                        <div className='flex items-center gap-2 text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-0.5'>
                          <span>#{j.id}</span><span>·</span><span>{j.format}</span><span>·</span><span>{fmtBytes(j.fileSize)}</span>
                          {j.duration && <><span>·</span><span>{fmtDur(j.duration)}</span></>}
                        </div>
                        <p className='text-sm text-ink-1 font-mono line-clamp-2 [overflow-wrap:anywhere]' title={j.title || j.url}>{j.title || j.url}</p>
                      </div>
                      <a
                        href={ytdlFileUrl(j.id)}
                        onClick={(e) => save(e, j)}
                        className='text-sm font-bold px-5 py-2 rounded-lg border border-accent-emerald/50 bg-accent-emerald/15 text-ink-1 hover:bg-accent-emerald/25 min-h-[40px] inline-flex items-center gap-2'>
                        <DownloadOutlined /> Save
                      </a>
                    </li>
                  ))}
                </ul>
                </Arrive>
              </div>
            )}

            {/* Failed jobs — antd Alerts with a friendlier message + retry. */}
            {failedJobs.length > 0 && (
              <div className='glass-surface rounded-card p-5 sm:p-6'>
                <div className='flex items-center justify-between gap-2 mb-3'>
                  <p className='text-[10px] uppercase tracking-wider text-rose-brand font-mono inline-flex items-center gap-1.5'><CloseOutlined /> Failed · {failedJobs.length}</p>
                  <button
                    onClick={() => requestBulkDelete(failedJobs, 'Clear all failed')}
                    className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-3 py-1 rounded-lg border border-rose-brand/40 bg-rose-brand/10 text-rose-brand hover:bg-rose-brand/20 inline-flex items-center gap-1'>
                    <DeleteOutlined /> Clear all
                  </button>
                </div>
                <Arrive how='row' watch={failedJobs.map((j) => j.id).join()}>
                <div className='space-y-2'>
                  {failedJobs.map(j => {
                    const { title, detail } = humaniseError(j.error)
                    return (
                      <Alert
                        key={j.id}
                        type='error'
                        showIcon
                        message={
                          <div className='flex items-center justify-between gap-2 flex-wrap'>
                            <span className='font-semibold'>{title}</span>
                            <span className='min-w-0 text-[10px] font-mono uppercase tracking-wider opacity-70 [overflow-wrap:anywhere]'>#{j.id} · {j.format} · {j.quality}</span>
                          </div>
                        }
                        description={
                          <div className='space-y-1.5'>
                            <p className='text-xs break-words'>{detail}</p>
                            <p className='text-[10px] font-mono opacity-60 break-all'>{j.url}</p>
                          </div>
                        }
                        action={
                          <div className='flex flex-col gap-1.5 ml-2'>
                            <button
                              onClick={() => retry(j)}
                              disabled={submitting}
                              className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded-lg border border-accent/40 bg-accent/10 text-accent hover:bg-accent/20 inline-flex items-center gap-1'>
                              <ReloadOutlined /> Retry
                            </button>
                            <button
                              onClick={() => untrack(j.id)}
                              className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded-lg border border-line-strong hover:border-accent text-ink-2 hover:text-ink-1 transition-colors'>
                              Dismiss
                            </button>
                          </div>
                        }
                      />
                    )
                  })}
                </div>
                </Arrive>
              </div>
            )}

            {/* In-flight jobs — one card per job, polled together */}
            {inFlightJobs.length > 0 && (
              <div className='glass-surface rounded-card p-5 sm:p-6'>
                <div className='flex items-center justify-between gap-2 mb-3'>
                  <p className='text-[10px] uppercase tracking-wider text-accent font-mono inline-flex items-center gap-1.5'><ClockCircleOutlined /> In flight · {inFlightJobs.length}</p>
                  <button
                    onClick={() => requestBulkDelete(inFlightJobs, 'Cancel all')}
                    className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-3 py-1 rounded-lg border border-rose-brand/40 bg-rose-brand/10 text-rose-brand hover:bg-rose-brand/20 inline-flex items-center gap-1'>
                    <DeleteOutlined /> Cancel all
                  </button>
                </div>
                <Arrive watch={inFlightJobs.map((j) => j.id).join()}>
                <ul className='space-y-3'>
                  {inFlightJobs.map(j => (
                    <li key={j.id} className='rounded-lg border border-line bg-bg/40 p-3'>
                      <div className='flex items-center justify-between gap-2 mb-1.5'>
                        <span className='min-w-0 [overflow-wrap:anywhere] text-[10px] uppercase tracking-wider text-ink-3 font-mono'>#{j.id} · {j.format} · {j.quality}</span>
                        <StatusTag status={j.status} />
                      </div>
                      <p className='text-xs text-ink-1 font-mono line-clamp-2 [overflow-wrap:anywhere]' title={j.title || j.url}>{j.title || j.url}</p>
                      <Bar pct={j.progress} className='mt-2' />
                      <div className='flex items-center justify-between mt-1.5 text-[10px] font-mono text-ink-3 tabular-nums'>
                        <span>{j.status === 'queued' ? (j.worker === 'home' ? <WorkerWait inline className='font-sans' /> : 'Waiting for a free worker…') : <Roll quiet value={`${j.progress || 0}%`} />}</span>
                        <button onClick={() => requestDelete(j)} className='min-h-[44px] sm:min-h-[28px] text-rose-brand/80 hover:text-rose-brand inline-flex items-center gap-1'>
                          <DeleteOutlined /> cancel
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                </Arrive>
              </div>
            )}
          </div>

          {/* ── History sidebar ── */}
          <aside>
            <div className='glass-surface rounded-card p-4 sm:p-5'>
              <div className='flex items-center justify-between mb-2'>
                <h2 className='text-sm font-semibold tracking-wider uppercase text-ink-2'>Recent</h2>
                <button onClick={loadHistory}
                  className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded-lg border border-line hover:border-accent text-ink-2 inline-flex items-center gap-1'>
                  <ReloadOutlined /> Refresh
                </button>
              </div>
              {/* Bulk-clear bar — only shows when there's something to clear in this browser. */}
              {(() => {
                const mine = history.filter(j => trackedIds.includes(j.id))
                const completed = mine.filter(j => j.status === 'completed')
                const failed    = mine.filter(j => j.status === 'failed')
                const all       = mine
                if (!mine.length) return null
                return (
                  <div className='flex flex-wrap gap-1.5 mb-3'>
                    {completed.length > 0 && (
                      <button
                        onClick={() => requestBulkDelete(completed, 'Clear completed')}
                        className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded-lg border border-accent-emerald/40 bg-accent-emerald/10 text-ink-1 hover:bg-accent-emerald/20 inline-flex items-center gap-1'>
                        <CheckOutlined /> Clear {completed.length} done
                      </button>
                    )}
                    {failed.length > 0 && (
                      <button
                        onClick={() => requestBulkDelete(failed, 'Clear failed')}
                        className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded-lg border border-rose-brand/40 bg-rose-brand/10 text-rose-brand hover:bg-rose-brand/20 inline-flex items-center gap-1'>
                        <CloseOutlined /> Clear {failed.length} failed
                      </button>
                    )}
                    {all.length > 1 && (
                      <button
                        onClick={() => requestBulkDelete(all, 'Wipe all my jobs')}
                        className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded-lg border border-rose-brand/60 bg-rose-brand/15 text-rose-brand hover:bg-rose-brand/25 inline-flex items-center gap-1'>
                        <DeleteOutlined /> Wipe all {all.length}
                      </button>
                    )}
                  </div>
                )
              })()}
              {feed.stale && (
                <p role='alert' className='py-3 text-xs text-rose-brand text-center'>Couldn&apos;t load the list. Trying again…</p>
              )}
              <div className='lg:-mx-2 lg:max-h-[70vh] lg:overflow-y-auto lg:px-2' data-lenis-prevent>
              <AutoLoad
                feed={feed} as='ul' how='right' unit={['download', 'downloads']} first={4} className='space-y-2'
                skeleton={<div className='space-y-2 p-3'><Bone className='h-2.5 w-1/4' /><Bone className='h-3 w-4/5' /><Bone className='h-2.5 w-1/3' /></div>}
                empty={
                  <div className='py-6 text-center'>
                    <VideoCameraOutlined aria-hidden className='text-2xl text-ink-3 mb-1.5' />
                    <p className='text-xs text-ink-3'>Nothing yet — paste a YouTube link above.</p>
                  </div>
                }
              >
                {history.map(j => (
                  <li key={j.id} className='rounded-lg border border-line bg-bg/40 p-3 hover:border-line-strong transition-colors'>
                    <div className='flex items-center justify-between gap-2 mb-1'>
                      <span className='min-w-0 [overflow-wrap:anywhere] text-[10px] uppercase tracking-wider text-ink-3 font-mono'>#{j.id} · {j.format}</span>
                      <StatusTag status={j.status} />
                    </div>
                    <p className='text-xs text-ink-1 font-mono line-clamp-2 [overflow-wrap:anywhere]' title={j.title || j.url}>{j.title || j.url}</p>
                    {j.status === 'processing' && (
                      <Bar pct={j.progress} className='mt-1.5' />
                    )}
                    <div className='flex items-center justify-between gap-2 mt-2'>
                      <span className='text-[10px] font-mono text-ink-3 tabular-nums'>
                        {j.fileSize ? fmtBytes(j.fileSize) : `${j.progress || 0}%`}
                        {j.duration ? <> · {fmtDur(j.duration)}</> : null}
                      </span>
                      <div className='flex items-center gap-1'>
                        {j.status === 'completed' && j.hasFile && (
                          <a
                            href={ytdlFileUrl(j.id)}
                            onClick={(e) => save(e, j)}
                            title='Download'
                            aria-label={`Download #${j.id}`}
                            className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded border border-accent-emerald/40 bg-accent-emerald/10 text-ink-1 hover:bg-accent-emerald/20 inline-flex items-center gap-1'>
                            <DownloadOutlined />
                          </a>
                        )}
                        <button
                          onClick={() => requestDelete(j)}
                          title='Remove'
                          aria-label={`Remove #${j.id}`}
                          className='min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-0 text-[10px] font-semibold px-2 py-1 rounded border border-rose-brand/40 bg-rose-brand/10 text-rose-brand hover:bg-rose-brand/20 inline-flex items-center gap-1'>
                          <DeleteOutlined />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </AutoLoad>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}

function Bar({ pct = 0, className = '' }) {
  return (
    <div role='progressbar' aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct || 0} className={`h-1.5 rounded-full overflow-hidden bg-surface-2 ${className}`}>
      <Fill pct={pct} className='bg-accent' />
    </div>
  )
}

function StatusTag({ status }) {
  const map = {
    queued:     { color: 'default', label: 'Queued' },
    processing: { color: 'processing', label: 'Downloading' },
    completed:  { color: 'success', label: 'Ready' },
    failed:     { color: 'error', label: 'Failed' },
  }
  const m = map[status] || { color: 'default', label: status || 'Unknown' }
  return <Tag key={status} color={m.color} className='mo-pop !text-[10px] !uppercase !tracking-wider !m-0 !text-ink-1'>{m.label}</Tag>
}

function StatBubble({ icon, label, value, accent = 'gray' }) {
  const accents = {
    gray:    'text-ink-1',
    emerald: 'text-ink-1',
    amber:   'text-accent',
  }
  return (
    <div className='rounded-card glass-surface px-2 py-2.5 sm:px-3'>
      <div className='flex items-center gap-1.5 text-[10px] uppercase tracking-normal text-ink-3 sm:tracking-wider'>
        {icon} {label}
      </div>
      <div className={`text-xl font-bold mt-0.5 ${accents[accent]}`}><Roll value={value} /></div>
    </div>
  )
}
