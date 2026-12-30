// What the runner has picked up, over the scene: a drawn sign in a ring that
// runs down, its name, and other colours for the last two seconds.
//   <PowerUps items={[{ kind: 'magnet', left: 4.2, of: 6 }]} />
// `left` and `of` in seconds. Hand over a new `left` a few times a second (or
// only when something changes): the ring itself runs on without React.
import { useEffect, useRef } from 'react'
import { SIGNS } from './signs'
import './runner.css'

const ROUND = 2 * Math.PI * 27

function One({ kind, left, of, still }) {
  const ref = useRef(null)
  const { name, hue, Sign } = SIGNS[kind]
  useEffect(() => {
    const el = ref.current
    if (!el || left == null) return undefined
    let raf = 0
    const end = performance.now() + left * 1000
    const draw = () => {
      const rest = Math.max(0, still ? left : (end - performance.now()) / 1000)
      el.style.setProperty('--gone', `${ROUND * (1 - rest / of)}`)
      el.toggleAttribute('data-last', rest < 2)
      if (!still && rest > 0) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [left, of, still])
  return (
    <li ref={ref} className="power" style={{ '--power': hue, '--round': ROUND }}>
      <span className="power-ring">
        <svg viewBox="0 0 64 64" aria-hidden>
          <circle className="power-disc" cx="32" cy="32" r="30" />
          <circle className="power-way" cx="32" cy="32" r="27" />
          {left != null && <circle className="power-left" cx="32" cy="32" r="27" transform="rotate(-90 32 32)" />}
          <Sign />
        </svg>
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
