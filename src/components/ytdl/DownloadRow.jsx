// One download of this browser: running, ready, failed, or already saved.
import { useState } from 'react'
import { CustomerServiceOutlined, DeleteOutlined, DownloadOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { ytdlFileUrl } from '../../api/ai'
import { Roll } from '../redesign/motion'
import { Button, WorkerWait } from '../ui'
import OrderLog from '../order/OrderLog'
import { videoId } from './Screen'
import { unparsed } from '../../lib/plainError'
import './ytdl.css'

export const fmtBytes = (n) => {
  if (!n) return null
  const mb = n / (1024 * 1024)
  return mb < 1024 ? `${mb.toFixed(mb < 10 ? 1 : 0)} MB` : `${(mb / 1024).toFixed(2)} GB`
}
const fmtDur = (s) => {
  if (!s) return null
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(Math.floor(s % 60)).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}
const fmtQuality = ({ format, quality }) => (!quality ? null : format === 'mp3' ? `${quality} kbps` : quality === 'best' ? 'best quality' : `${quality}p`)

// yt-dlp's error lines are noisy ("ERROR: [youtube] ID: Sign in to confirm…").
// The known ones get a sentence of their own, the rest is shown without the noise.
const reason = (raw) => {
  const text = unparsed(String(raw || '')).trim()
  if (!text) return ['Download failed', '']
  if (/Sign in to confirm you.?re not a bot/i.test(text)) return ['YouTube blocked the request', 'This video is limited by age, region or membership, and the server cannot pass that. Open the link in your browser to see which one it is.']
  if (/Video unavailable/i.test(text)) return ['The video is gone', 'YouTube says it was removed or is private.']
  if (/Premieres in/i.test(text) || /upcoming/i.test(text)) return ['It has not started yet', 'Come back when the premiere is over.']
  if (/yt-dlp not available/i.test(text)) return ['The server is not set up', 'It is missing the download tools. Tell Siddharth, please.']
  if (/Cobalt no longer accepts/i.test(text)) return ['The online service refused it', 'It no longer takes YouTube links. Try again uses my own machine instead.']
  return ['Download failed', text.replace(/^ERROR:\s*\[[^\]]+\]\s*[A-Za-z0-9_-]+:\s*/i, '').slice(0, 400)]
}

function Thumb({ job, pct }) {
  const [broken, setBroken] = useState(false)
  const id = videoId(job.url)
  const src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
  const icon = job.format === 'mp3' ? <CustomerServiceOutlined /> : <VideoCameraOutlined />
  if (!id || broken) return <div className="yt-thumb" aria-hidden>{icon}</div>
  return (
    <div className="yt-thumb" aria-hidden style={{ '--pct': pct }}>
      <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} />
      {pct != null && <><img src={src} alt="" /><i /></>}
    </div>
  )
}

export default function DownloadRow({ job, mine, busy, onSave, onRetry, onDismiss, onRemove }) {
  const live = job.status === 'queued' || job.status === 'processing'
  const ready = job.status === 'completed' && job.hasFile
  const failed = job.status === 'failed'
  const state = live ? 'live' : ready ? 'ready' : failed ? 'failed' : 'saved'
  const pct = Math.max(0, Math.min(100, job.progress || 0))
  const name = job.title || job.url.replace(/^https?:\/\/(www\.|m\.)?/i, '')
  const [why, detail] = failed ? reason(job.error) : []
  const facts = [(job.format || '').toUpperCase(), fmtQuality(job), fmtBytes(job.fileSize), fmtDur(job.duration)].filter(Boolean).join(', ')

  return (
    <li className="yt-row" data-state={state}>
      <Thumb job={job} pct={live ? pct : undefined} />
      <div className="min-w-0">
        <p className="line-clamp-2 text-base font-semibold leading-snug text-ink-1 [overflow-wrap:anywhere] sm:text-[17px]" title={name}>{name}</p>
        <p className="mt-1 text-sm tabular-nums text-ink-2">{facts}</p>
        {live && (
          <div className="mt-1.5 text-sm text-ink-1" role="progressbar" aria-label={`Download of ${name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            {job.status === 'processing' ? <><b className="text-lg font-semibold tabular-nums"><Roll quiet value={`${pct}%`} /></b> here</>
              : job.worker === 'home' ? <WorkerWait inline source="download" /> : 'Waiting for a free place'}
          </div>
        )}
        {failed && mine && (
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]"><b className="font-semibold st-bad">{why}.</b> {detail}</p>
        )}
        {failed && !mine && <p className="mt-1.5 text-sm st-bad">{why}</p>}
        {state === 'saved' && <p className="mt-1.5 text-sm text-ink-2">Saved, the file is off the server.</p>}
      </div>
      {mine && job.worker === 'home' && (live || failed) && <OrderLog className="yt-log" queue="download" job={job.id} state={job.status} />}
      <div className="yt-acts">
        {ready && <Button variant="primary" className="min-h-[48px] !px-6 font-semibold" icon={<DownloadOutlined />} href={ytdlFileUrl(job.id)} onClick={(e) => onSave(e, job)}>Save</Button>}
        {failed && <Button className="min-h-[48px] !px-5 font-semibold" disabled={busy} onClick={() => onRetry(job)}>Try again</Button>}
        {failed && mine && <Button variant="subtle" className="st-link" onClick={() => onDismiss(job)}>Dismiss</Button>}
        {state === 'saved' && <Button className="min-h-[44px]" disabled={busy} onClick={() => onRetry(job)}>Get it again</Button>}
        {live && <Button className="min-h-[44px]" onClick={() => onRemove(job)}>Cancel</Button>}
        {!live && !(failed && mine) && <Button variant="subtle" className="st-tool" icon={<DeleteOutlined />} title="Remove from the list" aria-label={`Remove ${name}`} onClick={() => onRemove(job)} />}
      </div>
    </li>
  )
}
