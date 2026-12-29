// The frame around the cells. A board that is too large for the screen is moved
// inside this frame: drag it, pinch it, use the buttons, or touch the small map,
// which also shows at first sight how much more there is.
//
// The cell size is the CSS variable --cell on the frame. While two fingers are
// down it is set right there, without rendering several hundred cells again.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '../../../components/ui'
import { clampCell, fitCell, GAP, keepUnder, TOUCH } from './view'

const MAP = 112 // px, the longer side of the map

function useFit(ref, w, h) {
  const [fit, setFit] = useState({ cell: 30, pan: false, touch: false })
  useLayoutEffect(() => {
    const room = ref.current.parentElement
    const measure = () => {
      const touch = window.matchMedia('(pointer: coarse)').matches
      const next = { ...fitCell({ w, h, room: room.clientWidth - parseFloat(getComputedStyle(room).paddingLeft) * 2, tall: window.innerHeight - 330, touch }), touch }
      setFit((old) => (old.cell === next.cell && old.pan === next.pan && old.touch === touch ? old : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(room)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [ref, w, h])
  return fit
}

// What to do, in the words of the device. On a board that is moved the line
// stands between the zoom buttons and the map, so it has to be short.
function Help({ fit, warn }) {
  const text = warn || (!fit.touch ? 'The first click is always safe. Right-click to flag, double-click a number to open the rest around it.'
    : fit.pan ? 'Drag to move, pinch to zoom, hold to flag.'
    : 'The first tap is always safe. Hold a cell to flag it, tap a number to open the rest around it.')
  return <p className="text-balance text-center text-sm leading-snug text-ink-2">{text}</p>
}

// `result` stands over the board when the game has ended. On a board that is
// moved the same place holds the zoom buttons and the map until then.
export default function Field({ w, h, open, flags, result, warn, children }) {
  const wrap = useRef(null)
  const frame = useRef(null)
  const map = useRef(null)
  const view = useRef(null) // the box on the map
  const fit = useFit(wrap, w, h)
  const [zoom, setZoom] = useState(null) // the player's own cell size
  const cell = fit.pan ? zoom ?? fit.cell : fit.cell
  const limits = fit.touch ? TOUCH : { min: 20, max: 46 }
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

  const longer = Math.max(w, h)
  return (
    <>
      <div className="flex min-h-[68px] w-full max-w-xl items-center justify-center gap-3 max-[359px]:flex-wrap max-[359px]:justify-between">
        {result ? result : fit.pan ? (
          <>
            <div className="flex shrink-0 gap-1.5">
              <Button aria-label="Zoom out" className="!h-11 !w-11 !px-0" disabled={cell <= limits.min} onClick={() => step(1 / 1.25)} icon={<Minus size={18} />} />
              <Button aria-label="Zoom in" className="!h-11 !w-11 !px-0" disabled={cell >= limits.max} onClick={() => step(1.25)} icon={<Plus size={18} />} />
            </div>
            <div className="min-w-0 flex-1 max-[359px]:order-first max-[359px]:basis-full"><Help fit={fit} warn={warn} /></div>
            <div
              aria-hidden="true"
              className="relative shrink-0 cursor-pointer touch-none overflow-hidden rounded-md border border-line-strong"
              style={{ width: Math.round((MAP * w) / longer), height: Math.min(62, Math.round((MAP * h) / longer)) }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); jump(e) }}
              onPointerMove={jump}
            >
              <canvas ref={map} width={w * 4} height={h * 4} className="block h-full w-full" />
              <span ref={view} className="pointer-events-none absolute left-0 top-0 rounded-[3px] border-2 border-accent bg-accent/20" />
            </div>
          </>
        ) : <Help fit={fit} warn={warn} />}
      </div>
      <div ref={wrap} className={`ms-field ${fit.pan ? 'w-full' : 'max-w-full'}`}>
        <div
          ref={frame}
          data-lenis-prevent={fit.pan ? '' : undefined}
          onScroll={fit.pan ? follow : undefined}
          className={`ms-frame select-none rounded-xl border-2 border-line-strong p-1.5 ${fit.pan ? 'ms-pan' : ''}`}
          style={{ '--cell': `${cell}px`, '--gap': `${GAP}px` }}
        >
          {children}
        </div>
      </div>
    </>
  )
}
