// What the tile of a video shows while there is no video: where its job stands.
// Fills its frame; the corners stay free for the labels of the card.
import { ClockCircleOutlined, WarningOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { progressOf } from '../../lib/jobProgress'
import { Fill, Roll } from '../redesign/motion'

const Mark = ({ children, className = '' }) => (
  <span aria-hidden className={`flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface-1 text-lg ${className}`}>{children}</span>
)

export default function JobTile({ job }) {
  if (job.status === 'failed') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-accent-rose/[0.07] px-3 py-10 text-center">
        <Mark className="text-rose-brand"><WarningOutlined /></Mark>
        <p className="text-sm font-semibold text-ink-1">Failed</p>
        <p className="line-clamp-4 max-w-full break-words text-xs leading-snug text-ink-2" title={job.error || undefined}>{job.error || 'The render stopped without a reason.'}</p>
      </div>
    )
  }
  const queued = job.status !== 'processing'
  const { pct, step } = queued ? { pct: null, step: '' } : progressOf(job)
  const note = queued ? 'Waiting for its turn' : step || job.progressMessage
  return (
    <div className={`relative flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-2/60 px-3 py-10 text-center ${pct == null ? 'mo-sweep' : ''}`}>
      {/* the tile is exposed frame by frame as the render moves on */}
      {pct != null && <div aria-hidden className="mo-frames absolute inset-0 opacity-[0.1]"><Fill pct={pct} className="bg-accent-cyan" /></div>}
      {pct == null
        ? <Mark className={queued ? 'text-ink-2' : 'text-accent'}>{queued ? <ClockCircleOutlined /> : <VideoCameraOutlined />}</Mark>
        : <p className="relative text-4xl leading-none text-accent"><span className="serif-accent tabular-nums"><Roll quiet value={pct} />%</span></p>}
      <p className="relative text-sm font-semibold text-ink-1">{queued ? 'Queued' : 'Rendering'}</p>
      {note && <p className="relative line-clamp-3 max-w-full break-words text-xs leading-snug text-ink-2">{note}</p>}
    </div>
  )
}
