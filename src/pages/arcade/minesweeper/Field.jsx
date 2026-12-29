// The frame around the cells. A board that is too large for the screen is moved
// inside this frame: drag it, pinch it, use the buttons, or touch the small map,
// which also shows at first sight how much more there is.
//
// The cell size is the CSS variable --cell on the frame. While two fingers are
// down it is set right there, without rendering several hundred cells again.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '../../../components/ui'
import { clampCell, GAP, keepUnder, layOut, MOUSE, TOUCH } from './view'

const MAP = 112, MAP_BESIDE = 176 // px, the longer side of the map

function useFit(ref, w, h) {
  const [fit, setFit] = useState({ cell: 30, pan: false, side: false, width: 0, height: 0, touch: false })
  useLayoutEffect(() => {
    const room = ref.current
    const measure = () => {
      const touch = window.matchMedia('(pointer: coarse)').matches
      const edge = parseFloat(getComputedStyle(room).paddingTop) * 2
      const next = { ...layOut({ w, h, width: room.clientWidth - edge, height: room.clientHeight - edge, touch }), touch }
      setFit((old) => (Object.keys(next).every((k) => old[k] === next[k]) ? old : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(room)
    return () => ro.disconnect()
  }, [ref, w, h])
  return fit
}

// What to do, in the words of the device. Between the zoom buttons and the map
// the line has to be short; beside the board there is room for a small picture
// of each kind of cell.
function Help({ fit, warn }) {
  if (warn) return <p>{warn}</p>
  const { touch } = fit
  if (fit.pan) return <p>{touch ? 'Drag to move, pinch to zoom, hold to flag.' : 'Scroll to move. Right-click to flag, double-click a number to open the rest around it.'}</p>
  if (!fit.side) return <p>{touch ? 'The first tap is always safe. Hold a cell to flag it, tap a number to open the rest around it.' : 'The first click is always safe. Right-click to flag, double-click a number to open the rest around it.'}</p>
  return (
    <ul className="ms-how">
      <li><i className="ms-cell" data-face="closed" /><span><b>{touch ? 'Tap' : 'Click'}</b> opens a cell. The first one is always safe.</span></li>
      <li><i className="ms-cell" data-face="closed"><FlagIcon /></i><span><b>{touch ? 'Hold' : 'Right-click'}</b> sets a flag, then a question mark.</span></li>
      <li><i className="ms-cell" data-face="open" data-n="2">2</i><span><b>{touch ? 'Tap a number' : 'Double-click a number'}</b> to open the rest around it, once its flags are set.</span></li>
    </ul>
  )
}

// `result` stands beside or under the board when the game has ended. Until then
// the same place holds the help, and on a board that is moved the zoom buttons
// and the map.
export default function Field({ w, h, open, flags, result, warn, children }) {
  const stage = useRef(null)
  const wrap = useRef(null)
  const frame = useRef(null)
  const map = useRef(null)
  const view = useRef(null) // the box on the map
  const fit = useFit(stage, w, h)
  const [zoom, setZoom] = useState(null) // the player's own cell size
  const cell = fit.pan ? zoom ?? fit.cell : fit.cell
  const limits = fit.touch ? TOUCH : MOUSE
  const now = useRef(cell)

  // The box on the map and the shadows at the sides follow the scroll position.
  const follow = useCallback(() => {
    const f = frame.current
    if (!f) return
    const { scrollLeft: x, scrollTop: y, scrollWidth: sw, scrollHeight: sh, clientWidth: cw, clientHeight: ch } = f
    const box = wrap.current
    box.toggleAttribute('data-left', x > 4); box.toggleAttribute('data-right', x < sw - cw - 4)
    box.toggleAttribute('data-up', y > 4); box.toggleAttribute('data-down', y < sh - ch - 4)
    if (!view.current || !map.current) return
    const mw = map.current.clientWidth, mh = map.current.clientHeight
    view.current.style.width = `${Math.min(1, cw / sw) * mw}px`
    view.current.style.height = `${Math.min(1, ch / sh) * mh}px`
    view.current.style.transform = `translate(${(x / sw) * mw}px, ${(y / sh) * mh}px)`
  }, [])

  const apply = useCallback((size, x, y) => {
    const f = frame.current
    const from = now.current
    const left = keepUnder(f.scrollLeft, x, from, size), topp = keepUnder(f.scrollTop, y, from, size)
    now.current = size
    f.style.setProperty('--cell', `${size}px`)
    f.scrollLeft = left; f.scrollTop = topp
    follow()
  }, [follow])

  // A new board, or a turned phone: start in the middle, at the usual size.
  useLayoutEffect(() => { setZoom(null) }, [w, h, fit.cell])
  useLayoutEffect(() => {
    const f = frame.current
    now.current = fit.cell
    f.scrollLeft = (f.scrollWidth - f.clientWidth) / 2
    f.scrollTop = (f.scrollHeight - f.clientHeight) / 2
    follow()
  }, [w, h, fit, follow])
  const step = (by) => {
    const f = frame.current
    const size = Math.round(clampCell(now.current * by, limits))
    apply(size, f.clientWidth / 2, f.clientHeight / 2)
    setZoom(size)
  }

  // Two fingers. The browser keeps moving the board with one.
  useEffect(() => {
    if (!fit.pan) return undefined
    const f = frame.current
    let from = null, raf = 0
    const read = (e) => {
      const [a, b] = e.touches, r = f.getBoundingClientRect()
      return { far: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top }
    }
    const start = (e) => {
      if (e.touches.length !== 2) return
      if (e.cancelable) e.preventDefault()
      from = { ...read(e), size: now.current }
    }
    const move = (e) => {
      if (!from || e.touches.length !== 2) return
      if (e.cancelable) e.preventDefault()
      const to = read(e)
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        if (!from) return // the fingers are gone already
        f.scrollLeft -= to.x - from.x; f.scrollTop -= to.y - from.y // the board follows the hand
        from.x = to.x; from.y = to.y
        apply(clampCell((from.size * to.far) / from.far, TOUCH), to.x, to.y)
      })
    }
    const end = (e) => {
      if (!from || e.touches.length > 1) return
      from = null
      setZoom(now.current)
    }
    f.addEventListener('touchstart', start, { passive: false })
    f.addEventListener('touchmove', move, { passive: false })
    f.addEventListener('touchend', end)
    f.addEventListener('touchcancel', end)
    return () => {
      cancelAnimationFrame(raf)
      f.removeEventListener('touchstart', start); f.removeEventListener('touchmove', move)
      f.removeEventListener('touchend', end); f.removeEventListener('touchcancel', end)
    }
  }, [fit.pan, apply])

  // The map: one small square per cell.
  useEffect(() => {
    const c = map.current
    if (!c) return
    const g = c.getContext('2d')
    g.fillStyle = '#565c6e'
    g.fillRect(0, 0, c.width, c.height)
    for (let i = 0; i < open.length; i++) {
      const x = (i % w) * 4, y = Math.floor(i / w) * 4
      if (open[i]) { g.fillStyle = '#141b27'; g.fillRect(x, y, 4, 4) } else if (flags[i] === 1) { g.fillStyle = '#fb4d6d'; g.fillRect(x, y, 3, 3) }
    }
    follow()
  }, [open, flags, w, fit.pan, result, follow])

  const jump = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    const r = map.current.getBoundingClientRect(), f = frame.current
    f.scrollLeft = ((e.clientX - r.left) / r.width) * f.scrollWidth - f.clientWidth / 2
    f.scrollTop = ((e.clientY - r.top) / r.height) * f.scrollHeight - f.clientHeight / 2
  }

  const long = (fit.side ? MAP_BESIDE : MAP) / Math.max(w, h)
  return (
    <div ref={stage} className="ms-stage" data-side={fit.side ? '' : undefined}>
      <div className="stage-board" style={{ width: fit.width, height: fit.height }}>
        <div ref={wrap} className="ms-field">
          <div
            ref={frame}
            data-lenis-prevent={fit.pan ? '' : undefined}
            onScroll={fit.pan ? follow : undefined}
            className={`ms-frame ${fit.pan ? 'ms-pan' : ''}`}
            style={{ '--cell': `${cell}px`, '--gap': `${GAP}px` }}
          >
            {children}
          </div>
        </div>
      </div>
      <div className="ms-bar">
        {result ? result : (
          <>
            {fit.pan && (
              <div className="ms-zoom">
                <Button aria-label="Zoom out" disabled={cell <= limits.min} onClick={() => step(1 / 1.25)} icon={<Minus size={18} />} />
                <Button aria-label="Zoom in" disabled={cell >= limits.max} onClick={() => step(1.25)} icon={<Plus size={18} />} />
              </div>
            )}
            <div className="ms-help"><Help fit={fit} warn={warn} /></div>
            {fit.pan && (
              <div
                aria-hidden="true"
                className="ms-map"
                style={{ width: Math.round(w * long), height: Math.min(fit.side ? 150 : 62, Math.round(h * long)) }}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); jump(e) }}
                onPointerMove={jump}
              >
                <canvas ref={map} width={w * 4} height={h * 4} />
                <span ref={view} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export const FlagIcon = ({ wrong }) => (
  <svg viewBox="0 0 24 24" className="ms-flag" aria-hidden="true">
    <path d="M7 21h9" stroke="#e5e7eb" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M10 21V3" stroke="#e5e7eb" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M10 3.2 20 8l-10 4.8z" fill="#fb4d6d" stroke="#fecdd3" strokeWidth=".6" strokeLinejoin="round" />
    {wrong && <path d="M4 4l16 16M20 4 4 20" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />}
  </svg>
)
