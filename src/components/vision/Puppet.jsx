// A drawn figure that acts out a gesture. When the gesture changes it moves
// from the one to the other, so the way into a pose can be seen as well.
//
//   <Puppet pose={{ hands: [null, [300, 165, 0]], fingers: { index: true }, face: { mood: 'happy' } }} />
//
// hands    [left, right] as the viewer sees them: [x, y, turn, size] of the wrist on
//          a 400 x 300 picture, or null for a hand that hangs down
// elbows   the same, only where the elbow has to be somewhere special
// fingers  which fingers stand up; pinch: thumb and index meet
import { useEffect, useRef } from 'react'
import { still } from '../redesign/motion'
import FaceTwin from './FaceTwin'
import HandTwin from './HandTwin'

const SHOULDERS = [[126, 222], [274, 222]]
const SKIN = 'color-mix(in srgb, var(--cat-ai) 13%, rgb(var(--surface-1-c)))'
const REST = [[96, 372, 0, 0.5], [304, 372, 0, 0.5]]

function place(pose) {
  return [0, 1].flatMap((i) => {
    const [x, y, r = 0, s = 0.5] = pose.hands?.[i] || REST[i]
    const [sx, sy] = SHOULDERS[i], out = i ? 1 : -1
    // An arm that isn't told where its elbow goes keeps it low and outside.
    const [ex, ey] = pose.elbows?.[i] || [(x + sx) / 2 + out * 30, Math.max(y, sy) + 34]
    return [x, y, r, s, ex, ey]
  })
}

export default function Puppet({ pose, label, className = '' }) {
  const hands = useRef([]), arms = useRef([])
  const now = useRef(null)

  useEffect(() => {
    const set = (v) => {
      now.current = v
      for (const i of [0, 1]) {
        const [x, y, r, s, ex, ey] = v.slice(i * 6, i * 6 + 6), [sx, sy] = SHOULDERS[i]
        hands.current[i].setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-60 -132)`)
        for (const n of [i, i + 2]) arms.current[n].setAttribute('d', `M${sx} ${sy}Q${ex} ${ey} ${x} ${y}`)
      }
    }
    const to = place(pose), from = now.current
    if (!from || still()) { set(to); return }
    let frame, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / 460), e = 1 - (1 - k) ** 4
      set(from.map((v, i) => v + (to[i] - v) * e))
      if (k < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [pose])

  const fingers = pose.fingers || {}
  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={label}>
      <path d="M68 310c4-64 28-94 78-103 18-3 31-8 33-22V146h42v39c2 14 15 19 33 22 50 9 74 39 78 103Z"
        fill={SKIN} stroke="var(--accent)" strokeWidth="2" />
      <FaceTwin face={pose.face} turn={pose.turn} nod={pose.nod} solid x="143" y={pose.nod ? 60 : 50} width="114" height="127" aria-hidden />
      {[0, 1].map((i) => (
        <g key={i}>
          <path ref={(el) => { arms.current[i] = el }} fill="none" stroke="var(--accent)" strokeWidth="24" strokeLinecap="round" />
          <path ref={(el) => { arms.current[i + 2] = el }} fill="none" stroke={SKIN} strokeWidth="20" strokeLinecap="round" />
          <circle cx={SHOULDERS[i][0]} cy={SHOULDERS[i][1]} r="11.4" fill={SKIN} />
        </g>
      ))}
      {[0, 1].map((i) => (
        <g key={i} ref={(el) => { hands.current[i] = el }}>
          <HandTwin fingers={fingers} pinch={pose.pinch} mirror={!i} width="120" height="150" overflow="visible" />
        </g>
      ))}
    </svg>
  )
}
