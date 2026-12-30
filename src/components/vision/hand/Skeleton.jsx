// Skeleton: the 21 points of every hand, and beside it what the first one does.
import { useEffect, useRef, useState } from 'react'
import { still } from '../../redesign/motion'
import { drawHand } from '../drawHand'
import { GESTURE_NAMES } from '../handReading'
import HandTwin, { FINGERS, FINGER_HUES, GESTURE_HANDS } from '../HandTwin'
import { Panel } from '../Stage'
import { HANDS, inPainting } from './painting'
import { usePalette } from './palette'
import { clean } from './paper'

const NAMES = { thumb: 'Thumb', index: 'Index finger', middle: 'Middle finger', ring: 'Ring finger', pinky: 'Little finger' }

export function SkeletonLayer({ cam, only }) {
  const canvas = useRef(null), grown = useRef(false), pal = usePalette()

  useEffect(() => {
    if (!cam.running) return
    clean(canvas.current)
    return cam.listen(({ hands }, at) => {
      const { ctx } = clean(canvas.current)
      for (const h of hands) { ctx.globalAlpha = Math.min(1, h.sure * 1.25); drawHand(ctx, h.points.map(at), pal.current, { pinch: h.pinching }) }
    })
  }, [cam.running, cam.listen, pal])

  // On the painting the bones grow out of both wrists once.
  useEffect(() => {
    if (cam.running) return
    const c = canvas.current
    const draw = (upTo) => { const { ctx } = clean(c), at = inPainting(c); for (const hand of HANDS) drawHand(ctx, hand.map(at), pal.current, { upTo, only }) }
    let frame, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / 1000)
      draw(k)
      if (k < 1) frame = requestAnimationFrame(step)
      else grown.current = true
    }
    if (still()) grown.current = true
    if (grown.current) draw(1)
    else frame = requestAnimationFrame(step)
    const watch = new ResizeObserver(() => { if (grown.current) draw(1) })
    watch.observe(c)
    return () => { cancelAnimationFrame(frame); watch.disconnect() }
  }, [cam.running, only, pal])

  return <canvas ref={canvas} aria-hidden className="sight-fill pointer-events-none" />
}

/** What the first hand does, told to React only when it changes. */
function useReading(cam) {
  const [now, setNow] = useState(null)
  useEffect(() => {
    if (!cam.running) { setNow(null); return }
    let was = ''
    return cam.listen(({ hands }) => {
      const h = hands[0], next = h ? JSON.stringify([h.side, h.fingers, h.pinching, h.gesture, hands.length]) : ''
      if (next === was) return
      was = next
      setNow(h ? { side: h.side, fingers: Object.fromEntries(FINGERS.map((f, i) => [f, h.fingers[i]])), pinch: h.pinching, gesture: h.gesture, count: hands.length } : null)
    })
  }, [cam.running, cam.listen])
  return now
}

export function SkeletonPanel({ cam, finger, setFinger, most }) {
  const now = useReading(cam), live = cam.running
  const up = now ? FINGERS.filter((f) => now.fingers[f]).length : 0
  const headline = !live ? '2 hands found' : !now ? 'No hand yet' : now.pinch ? 'Pinching' : GESTURE_NAMES[now.gesture] || `${up} finger${up === 1 ? '' : 's'} out`
  return (
    <Panel aria-label="Skeleton">
      <div className="flex items-center gap-5">
        <HandTwin fingers={live ? now?.fingers : finger < 0 ? GESTURE_HANDS.open : { [FINGERS[finger]]: true }} pinch={now?.pinch} mirror={now?.side === 'left'} label={headline} className="aspect-[4/5] h-[clamp(104px,17svh,150px)] flex-none" />
        <div className="min-w-0">
          <p key={headline} className="mo-pop text-[30px] font-bold leading-[1.05] tracking-tight">{headline}</p>
          <p className="mt-2 text-[15px] text-ink-2">{!live ? '21 points on each' : !now ? 'Hold one up to the camera' : `Your ${now.side} hand${now.count > 1 ? `, and ${now.count - 1} more` : ''}`}</p>
        </div>
      </div>
      <dl className="mt-5 border-t border-line text-[16px]">
        {FINGERS.map((f, i) => (
          <div key={f} className="flex items-center gap-3 border-b border-line py-[clamp(6px,calc(1.9svh-7.5px),12px)]" onPointerEnter={() => setFinger(i)} onPointerLeave={() => setFinger(-1)}>
            <span aria-hidden className="h-3 w-3 flex-none rounded-full" style={{ background: FINGER_HUES[f] }} />
            <dt className="flex-1 text-ink-2">{NAMES[f]}</dt>
            <dd className="font-semibold text-ink-1">{!live ? '4 points' : !now ? '–' : now.fingers[f] ? 'Out' : 'Folded'}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-auto pt-5 text-[14px] leading-snug text-ink-3">
        {live ? `Up to ${most} hands at once. The panel reads the one that came first.` : 'The last point is the wrist. With the camera on, the drawn hand copies yours.'}
      </p>
    </Panel>
  )
}
