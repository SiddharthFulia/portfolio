// One model on the wall of the library. It stands there as itself: a still that
// is taken when the tile comes near the screen (modelStills), which starts to
// turn while it is pointed at. Without one, the picture it was made from, or an
// uncut block in place of it.
import { memo, useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import { Fill } from '../redesign/motion'
import { progressOf } from '../../lib/jobProgress'
import { blockFor, canDraw, stillOf } from './modelStills'
import { isLive, makerOf, stepOf, whyFailed } from './modelWords'

export const ModelMark = ({ state }) => (
  <svg viewBox="0 0 48 48" aria-hidden className="wall-mark" data-state={state}
    fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
    <path d="M24 4 41.3 14v20L24 44 6.700 34V14Z" />
    <path d="M24 14.500 33.200 30.500H14.800Z" fill="currentColor" fillOpacity="0.14" />
    <path d="M24 4v10.500M6.700 14 24 14.500 41.300 14M6.700 14l8.100 16.500L6.700 34M41.300 14l-8.100 16.500 8.100 3.500M14.800 30.500 24 44l9.200-13.500" strokeOpacity="0.6" />
  </svg>
)

const secondsSince = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso)) / 1000))

/** How far a job is: a bar and its step, or what it waits for. */
export function Progress({ row, waits, large = false }) {
  const working = row.status === 'processing'
  const [, tick] = useState(0)
  useEffect(() => {
    if (!working || !row.startedAt) return undefined
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [working, row.startedAt])
  if (!working) return <span className={`wall-state ${large ? 'text-[16px]' : ''}`}>{waits}</span>
  const { pct, step } = progressOf(row)
  const time = row.startedAt ? `${secondsSince(row.startedAt)}\u00a0s` : ''
  return (
    <span className={`wall-state ${large ? 'text-[16px]' : ''}`}>
      <span className="wall-bar" data-open={pct == null || undefined}>{pct != null && <Fill pct={pct} className="bg-accent" />}</span>
      <span className="tabular-nums">{pct != null ? `${pct}%, ${(step || stepOf(row.progressMessage)).toLowerCase()}` : [stepOf(row.progressMessage), time].filter(Boolean).join(', ')}</span>
    </span>
  )
}

export default memo(function ModelTile({ row, studio, turning, waits, onOpen, onPoint, onTurned }) {
  const cell = useRef(null)
  const canvas = useRef(null)
  const [without, setWithout] = useState(() => new Set()) // what could not be drawn
  const [noPicture, setNoPicture] = useState(!row.imageUrl)
  const [spinning, setSpinning] = useState(false)
  const [, taken] = useState(0)
  // What stands here: the model, or a block while there is none. Null: a picture.
  const drawable = canDraw(row) && !without.has(row.jobId)
  const block = blockFor(row)
  const subject = drawable ? row : noPicture && !without.has(block.jobId) ? block : null
  const still = subject && stillOf(subject)

  // The whole cell is watched: what is inside it is not laid out far from the screen.
  useEffect(() => {
    if (!studio || !subject || still) return undefined
    let drop = null
    const io = new IntersectionObserver((entries) => {
      if (!entries.at(-1).isIntersecting) { drop?.(); drop = null; return }
      drop ||= studio.want(subject, (s) => (s ? taken((n) => n + 1) : setWithout((was) => new Set(was).add(subject.jobId))))
    }, { rootMargin: '500px 0px' })
    io.observe(cell.current)
    return () => { io.disconnect(); drop?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, still, subject?.jobId])

  useEffect(() => {
    if (!turning || !studio || !still || !canvas.current) return undefined
    const stop = studio.turn(subject, canvas.current, {
      once: turning === 'once', onStart: () => setSpinning(true), onEnd: () => { setSpinning(false); onTurned?.(row.jobId) },
    })
    return () => { stop(); setSpinning(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turning, studio, still, subject?.jobId])

  const live = isLive(row)
  const failed = row.status === 'failed'
  const point = (on) => () => onPoint(row.jobId, on)
  return (
    <li ref={cell} data-job={row.jobId} style={still && drawable ? { '--hue': still.hue } : undefined}>
      <Button variant="ghost" className="wall-tile" data-state={row.status} aria-haspopup="dialog" onClick={() => onOpen(row.jobId)}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') onPoint(row.jobId, true) }} onPointerLeave={point(false)}
        onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onPoint(row.jobId, true) }} onBlur={point(false)}>
        <span className="wall-view" data-spin={spinning || undefined}>
          {still
            ? <img key={still.url} src={still.url} alt="" draggable={false} className="wall-still" />
            : !noPicture
              ? <img src={row.imageUrl} alt="" draggable={false} loading="lazy" className="wall-photo" onError={() => setNoPicture(true)} />
              : <ModelMark state={subject ? 'coming' : row.status} />}
          {still && <canvas ref={canvas} width="1" height="1" aria-hidden />}
        </span>
        <span className="wall-words">
          <span className="wall-name">{row.prompt}</span>
          {live ? <Progress row={row} waits={waits} /> : failed ? <span className="wall-state">{whyFailed(row.error).split('. ')[0].replace(/\.$/, '')}</span> : <span className="wall-maker">{makerOf(row)}</span>}
        </span>
      </Button>
    </li>
  )
})
