// What the runner has picked up, over the scene: for each a drawn sign in a ring
// that runs down by itself, white and blinking when it is nearly over.
//   <PowerUps items={[{ kind: 'magnet', left: 4.2, of: 6 }, { kind: 'shield', left: 9, of: 9, layers: 2 }]} />
// `left` and `of` in seconds: `of` is a full ring, so it is the larger of the
// usual time and what was left when it was picked up. Hand over a new `left`
// about once a second (or only when something changes): the ring itself runs on
// without React.
import { useEffect, useRef } from 'react'
import { SIGNS } from './signs'
import './runner.css'

const ROUND = 2 * Math.PI * 27
const LAST = 1.5 // seconds: the warning

function One({ kind, left, of, layers = 1, still }) {
  const ref = useRef(null), ends = useRef(0)
  const { name, hue, Sign } = SIGNS[kind]
  useEffect(() => {
    const el = ref.current
    if (!el || left == null) return undefined
    let raf = 0
    const end = performance.now() + left * 1000
    // the same kind once more: its name is said again
    if (ends.current && end - ends.current > 1000 && !still) for (const a of el.querySelector('b').getAnimations?.() ?? []) { a.currentTime = 0; a.play() }
    ends.current = end
    const draw = () => {
      const rest = Math.max(0, still ? left : (end - performance.now()) / 1000)
      el.style.setProperty('--gone', `${ROUND * (1 - Math.min(1, rest / of))}`)
      el.toggleAttribute('data-last', rest < LAST)
      if (!still && rest > 0) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [left, of, still])
  return (
    <li ref={ref} className="power" data-kind={kind} style={{ '--power': hue, '--round': ROUND }}>
      <span className="power-ring">
        <svg viewBox="0 0 64 64" aria-hidden>
          <circle className="power-disc" cx="32" cy="32" r="30" />
          <circle className="power-way" cx="32" cy="32" r="27" />
          {left != null && <circle className="power-left" cx="32" cy="32" r="27" transform="rotate(-90 32 32)" />}
          {layers > 1 && <circle className="power-more" cx="32" cy="32" r="22" />}
          <Sign />
        </svg>
        {layers > 1 && <span className="power-two">{layers}</span>}
      </span>
      <b>{name}</b>
    </li>
  )
}

export default function PowerUps({ items = [], still = false }) {
  return (
    <ul className="powers" aria-live="polite">
      {items.map((it) => <One key={it.kind} still={still} {...it} />)}
    </ul>
  )
}
