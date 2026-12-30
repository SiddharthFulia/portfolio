// What the picture of a video shows while there is no video: where its job
// stands, in words, and the frame filling up as the render moves on.
import { progressOf } from '../../lib/jobProgress'
import { Fill, Roll } from '../redesign/motion'
import { plainLog } from './logText'
import { unparsed } from '../../lib/plainError'
import '../../styles/video-studio.css'

const STATE = {
  queued:     { word: 'In the queue', hue: 'var(--cat-ai)' },
  processing: { word: 'Rendering',    hue: 'var(--cat-eng)' },
  failed:     { word: 'Failed',       hue: 'var(--rose)' },
}

export default function JobTile({ job }) {
  const { word, hue } = STATE[job.status] || { word: job.status, hue: STATE.queued.hue }
  const { pct, step } = job.status === 'processing' ? progressOf(job) : { pct: null, step: '' }
  const note = job.status === 'failed' ? unparsed(job.error) || 'No reason was given.' : plainLog(job.progressMessage) || step
  return (
    <span data-theme="dark" className="vs-job-wait" style={{ '--hue': hue }}>
      {pct != null && <span aria-hidden className="mo-frames absolute inset-0 opacity-30"><Fill pct={pct} className="bg-accent-cyan" /></span>}
      <span className="relative text-lg font-semibold tabular-nums text-ink-1">{word}{pct != null && <> <Roll quiet value={`${pct}%`} /></>}</span>
      {note && <span className="relative mt-1 line-clamp-3 max-w-full break-words text-sm leading-snug text-ink-1" title={note}>{note}</span>}
    </span>
  )
}
