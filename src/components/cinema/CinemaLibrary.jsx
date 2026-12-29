import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CaretRightFilled, CheckOutlined, DeleteOutlined, DownloadOutlined, PauseOutlined, ReloadOutlined } from '@ant-design/icons'
import { cancelCinemaRender, deleteCinemaRender, getCinemaDiskStats, listCinemaRenders } from '../../api/ai'
import { notice } from '../../lib/notice'
import { pollBeside, sseSupported, watchJobEvents } from '../../lib/jobWatcher'
import { plainLog } from '../aiVideo/logText'
import { useDialog } from '../aiVideo/StudioTheme'
import { Button, NearVideo } from '../ui'
import { Arrive, Roll } from '../redesign/motion'
import '../../styles/cinema.css'

// The renders that are not finished: open, cancel or delete them. A runaway
// render can be stopped here, which matters on Hunyuan, where one shot can take
// the whole card. Asks every 4 s while something runs and every 20 s when only
// failed or cancelled rows are left. Not shown when there is nothing to do.
const PLAIN = { queued: 'Waiting for its turn', processing: 'Rendering', rendering: 'Rendering', extracting: 'Taking the last frame', uploading: 'Passing the frame on', combining: 'Joining the shots', failed: 'Failed', cancelled: 'Cancelled' }

export function ActiveRendersPanel({ refreshKey, onChanged }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(null)   // renderId mid-action
  const navigate = useNavigate()
  const dialog = useDialog()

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
      if (failsRef.current === 5) notice.error('No answer from the server. Still trying.')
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
    dialog.confirm({
      title: 'Cancel this render?',
      content: 'The shot that is being made now still finishes, no new one is started. You can go on later from the last finished shot.',
      okText: 'Cancel render', cancelText: 'Back',
      okButtonProps: { danger: true }, focusable: { autoFocusButton: 'cancel' },
      centered: true,
      onOk: async () => {
        setActing(row.renderId)
        const { data, error: err } = await cancelCinemaRender(row.renderId)
        setActing(null)
        if (err) { notice.error(`Cancel failed: ${err}`); return }
        notice.success(data?.cancelledShotJobs?.length ? `Cancelled, ${data.cancelledShotJobs.length} waiting shots taken out of the queue` : 'Cancelled')
        load()
        onChanged?.()
      },
    })
  }

  const onPurge = (row) => {
    dialog.confirm({
      title: 'Delete this render?',
      content: 'The project and its planned shots stay. If the render still runs, cancel it first: deleting does not stop it.',
      okText: 'Delete', cancelText: 'Back',
      okButtonProps: { danger: true }, focusable: { autoFocusButton: 'cancel' },
      centered: true,
      onOk: async () => {
        setActing(row.renderId)
        const { error: err } = await deleteCinemaRender(row.renderId)
        setActing(null)
        if (err) { notice.error(`Delete failed: ${err}`); return }
        notice.success('Render deleted')
        load()
        onChanged?.()
      },
    })
  }

  return (
    <section aria-label="Renders in the works" className="vs-panel mb-12">
      <div className="vs-part flex items-center justify-between gap-4 !pb-2">
        <h2 className="text-2xl font-semibold tracking-tight text-ink-1">In the works</h2>
        <Button size="large" variant="subtle" onClick={load} disabled={loading} icon={<ReloadOutlined />}>Refresh</Button>
      </div>
      <Arrive watch={rows.map((r) => r.renderId).join()}>
        <ul className="divide-y divide-line px-5 pb-3 sm:px-6">
          {rows.map((r) => {
            const total = r.shotCount || 0
            const done = Math.min(r.shotJobIds?.filter(Boolean).length || 0, total)
            const live = ACTIVE_STATES.includes(r.status)
            const state = live && PLAIN[r.phase] ? r.phase : r.status
            return (
              <li key={r.renderId} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="flex flex-wrap items-baseline gap-x-3 text-[17px] font-semibold text-ink-1">
                    <span key={state} className={live ? 'mo-pop' : 'mo-pop text-rose-brand'}>{PLAIN[state] || state}</span>
                    <span className="text-[15px] font-normal tabular-nums text-ink-2">shot <Roll quiet value={done} /> of {total}{r.beastModel ? `, ${r.beastModel}` : ''}</span>
                  </p>
                  {/* one frame per shot, lit once it is under way */}
                  <div aria-hidden className="film-frames mt-2.5" data-live={live || undefined}>
                    {Array.from({ length: total }, (_, i) => <i key={i} data-on={i < done || undefined} />)}
                  </div>
                  {r.error && <p className="mt-2 break-words text-sm leading-snug text-ink-1">{plainLog(r.error)}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button size="large" onClick={() => navigate(`/ai/video/cinema/render/${r.renderId}`)}>Open</Button>
                  {live && <Button size="large" variant="subtle" onClick={() => onCancel(r)} disabled={acting === r.renderId}>Cancel</Button>}
                  <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={() => onPurge(r)} disabled={acting === r.renderId}
                    title="Delete this render" aria-label="Delete this render" icon={<DeleteOutlined />} />
                </div>
              </li>
            )
          })}
        </ul>
      </Arrive>
    </section>
  )
}

