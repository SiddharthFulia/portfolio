// The hand page before a camera runs: the two hands of the Creation of Adam,
// read by the same model, and every mode at work on them. The mouse or a finger
// plays the fingertip, so all of it can be tried straight away.
import { useEffect, useRef, useState } from 'react'
import { FILTERS } from '../luxe/HandFilters'
import { play, still } from '../redesign/motion'
import CursorVisual from './CursorVisual'
import { drawHand } from './drawHand'
import { PAINTED } from './handReading'

const W = 1280, H = 800
const TIP = PAINTED.god[8]                       // where the painted finger points
const byId = Object.fromEntries(FILTERS.map((f) => [f.id, f]))

// The line that is already on the picture in Draw mode: three loops from the fingertip.
const LOOPS = Array.from({ length: 121 }, (_, i) => {
  const t = i / 120, a = t * Math.PI * 6 + Math.PI * 0.6
  const r = 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.05))
  return [TIP.x + t * 0.4 + r * 1.1 * Math.sin(a), TIP.y - 0.04 * t - 0.26 * Math.sin(Math.PI * t * 0.62) + r * 1.7 * Math.cos(a)]
})

export default function HandSample({ mode, overlayRef, canvasRef, paletteRef, filterId, color, brush, blank, cursor, drawnRef, only }) {
  const [clicking, setClicking] = useState(false)
  const pointer = useRef(null)
  const tip = useRef({ x: TIP.x * W, y: TIP.y * H })
  const pen = useRef(null)
  const paint = useRef(() => {})                 // draws one still frame of the filter
  const grown = useRef(false)

  useEffect(() => {
    const o = overlayRef.current
    o.width = W; o.height = H
    if (canvasRef.current.width === 300) { canvasRef.current.width = W; canvasRef.current.height = H }
  }, [overlayRef, canvasRef])

  // Skeleton: the bones grow out of both wrists once.
  useEffect(() => {
    const ctx = overlayRef.current.getContext('2d')
    ctx.clearRect(0, 0, W, H)
    if (mode !== 'view') return
    const draw = (upTo) => {
      ctx.clearRect(0, 0, W, H)
      for (const hand of Object.values(PAINTED)) drawHand(ctx, hand, paletteRef.current, { upTo, only })
    }
    if (grown.current || still()) { draw(1); return }
    let frame, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / 1000)
      draw(k)
      if (k < 1) frame = requestAnimationFrame(step)
      else grown.current = true
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [mode, only, overlayRef, paletteRef])

  // Draw: a first line in the chosen colour and width, until somebody draws.
  useEffect(() => {
    if (mode !== 'draw' || drawnRef.current === 'own') return
    const c = canvasRef.current, ctx = c.getContext('2d')
    const line = (n) => {
      ctx.clearRect(0, 0, c.width, c.height)
      ctx.strokeStyle = color; ctx.lineWidth = brush * 1.4; ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath()
      LOOPS.slice(0, n).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo']((1 - x) * c.width, y * c.height))
      ctx.stroke()
    }
    if (drawnRef.current === 'example' || still()) { line(LOOPS.length); drawnRef.current = 'example'; return }
    let frame, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / 1100)
      line(Math.max(2, Math.ceil(LOOPS.length * k)))
      if (k < 1) frame = requestAnimationFrame(step)
      else drawnRef.current = 'example'
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [mode, color, brush, canvasRef, drawnRef])

  // Filters: the chosen effect runs on the picture while it is on screen.
  useEffect(() => {
    if (mode !== 'filters') return
    const o = overlayRef.current, ctx = o.getContext('2d')
    const draw = (t) => { ctx.clearRect(0, 0, W, H); byId[filterId]?.render(ctx, tip.current.x, tip.current.y, W, H, t) }
    paint.current = () => {}
    if (still()) { paint.current = () => draw(1400); draw(1400); return () => ctx.clearRect(0, 0, W, H) }
    let frame, t0
    const step = (t) => { t0 ??= t; draw(t - t0); frame = requestAnimationFrame(step) }
    const eye = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) frame = requestAnimationFrame(step) })
    eye.observe(o)
    return () => { eye.disconnect(); cancelAnimationFrame(frame); ctx.clearRect(0, 0, W, H) }
  }, [mode, filterId, overlayRef])

  // From the screen to the pixels of a canvas that covers the stage.
  const at = (e, c) => {
    const r = e.currentTarget.getBoundingClientRect(), k = Math.max(r.width / c.width, r.height / c.height)
    return { x: (e.clientX - r.left - (r.width - c.width * k) / 2) / k, y: (e.clientY - r.top - (r.height - c.height * k) / 2) / k }
  }
  const move = (e) => {
    const p = at(e, overlayRef.current)
    tip.current = p
    if (mode === 'filters') paint.current()
    if (mode === 'cursor' && pointer.current) {
      const r = e.currentTarget.getBoundingClientRect()
      pointer.current.style.left = `${e.clientX - r.left}px`; pointer.current.style.top = `${e.clientY - r.top}px`
    }
    if (mode === 'draw' && pen.current) {
      const c = canvasRef.current, q = at(e, c), ctx = c.getContext('2d')
      ctx.strokeStyle = color; ctx.lineWidth = brush; ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(c.width - pen.current.x, pen.current.y); ctx.lineTo(c.width - q.x, q.y); ctx.stroke()
      pen.current = q
    }
  }
  const down = (e) => {
    if (mode === 'cursor') { move(e); setClicking(true); play(pointer.current, { scale: [1, 1.25, 1] }, { id: 'click', duration: 320 }) }
    if (mode !== 'draw') return
    const c = canvasRef.current
    if (drawnRef.current !== 'own') { c.getContext('2d').clearRect(0, 0, c.width, c.height); drawnRef.current = 'own' }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* the pointer is already gone */ }
    pen.current = at(e, c)
    move(e)
  }
  const up = () => { pen.current = null; setClicking(false) }

  return (
    <>
      <img src="/samples/hands.webp" alt="The hands of Adam and God from the Sistine Chapel ceiling by Michelangelo" fetchpriority="high"
        className="object-cover" style={{ filter: mode === 'filters' && filterId === 'vhs-aberration' ? 'url(#hand-vhs)' : mode === 'cursor' ? 'brightness(0.45)' : undefined, opacity: mode === 'draw' && blank ? 0 : 1 }} />
      <div className="sight-fill z-[1]" data-testid="hand-sample"
        style={{ touchAction: mode === 'draw' ? 'none' : 'pan-y', cursor: mode === 'draw' ? 'crosshair' : mode === 'cursor' ? 'none' : undefined }}
        onPointerMove={move} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} />
      {mode === 'cursor' && (
        <span ref={pointer} aria-hidden className="pointer-events-none absolute z-[2] -ml-5 -mt-5 grid h-10 w-10 place-items-center [zoom:1.5]"
          style={{ filter: 'drop-shadow(0 0 3px rgb(0 0 0 / 0.75))', left: `${TIP.x * 100}%`, top: `${TIP.y * 100}%` }}>
          <CursorVisual id={cursor.id} accent={cursor.accent} state={clicking ? 'click' : 'idle'} />
        </span>
      )}
    </>
  )
}
