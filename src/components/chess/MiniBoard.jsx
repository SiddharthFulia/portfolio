// Small board that can play a game back. Plain elements, no chessground, so a
// page can hold a hundred of them: pieces are only mounted near the screen,
// and nothing moves unless it is asked to.
//
//   fen          — position shown at rest
//   load         — () => positions[] (see positionsOf); called on first play
//   tail         — play only the last n moves (default 14)
//   play         — true: play now and keep looping (used once per page)
//   hover        — play while the pointer or focus is on `hoverRef`
//   orientation  — 'white' | 'black'
import { useEffect, useMemo, useRef, useState } from 'react'
import { followPieces, placement, uciSquares } from '../../lib/chessTrack'
import useBoardLook from './boardLook'
import { prefersStill } from './boardFx'

const STEP = 620
const REST = 2600

export default function MiniBoard({ fen, load, tail = 14, play = false, hoverRef, orientation = 'white', className = '', onStep }) {
  const ref = useRef(null)
  const look = useBoardLook()
  const [near, setNear] = useState(false)
  const [inView, setInView] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [film, setFilm] = useState(null)      // { positions, pieces }
  const [ply, setPly] = useState(null)        // null = at rest

  useEffect(() => {
    const el = ref.current
    const early = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); early.disconnect() } }, { rootMargin: '300px' })
    const seen = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 })
    early.observe(el); seen.observe(el)
    return () => { early.disconnect(); seen.disconnect() }
  }, [])

  useEffect(() => {
    const el = hoverRef?.current
    if (!el) return
    const on = () => setHovered(true)
    const off = () => setHovered(false)
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off)
    el.addEventListener('focusin', on); el.addEventListener('focusout', off)
    return () => {
      el.removeEventListener('pointerenter', on); el.removeEventListener('pointerleave', off)
      el.removeEventListener('focusin', on); el.removeEventListener('focusout', off)
    }
  }, [hoverRef])

  const running = inView && (play || hovered) && !!load && !prefersStill()
  useEffect(() => {
    if (!running) { setPly(null); return }
    let reel = film
    if (!reel) {
      const positions = load()
      if (positions.length < 2) return
      reel = { positions, pieces: followPieces(positions) }
      setFilm(reel)
    }
    const last = reel.positions.length - 1
    const first = Math.max(0, last - tail)
    let at = first
    let timer
    setPly(first)
    const next = () => {
      if (document.hidden) { timer = setTimeout(next, 1000); return }
      at = at >= last ? first : at + 1
      setPly(at)
      timer = setTimeout(next, at === last ? REST : STEP)
    }
    timer = setTimeout(next, STEP)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, load])

  useEffect(() => { if (ply != null && film) onStep?.(film.positions[ply], ply) }, [ply, film, onStep])

  const rest = useMemo(() => (near ? [...placement(fen)] : []), [near, fen])
  const spot = (key) => {
    const x = key.charCodeAt(0) - 97
    const y = key.charCodeAt(1) - 49
    return orientation === 'white' ? [x, 7 - y] : [7 - x, y]
  }
  const move = (key) => { const [x, y] = spot(key); return `translate(${x * 100}%, ${y * 100}%)` }
  const at = film ? (ply ?? film.positions.length - 1) : null
  const marks = film && at > 0 ? uciSquares(film.positions[at].uci) : []

  return (
    <div ref={ref} className={`gb-mini ${className}`} data-board={look} aria-hidden>
      {marks.map(key => <i key={`m-${key}`} className="mark" style={{ transform: move(key) }} />)}
      {film
        ? film.pieces.map(p => {
          const stop = p.stops.findLast(s => s.ply <= at)
          const role = p.promoted.findLast(s => s.ply <= at)?.role ?? p.role
          const gone = !stop || (p.died != null && p.died <= at)
          return <i key={p.id} className={`gb-piece ${role} ${p.color}`}
            style={{ transform: move((stop || p.stops[0]).key), opacity: gone ? 0 : 1 }} />
        })
        : rest.map(([key, p]) => <i key={key} className={`gb-piece ${p.role} ${p.color}`} style={{ transform: move(key) }} />)}
    </div>
  )
}
