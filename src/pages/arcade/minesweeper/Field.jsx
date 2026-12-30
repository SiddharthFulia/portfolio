// The place around the cells. A board that is too large for the screen is moved
// inside its frame: drag it, pinch it, use the buttons, or touch the small map,
// which also shows at first sight how much more there is.
//
// The cell size is the CSS variable --cell on the frame. While two fingers are
// down it is set right there, without rendering several hundred cells again.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import NewBest from '../../../components/arcade/NewBest'
import { EndChip } from '../../../components/arcade/scoreboard/EndLine'
import StartHint from '../../../components/arcade/StartHint'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { Button } from '../../../components/ui'
import makePainter from './painter'
import { Flags, Stone } from './Samples'
import { clampCell, keepUnder, layOut, MOUSE, PAD, spread, TOUCH } from './view'

const MAP = 96, MAP_BESIDE = 176 // px, the longer side of the map
const TOOLS = [['open', 2, 'Open'], ['flag', 'flag', 'Flag']].map(([key, what, name]) => ({ key, name, label: <span className="ms-tool"><Stone what={what} size={24} /><span>{name}</span></span> }))

function useFit(ref, w, h) {
  const [fit, setFit] = useState({ board: '', cell: 30, pan: false, side: false, width: 0, height: 0, touch: false })
  useLayoutEffect(() => {
    const room = ref.current
    const measure = () => {
      const touch = window.matchMedia('(pointer: coarse)').matches, dots = window.devicePixelRatio || 1
      const edge = parseFloat(getComputedStyle(room).paddingTop) * 2
      const next = { board: `${w}x${h}`, ...layOut({ w, h, width: room.clientWidth - edge, height: room.clientHeight - edge, touch }), touch }
      // Whole dots of the screen for each cell keep the numbers sharp.
      next.cell = Math.floor(next.cell * dots) / dots
      if (!next.pan) { next.width = spread(w, next.cell); next.height = spread(h, next.cell) }
      setFit((old) => (Object.keys(next).every((k) => old[k] === next[k]) ? old : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(room)
    return () => ro.disconnect()
  }, [ref, w, h])
  return fit
}

// What to do, in the words of the device. Beside the board there is room for a
// small picture of each kind of cell; under it the line has to be short.
function Help({ touch, side }) {
  if (!side) return <p>{touch ? 'Holding a slab flags it too. Tap a number to open around it.' : 'The first click is always safe. Right-click to flag, double-click a number to open the rest around it.'}</p>
  return (
    <ul className="ms-how">
      <li><Stone what="slab" /><span><b>{touch ? 'Tap' : 'Click'}</b> lifts a slab. The first one is always safe.</span></li>
      <li><Stone what="flag" /><span><b>{touch ? 'Hold' : 'Right-click'}</b> sets a flag, then a question mark.</span></li>
      <li><Stone what={2} /><span><b>{touch ? 'Tap a number' : 'Double-click a number'}</b> to open the rest around it, once its flags are set.</span></li>
    </ul>
  )
}

// Beside or under the board stands the help, and on a board that is moved the
// zoom buttons and the map. When the game has ended the result takes the place.
export default function Field({ game, over, paused, time, record, onAgain, painter, tool, onTool, children }) {
  const { size: { w, h, mines }, open, flags, status, logical } = game
  const stage = useRef(null), ground = useRef(null), air = useRef(null), bed = useRef(null)
  const wrap = useRef(null), frame = useRef(null)
  const map = useRef(null), view = useRef(null) // the small map and the box on it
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

  // The picture under the cells.
  useLayoutEffect(() => {
    const own = painter.current = makePainter({ stage: stage.current, ground: ground.current, bed: bed.current, air: air.current, frame: frame.current })
    return () => { own.stop(); painter.current = null }
  }, [painter])
  useLayoutEffect(() => { if (fit.board === `${w}x${h}`) painter.current.place({ w, h, cell }) }, [painter, w, h, cell, fit])
  useLayoutEffect(() => { if (fit.board === `${w}x${h}`) painter.current.show(game) }, [painter, w, h, game, fit])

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
    g.fillStyle = '#4b5850'
    g.fillRect(0, 0, c.width, c.height)
    for (let i = 0; i < open.length; i++) {
      const x = (i % w) * 4, y = Math.floor(i / w) * 4
      if (open[i]) { g.fillStyle = '#cfcec2'; g.fillRect(x, y, 4, 4) } else if (flags[i] === 1) { g.fillStyle = '#ff6a4a'; g.fillRect(x, y, 3, 3) }
    }
    follow()
  }, [open, flags, w, fit.pan, over, follow])

  const jump = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    const r = map.current.getBoundingClientRect(), f = frame.current
    f.scrollLeft = ((e.clientX - r.left) / r.width) * f.scrollWidth - f.clientWidth / 2
    f.scrollTop = ((e.clientY - r.top) / r.height) * f.scrollHeight - f.clientHeight / 2
  }

  // The first game of a visit says how to begin; whoever has begun once knows.
  const [begun, setBegun] = useState(false)
  useEffect(() => { if (status !== 'ready') setBegun(true) }, [status])

  const long = (fit.side ? MAP_BESIDE : MAP) / Math.max(w, h)
  const left = mines - flags.reduce((n, f) => n + (f === 1 ? 1 : 0), 0)
  return (
    <div ref={stage} className="ms-stage" data-side={fit.side ? '' : undefined} data-pan={fit.pan ? '' : undefined}>
      <canvas ref={ground} className="ms-ground" aria-hidden="true" />
      <div className="stage-board" style={{ width: fit.width, height: fit.height }}>
        <div ref={wrap} className="ms-field">
          <div
            ref={frame}
            data-lenis-prevent={fit.pan ? '' : undefined}
            onScroll={fit.pan ? follow : undefined}
            className={`ms-frame ${fit.pan ? 'ms-pan' : ''}`}
            data-wait={paused ? '' : undefined}
            style={{ '--cell': `${cell}px`, '--pad': `${PAD}px` }}
          >
            <div className="ms-court"><canvas ref={bed} aria-hidden="true" />{children}</div>
          </div>
        </div>
      </div>
      <div className="ms-bar">
        {over ? (
          <div role="status" className="ms-result">
            {record ? <NewBest row /> : <p>{status === 'won' ? `Cleared in ${time} s` : 'That was a mine'}</p>}
            <Button variant="primary" onClick={onAgain}>{status === 'won' ? 'New board' : 'Try again'}</Button>
            <EndChip />
          </div>
        ) : (
          <>
            {fit.side && !fit.touch && mines <= 60 && <Flags left={left} total={mines} />}
            {fit.pan && (
              <div className="ms-zoom">
                <Button aria-label="Zoom out" disabled={cell <= limits.min} onClick={() => step(1 / 1.25)} icon={<Minus size={18} />} />
                <Button aria-label="Zoom in" disabled={cell >= limits.max} onClick={() => step(1.25)} icon={<Plus size={18} />} />
              </div>
            )}
            {fit.touch && <CategoryRail label="What a tap does" value={tool} onChange={onTool} options={TOOLS} marks={false} small />}
            {(!fit.pan || !fit.touch) && <div className="ms-help"><Help touch={fit.touch} side={fit.side} /></div>}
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
      <canvas ref={air} className="ms-air" aria-hidden="true" />
      {fit.touch && !fit.side && status === 'ready' && !begun && <StartHint text="Hold a slab to flag it." tap="Tap any slab. The first is always safe." />}
      {!logical && !over && <p role="status" key={open.length} className="ms-note">No board without guessing was found for this size, so you may have to guess.</p>}
    </div>
  )
}
