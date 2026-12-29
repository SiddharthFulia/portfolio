import { useEffect, useRef } from 'react'
import Car from './Car'
import { nameOf, paint } from './deal'
import { EXIT, N, park, room } from './engine'

// In squares: 6 and the wall on both sides up and down, 6 with the wall and the
// way out across. rush.css builds the frame from the same two numbers.
const WALL = 0.13, OUT = 0.62
export const SHAPE = (N + WALL + OUT) / (N + 2 * WALL)

const place = (len, across, at, px = 0) => { const way = `calc(${(at / len) * 100}% + ${px}px)`; return across ? `translate(${way}, 0)` : `translate(0, ${way})` }

// The car park. A drag moves the vehicle itself, straight on the element, and
// only the drop is a move; a tap picks a vehicle and shows where it can go.
export default function Lot({ puzzle, spots, won, picked, cursor, nudge, onPick, onSlide }) {
  const { cars } = puzzle, on = park(cars, spots)
  const lot = useRef(null), drag = useRef(null)
  const exitRow = cars[0][2], ahead = room(cars, spots, 0, on)[1] - spots[0]
  const free = picked == null || won ? null : room(cars, spots, picked, on)

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  useEffect(() => {
    const el = lot.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])

  // A key can undo while a finger is down: that ends the drag.
  useEffect(() => {
    const d = drag.current
    if (!d) return
    drag.current = null
    delete d.el.dataset.drag
    d.el.style.transform = place(cars[d.i][1], cars[d.i][0], spots[d.i])
  }, [cars, spots])

  const square = (e) => { const b = lot.current.getBoundingClientRect(); return [Math.floor(((e.clientY - b.top) / b.height) * N), Math.floor(((e.clientX - b.left) / b.width) * N)] }
  const down = (e, i) => {
    if (won || drag.current || e.button) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, i, el: e.currentTarget, x: e.clientX, y: e.clientY, px: 0, moved: false, size: lot.current.getBoundingClientRect().width / N, reach: room(cars, spots, i, on) }
  }
  const move = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const [across, len] = cars[d.i], at = spots[d.i], by = across ? e.clientX - d.x : e.clientY - d.y
    if (!d.moved && Math.abs(by) < 5) return
    if (!d.moved) { d.moved = true; d.el.dataset.drag = ''; onPick(null) }
    d.px = Math.min((d.reach[1] - at) * d.size, Math.max((d.reach[0] - at) * d.size, by))
    d.el.style.transform = place(len, across, at, d.px)
    if (!d.i) d.el.style.setProperty('--clear', ahead - d.px / d.size)
  }
  const end = (e, cancelled) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.moved) { if (!cancelled) onPick(picked === d.i ? null : d.i); return }
    const [across, len] = cars[d.i], to = cancelled ? spots[d.i] : spots[d.i] + Math.round(d.px / d.size)
    delete d.el.dataset.drag
    d.el.style.transform = place(len, across, to)
    if (!d.i) d.el.style.setProperty('--clear', ahead - to + spots[0])
    if (to !== spots[d.i]) onSlide(d.i, to)
  }
  // With a vehicle picked, a tap on a free square slides it there.
  const ground = (e) => {
    if (picked == null || won || e.button) return
    const [r, c] = square(e), [across, len, line] = cars[picked], at = spots[picked]
    const p = across ? c : r, to = p < at ? p : p - len + 1
    if ((across ? r : c) === line && to !== at && to >= free[0] && to <= free[1]) onSlide(picked, to)
    onPick(null)
  }

  const slots = []
  if (free) {
    const [across, len, line] = cars[picked]
    for (let p = free[0]; p < free[1] + len; p++) if (p < spots[picked] || p >= spots[picked] + len) slots.push(across ? [line, p] : [p, line])
  }
  return (
    <div className="lot-frame" style={{ '--row': exitRow, '--wall': WALL, '--out': OUT }}>
      <div ref={lot} className="lot" role="group" aria-label={`Car park, 6 by 6. The way out is on the right of row ${exitRow + 1}.`} data-won={won || undefined} onPointerDown={ground}>
        <span className="lot-exit" data-open={ahead + spots[0] === EXIT || undefined} aria-hidden="true">
          <svg viewBox="0 0 30 40"><path d="M6 8l12 12-12 12M16 8l12 12-12 12" /></svg>
        </span>
        {slots.map(([r, c]) => <span key={`${r} ${c}`} className="slot" style={{ top: `${(r / N) * 100}%`, left: `${(c / N) * 100}%` }} />)}
        {cars.map(([across, len, line], i) => {
          const at = spots[i], [r, c] = across ? [line, at] : [at, line]
          return (
            <div
              key={i} role="button" aria-pressed={picked === i} className="car"
              aria-label={`${nameOf(puzzle, i)}, ${across ? `row ${r + 1}, columns ${c + 1} to ${c + len}` : `column ${c + 1}, rows ${r + 1} to ${r + len}`}`}
              data-red={!i || undefined} data-across={across || undefined} data-picked={picked === i || undefined} data-under={cursor === i || undefined} data-nudge={nudge === i || undefined}
              style={{ width: `${((across ? len : 1) / N) * 100}%`, height: `${((across ? 1 : len) / N) * 100}%`, [across ? 'top' : 'left']: `${(line / N) * 100}%`, transform: place(len, across, at), '--clear': i ? undefined : ahead }}
              onPointerDown={(e) => down(e, i)} onPointerMove={move} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}
              onClick={(e) => { if (!e.detail && !won) onPick(picked === i ? null : i) }}
            >
              <div className="car-move">
                {!i && <span className="beam" aria-hidden="true" />}
                <Car across={across} len={len} colour={i ? paint(puzzle, i)[1] : '#ee2f4d'} back={i > 0 && (i * 7 + line) % 3 === 0} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
