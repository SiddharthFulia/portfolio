// /yt-dl — paste a YouTube link, pick format + quality, download.
//
// The BE wraps yt-dlp; this page just submits a job and polls until
// the file is ready. As soon as the user downloads the file, the BE
// deletes it from disk (privacy). A daily cron sweeps anything left
// over after 48h.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Dropdown, Input, Modal } from 'antd'
import { CloseOutlined, DownOutlined, ReloadOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { ytdlCreate, ytdlList, ytdlDelete, ytdlFileUrl } from '../api/ai'
import useQueryState from '../hooks/useQueryState'
import { sseSupported, watchJobEvents, pollBeside } from '../lib/jobWatcher'
import { notice } from '../lib/notice'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import EmptyState from '../components/redesign/studio/EmptyState'
import Studio, { Bench, Choices, Heading, More, nudge } from '../components/studio/Studio'
import { AutoLoad, Bone, Button, WorkerPulse, useAutoLoad } from '../components/ui'
import DownloadRow, { fmtBytes } from '../components/ytdl/DownloadRow'
import Screen, { videoId } from '../components/ytdl/Screen'
import { useVault } from '../contexts/VaultContext'
import { useWorkerBusy } from '../hooks/useWorkerStatus'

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

const FORMATS = [{ key: 'mp4', label: 'Video' }, { key: 'mp3', label: 'Only the sound' }]
const AUDIO_QUALITIES = [
  { value: '128', label: '128 kbps', side: '10 MB for 10 min', text: 'Small, fine for speech.' },
  { value: '192', label: '192 kbps', side: '14 MB for 10 min', text: 'A good middle.' },
  { value: '320', label: '320 kbps', side: '24 MB for 10 min', text: 'The most an MP3 can hold.' },
]
const VIDEO_QUALITIES = [
  { value: '360',  label: '360p', side: '50 MB for 10 min', text: 'Light, for a slow line.' },
  { value: '720',  label: '720p', side: '150 MB for 10 min', text: 'Sharp on a phone or laptop.' },
  { value: '1080', label: '1080p', side: '400 MB for 10 min', text: 'Full HD, for a large screen.' },
  { value: 'best', label: 'Best there is', text: '4K when YouTube has it. These files are large.' },
]
const WORKERS = [
  { value: 'home', label: 'My own machine', text: 'The usual way.' },
  { value: 'cobalt', label: 'An online service', text: 'It refuses most YouTube links by now.' },
]

// Same rule as the server, so a link that passes here isn't refused there.
const isYtUrl = (s) => /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be)\/.+/i.test((s || '').trim())

