// A mouth made of the bars of a sound wave. It opens with `--loud` (0…1) of any
// box around it, says a few words when it comes into view and when `again`
// changes, and then rests: nothing runs in between.
import { useEffect, useRef } from 'react'
import { onScreen, still } from '../redesign/motion'
import '../../styles/lips.css'

const SHAPE = Array.from({ length: 27 }, (_, i) => {
  const x = i / 13 - 1
  const round = Math.sqrt(Math.max(0, 1 - x * x * 0.985))
  return {
    '--up': (0.12 + 0.62 * round * (1 - 0.34 * Math.exp(-((x / 0.16) ** 2)))).toFixed(3),  // with the dip in the middle
    '--down': (0.12 + 0.84 * round ** 1.4).toFixed(3),
    '--gap': (0.95 * (1 - x * x)).toFixed(3),
    '--mix': `${Math.round(Math.abs(x) * 100)}%`,
  }
})

export default function Lips({ again = 0, className = '' }) {
  const box = useRef(null)
  useEffect(() => {
    const el = box.current
    if (!el || still()) return undefined
    let frame = 0
    const rest = () => { cancelAnimationFrame(frame); el.style.removeProperty('--open') }
    const leave = onScreen(el, () => {
      const from = performance.now()
      const speak = (now) => {
        const t = (now - from) / 1000
        if (t > 3.2) return rest()
        const word = Math.max(0, Math.sin(t * 2.45 + 0.4)) // three words with a breath between them
        el.style.setProperty('--open', (word * (0.35 + 0.65 * Math.abs(Math.sin(t * 9.5)))).toFixed(3))
        frame = requestAnimationFrame(speak)
      }
      frame = requestAnimationFrame(speak)
    })
    return () => { leave?.(); rest() }
  }, [again])
  return <span ref={box} aria-hidden className={`lips ${className}`}>{SHAPE.map((s, i) => <i key={i} style={s} />)}</span>
}
