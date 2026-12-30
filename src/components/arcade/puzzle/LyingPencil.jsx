import { useEffect, useRef } from 'react'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// Drawn with its point at 0,0 and lying up to the right, 100 units long.
const TONES = { lead: ['#f4b63c', '#c97f18', '#2f2c36'], blue: ['#5b93ea', '#2f62b8', '#2f62b8'] }
const drawing = ([light, dark, point]) => `<g transform="rotate(-45)"><path d="M0 0 19-6.5V6.5z" fill="#f0d0a0"/><path d="M0 0 19 1.5V6.5z" fill="#d3a56c"/><path d="M0 0 6.5-2.3V2.3z" fill="${point}"/><path d="M19-6.5q3 1 3 3.2 1.6 1.2 0 3.3 1.6 2 0 3.3 0 2.4-3 3.2H80V-6.5z" fill="${light}"/><path d="M20 2.2H80V6.5H19z" fill="${dark}"/><path d="M20-3.800H80v1.800H21z" fill="#fff" opacity=".35"/><path d="M80-6.800h8V6.800h-8z" fill="#b9bdc9"/><path d="M80 1.500h8v5.300h-8zM82-6.800h1.200V6.800H82zM85-6.800h1.200V6.800H85z" fill="#7f8494"/><path d="M88-6.500h7a5 5 0 0 1 5 5v3a5 5 0 0 1-5 5h-7z" fill="#e98a86"/></g>`

// The mouse pointer over a board one draws on.
export const pencilCursor = (tone = 'lead') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="-3 -73 76 76">${drawing(TONES[tone])}</svg>`)}") 2 38, crosshair`

// A pencil that goes along `path`, points in cells of a w x h board, and shows
// a stroke before the player draws it (`again`) or while the game draws it.
// Without motion it lies still at the first point.
export default function LyingPencil({ path, w, h, tone = 'lead', again = false, step = 45 }) {
  const ref = useRef(null), key = path.join(' ')
  useEffect(() => {
    if (calm.matches) return undefined
    const at = ([x, y]) => ({ left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` })
    const go = path.length * step, all = go + (again ? 1300 : 420)
    const run = ref.current.animate([
      { ...at(path[0]), opacity: 0, transform: 'translate(12%, -22%)' },
      { ...at(path[0]), opacity: 1, transform: 'none', offset: (again ? 260 : 20) / all },
      ...path.slice(1).map((p, k) => ({ ...at(p), opacity: 1, transform: `rotate(${k % 2 ? 2 : -3}deg)`, offset: ((again ? 260 : 20) + (k + 1) * step) / all })),
      { ...at(path[path.length - 1]), opacity: 1, transform: 'none', offset: (go + (again ? 520 : 120)) / all },
      { ...at(path[path.length - 1]), opacity: 0, transform: 'translate(14%, -26%)', offset: again ? (go + 820) / all : 1 },
      ...(again ? [{ ...at(path[0]), opacity: 0, transform: 'translate(12%, -22%)' }] : []),
    ], { duration: all, iterations: again ? Infinity : 1, fill: 'both' })
    return () => run.cancel()
  }, [key, w, h, again, step]) // eslint-disable-line react-hooks/exhaustive-deps
  if (calm.matches && !again) return null
  return <svg ref={ref} className="pencil-lying" viewBox="-3 -73 76 76" aria-hidden="true" style={{ left: `${(path[0][0] / w) * 100}%`, top: `${(path[0][1] / h) * 100}%` }} dangerouslySetInnerHTML={{ __html: drawing(TONES[tone]) }} />
}