export default function YoutubeDl() {
  const [url, setUrl] = useState('')
  // Format / quality / worker mirrored to URL so refresh restores the
  // same "mp4, 720p, cobalt" combo the user picked.
  const [format,  setFormat]  = useQueryState('format',  'mp4', { allowed: ['mp4', 'mp3'] })
  const [pickedQuality, setQuality] = useQueryState('quality', '720', { allowed: [...AUDIO_QUALITIES, ...VIDEO_QUALITIES].map(q => q.value) })
  // Each format has its own list: switching format falls back to its default.
  const qualities = format === 'mp3' ? AUDIO_QUALITIES : VIDEO_QUALITIES
  const quality = qualities.some(q => q.value === pickedQuality) ? pickedQuality : (format === 'mp3' ? '320' : '720')
  // worker: 'home' (5090 worker on a residential IP, default) | 'cobalt'
  // (online API — the public one dropped YouTube, so it needs a self-hosted one)
  const [worker, setWorker] = useQueryState('worker', 'home', { allowed: ['home', 'cobalt'] })
  const [submitting, setSubmitting] = useState(false)
  const [wrong, setWrong] = useState(false)
  const field = useRef(null)
  const [formError, setFormError] = useState('')
  // Job IDs submitted from THIS browser. Persisted in localStorage so a
  // refresh shows the user's own in-flight downloads without surfacing
  // jobs submitted by anyone else who happens to hit the BE.
  const [trackedIds, setTrackedIds] = useState(loadTracked)
  const { isUnlocked } = useVault()
  // Not Modal.confirm: that one knows no theme and is white on the dark page.
  const [dialog, dialogs] = Modal.useModal()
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

  const change = (value) => { setUrl(value); setFormError(''); setWrong(false) }

  const handlePaste = async () => {
    try {
      const txt = await navigator.clipboard.readText()
      if (txt.trim()) change(txt.trim())
      else notice.info('Nothing to paste')
    } catch {
      notice.info('Your browser does not allow it here. Use Ctrl or Cmd and V.')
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
    if (submitting) return
    if (!isYtUrl(trimmed)) {
      setWrong(true)
      nudge(field.current)
      field.current.querySelector('input').focus()
      return
    }
    if (await submitJob({ url: trimmed, format, quality, worker })) setUrl('')
  }

  // This browser no longer waits for it. The server's row stays.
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

  // A failed one has no file to lose, so this does not ask.
  const dismiss = async (job) => {
    const { error } = await ytdlDelete(job.id)
    if (error) { notice.error(`Couldn't remove it: ${error}`); return }
    untrack(job.id)
    loadHistory()
  }

  // Asked first, so a tap on the wrong row costs nothing.
  const requestDelete = (job) => {
    const isCancel = job.status === 'queued' || job.status === 'processing'
    dialog.confirm({
      title: isCancel ? 'Cancel this download?' : 'Remove this download?',
      content: (
        <div className='text-sm leading-relaxed text-ink-2'>
          <p className='line-clamp-2 font-medium text-ink-1 [overflow-wrap:anywhere]'>{job.title || job.url}</p>
          <p className='mt-1'>{isCancel ? 'What is here so far is lost.' : 'It leaves the list, and its file leaves the server.'}</p>
        </div>
      ),
      okText: isCancel ? 'Cancel it' : 'Remove',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      focusable: { autoFocusButton: 'cancel' },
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

  // Several at once. The confirm says how many of each, so running downloads
  // are not thrown away by accident.
  const requestBulkDelete = (jobs, verb) => {
    if (!jobs.length) return
    const NAMES = { queued: 'waiting', processing: 'running', completed: 'finished', failed: 'failed' }
    const counts = jobs.reduce((acc, j) => { acc[j.status] = (acc[j.status] || 0) + 1; return acc }, {})
    const breakdown = Object.entries(counts).map(([k, v]) => `${v} ${NAMES[k] || k}`).join(', ')
    dialog.confirm({
      title: `${verb} ${jobs.length} ${jobs.length === 1 ? 'download' : 'downloads'}?`,
      content: <p className='text-sm leading-relaxed text-ink-2'>{breakdown}. They leave the list, and their files leave the server.</p>,
      okText: `${verb} ${jobs.length === 1 ? 'it' : 'them'}`,
      okButtonProps: { danger: true },
      cancelText: 'Back',
      focusable: { autoFocusButton: 'cancel' },
      centered: true,
      width: 460,
      onOk: async () => {
        const ids = jobs.map(j => j.id)
        // All at once, they don't depend on each other.
        const results = await Promise.all(ids.map(id => ytdlDelete(id)))
        const failed = results.filter(r => r.error)
        const gone = ids.filter((_, i) => !results[i].error)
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
  // With the vault open the list has everybody's downloads. The bulk actions
  // only ever touch the ones of this browser.
  const own = isUnlocked ? history.filter(j => trackedIds.includes(j.id)) : history
  const by = (...states) => own.filter(j => states.includes(j.status))
  const clears = [
    { key: 'done', verb: 'Remove', jobs: by('completed'), label: 'Remove finished' },
    { key: 'failed', verb: 'Remove', jobs: by('failed'), label: 'Remove failed' },
    { key: 'live', verb: 'Cancel', jobs: by('queued', 'processing'), label: 'Cancel running' },
    { key: 'all', verb: 'Remove', jobs: own, label: 'Remove all' },
  ].filter(c => c.jobs.length && (c.key !== 'all' || c.jobs.length > 1))

  const size = useMemo(() => fmtBytes(history.reduce((sum, j) => sum + (j.status === 'completed' ? j.fileSize || 0 : 0), 0)), [history])
  const total = feed.total ?? history.length
  const label = format === 'mp3' ? `${quality} kbps` : quality === 'best' ? 'best there is' : `${quality}p`
  const id = videoId(url)

  return (
    <Studio hues={['var(--cat-tool)', 'var(--accent)']}>
      {dialogs}
      <Heading title='Paste a link, *keep the file*'
        intro='Any YouTube video, or only its sound. The file leaves the server as soon as you have saved it.' />

      <div ref={field} className='mt-8 sm:mt-10'>
        <div className='yt-link' data-bad={wrong || undefined}>
          <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden><path d='M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4L12 18.4' /></svg>
          <Input variant='borderless' value={url} onChange={(e) => change(e.target.value)} onPressEnter={onSubmit}
            type='url' inputMode='url' autoComplete='off' placeholder='youtube.com/watch?v=...' aria-label='YouTube link'
            aria-invalid={wrong || undefined} aria-describedby='yt-link-note' />
          {url
            ? <Button variant='subtle' className='st-tool' icon={<CloseOutlined />} aria-label='Clear the link' title='Clear the link' onClick={() => change('')} />
            : <Button className='min-h-[48px] !px-5 font-semibold' onClick={handlePaste}>Paste</Button>}
        </div>
        <p id='yt-link-note' role={wrong || formError ? 'alert' : undefined} className='mt-2 min-h-[22px] pl-1 text-sm leading-relaxed text-rose-brand break-words'>
          {wrong ? (url.trim() ? 'That is not a YouTube link.' : 'Paste a YouTube link first.') : formError}
        </p>
      </div>

      <div className='mt-4'>
        <Bench deck={<Screen id={id} format={format} quality={quality} />}>
          <CategoryRail label='What to keep' options={FORMATS} value={format} onChange={setFormat} />
          <Choices key={format} label='Quality' value={quality} onChange={setQuality} options={qualities} />
          <div>
            <Button variant='primary' className='st-go' loading={submitting} onClick={onSubmit}>
              {submitting ? 'Sending' : <>Download {format.toUpperCase()}<span className='st-time ml-2'>{label}</span></>}
            </Button>
            {worker === 'home' && (
              <div className='mt-3 flex justify-center'>
                <WorkerPulse className='wp-wrap' labels={{
                  online: '5090 online. It starts right away.',
                  busy: '5090 working. Yours is next.',
                  offline: "5090 offline. It waits and starts when it's back.",
                }} />
              </div>
            )}
          </div>
          <More label='Who fetches it' note={worker === 'cobalt' ? 'an online service' : 'my own machine'} open={worker === 'cobalt'}>
            <Choices label='Who fetches it' value={worker} onChange={setWorker} options={WORKERS} />
          </More>
        </Bench>
      </div>

      <section className='mt-16 sm:mt-24' aria-labelledby='yt-list'>
        <div className='mb-5 flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h2 id='yt-list' className='!text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] !tracking-[-0.035em]'>Your downloads</h2>
            {history.length > 0 && <p className='mt-1.5 text-[15px] tabular-nums text-ink-2'>{total} {isUnlocked ? 'from everyone' : 'from this browser'}{size ? `, ${size} in all` : ''}</p>}
          </div>
          <div className='flex items-center gap-2'>
            <Button variant='subtle' className='st-tool' icon={<ReloadOutlined />} title='Refresh' aria-label='Refresh the list' onClick={loadHistory} />
            {clears.length > 0 && (
              <Dropdown trigger={['click']} placement='bottomRight' menu={{
                items: clears.map(c => ({ key: c.key, label: `${c.label} (${c.jobs.length})`, danger: c.key === 'all' })),
                onClick: ({ key }) => { const c = clears.find(x => x.key === key); requestBulkDelete(c.jobs, c.verb) },
              }}>
                <Button className='min-h-[44px]'>Clean up <DownOutlined className='text-xs' /></Button>
              </Dropdown>
            )}
          </div>
        </div>
        {feed.stale && <p role='alert' className='mb-3 text-sm text-rose-brand'>Couldn&apos;t load the list. Trying again.</p>}
        <AutoLoad
          feed={feed} as='ul' how='right' unit={['download', 'downloads']} first={2} className='space-y-3'
          skeleton={<Bone className='!h-[132px] w-full !rounded-[22px]' />}
          empty={<EmptyState icon={<VideoCameraOutlined />} title='Nothing here yet' hint='Your downloads show up here with their progress. Only this browser can see them.' />}
        >
          {history.map(j => (
            <DownloadRow key={j.id} job={j} mine={own.includes(j)} busy={submitting}
              onSave={save} onRetry={retry} onDismiss={dismiss} onRemove={requestDelete} />
          ))}
        </AutoLoad>
      </section>
    </Studio>
  )
}