export function CinemaDiskStatsBanner({ refreshKey }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    let cancelled = false
    getCinemaDiskStats().then(({ data }) => { if (!cancelled) setStats(data || null) })
    return () => { cancelled = true }
  }, [refreshKey])
  const total = stats?.total || { count: 0, bytes: 0 }
  if (!total.count) return null
  const mb = (total.bytes || 0) / (1024 * 1024)
  return (
    <p className="mt-10 text-center text-[15px] text-ink-2" title="Films joined in the Combine tab are not counted">
      <Roll value={total.count.toLocaleString()} /> finished film{total.count === 1 ? '' : 's'}, <Roll value={mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`} /> on disk
    </p>
  )
}

const STATE = { planning: ['Planned', 'var(--cat-ai)'], rendering: ['Rendering', 'var(--cat-eng)'], failed: ['Failed', 'var(--rose)'] }

export function CinemaCard({ item, selectMode, checked, onToggleSelect, onDelete }) {
  const video = useRef(null)
  const [playing, setPlaying] = useState(false)   // with sound, by its button
  // The server gives the joined film as a path of its own.
  const film = item.status === 'completed' && item.outputUrl
    ? (item.outputUrl.startsWith('http') ? item.outputUrl : `${import.meta.env.VITE_BE_URL || ''}${item.outputUrl}`)
    : null
  const [word, hue] = STATE[item.status] || [item.status, 'var(--cat-ai)']
  const page = `/ai/video/cinema/${encodeURIComponent(item.projectId)}`

  const toggle = () => {
    const v = video.current?.querySelector('video')
    if (!v) return
    if (playing) { v.pause(); setPlaying(false); return }
    v.muted = false
    v.play().then(() => setPlaying(true)).catch(() => {})
  }
  const preview = (on) => {
    const v = video.current?.querySelector('video')
    if (!v || playing) return
    if (!on) { v.pause(); return }
    v.muted = true
    v.play().catch(() => {})
  }

  return (
    <article className="vs-job group" data-checked={checked || undefined} onMouseEnter={() => preview(true)} onMouseLeave={() => preview(false)}>
      <div ref={video} data-theme="dark" className="vs-job-pic" style={{ '--hue': hue }}>
        <Link to={page} aria-label={`Open the film: ${item.masterPrompt}`} className="block h-full w-full">
          {film
            ? <NearVideo src={`${film}#t=0.1`} className="h-full w-full object-cover" muted loop playsInline preload="metadata" poster={item.heroImageUrl || undefined} />
            : (
              <>
                {item.heroImageUrl && <img src={item.heroImageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
                <span className="vs-job-wait"><span className="relative text-lg font-semibold text-ink-1">{word}</span></span>
              </>
            )}
        </Link>
        {film && !selectMode && (
          <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play here, with sound'} title={playing ? 'Pause' : 'Play here, with sound'}
            className="vs-job-btn left-3" data-on={playing || undefined}>
            {playing ? <PauseOutlined /> : <CaretRightFilled />}
          </button>
        )}
        {selectMode && (
          <button type="button" onClick={onToggleSelect} aria-pressed={!!checked} aria-label={checked ? 'Unselect' : 'Select'} className="absolute inset-0">
            <span aria-hidden className="vs-job-btn left-3" data-on={checked || undefined} style={{ opacity: 1 }}>
              {checked ? <CheckOutlined className="mo-pop" /> : <span className="h-5 w-5 rounded-md border-2 border-white/90" />}
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2.75em] break-words text-[15px] leading-snug text-ink-1" title={item.masterPrompt}>{item.masterPrompt}</p>
      <div className="mt-1 flex min-h-[44px] items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-ink-2">{item.shotCount} shots, {item.shotCount * (item.durationPerShot || 5)} s, {item.aspectRatio}</p>
        {!selectMode && (
          <div className="-mr-3 flex shrink-0">
            {film && <Button size="large" variant="subtle" className="!w-11 !px-0" href={film} title="Save MP4" aria-label="Save MP4" icon={<DownloadOutlined />} />}
            {onDelete && <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={onDelete} title="Delete this project" aria-label="Delete this project" icon={<DeleteOutlined />} />}
          </div>
        )}
      </div>
    </article>
  )
}
