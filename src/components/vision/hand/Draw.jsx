// Draw: thumb and index finger together hold a pen. Every hand has its own, and
// the mouse or a finger on the glass draws as well.
import { useEffect, useRef, useState } from 'react'
import { Download, Trash2, Undo2 } from 'lucide-react'
import { Button, Slider } from '../../ui'
import { saveBlob } from '../../../lib/saveFile'
import notify from '../../../utils/notify'
import { still } from '../../redesign/motion'
import { Panel } from '../Stage'
import { TIP, inPainting, under } from './painting'
import { clean } from './paper'
import { makeStrokes } from './strokes'

const COLORS = [
  ['#22d3ee', 'Cyan'], ['#a78bfa', 'Violet'], ['#f472b6', 'Pink'], ['#fbbf24', 'Amber'], ['#34d399', 'Green'],
  ['#f87171', 'Red'], ['#60a5fa', 'Blue'], ['#ffffff', 'White'], ['#0f172a', 'Ink'],
]

// The line that is already on the painting: three loops from the fingertip.
const LOOPS = Array.from({ length: 121 }, (_, i) => {
  const t = i / 120, a = t * Math.PI * 6 + Math.PI * 0.6, r = 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.05))
  return { x: TIP.x + t * 0.4 + r * 1.1 * Math.sin(a), y: TIP.y - 0.04 * t - 0.26 * Math.sin(Math.PI * t * 0.62) + r * 1.7 * Math.cos(a) }
})

/** The pen and what it drew; lives in the page, so it is still there after a look at another mode. */
export function usePen() {
  const [color, setColor] = useState(COLORS[0][0])
  const [width, setWidth] = useState(6)
  const [count, setCount] = useState(0)
  const [shown, setShown] = useState(true)          // the example, until somebody draws or clears
  const strokes = useRef(null)
  strokes.current ??= makeStrokes((n) => { setCount(n); setShown(false) })
  return { color, setColor, width, setWidth, count, shown, setShown, strokes: strokes.current }
}

export function DrawLayer({ cam, pen }) {
  const paper = useRef(null), tips = useRef(null), now = useRef(pen), grown = useRef(false)
  now.current = pen
  const { strokes, shown, color, width } = pen
  const example = shown && !cam.running

  useEffect(() => strokes.attach(paper.current), [strokes])

  useEffect(() => {
    if (!example) { clean(tips.current); return }
    const c = tips.current
    const line = (n) => {
      const { ctx } = clean(c), at = inPainting(c)
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath()
      for (const p of LOOPS.slice(0, n)) { const { x, y } = at(p); ctx.lineTo(x, y) }
      ctx.stroke()
    }
    let frame, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / 1100)
      line(Math.max(2, Math.ceil(LOOPS.length * k)))
      if (k < 1) frame = requestAnimationFrame(step)
      else grown.current = true
    }
    if (still()) grown.current = true
    if (grown.current) line(LOOPS.length)
    else frame = requestAnimationFrame(step)
    const watch = new ResizeObserver(() => { if (grown.current) line(LOOPS.length) })
    watch.observe(c)
    return () => { cancelAnimationFrame(frame); watch.disconnect() }
  }, [example, color, width])

  useEffect(() => {
    if (!cam.running) return
    const rings = tips.current
    const letGo = () => { for (const key of strokes.held) if (key !== 'mouse') strokes.up(key) }
    const off = cam.listen(({ hands }, at) => {
      const { ctx } = clean(rings), { color, width } = now.current
      for (const key of strokes.held) if (key !== 'mouse' && !hands.some((h) => h.id === key)) strokes.up(key, 'lost')
      for (const h of hands) {
        const a = at(h.points[4]), b = at(h.points[8]), p = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        if (h.pinching) { if (strokes.held.includes(h.id)) strokes.move(h.id, p); else strokes.down(h.id, p, { color, width }) } else strokes.up(h.id, 'open')
        // The ring closes with the fingers and is the pen when they touch.
        const open = Math.max(width / 2 + 4, 26 * (1 - h.pinch))
        ctx.beginPath(); ctx.arc(p.x, p.y, open, 0, 7)
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(6, 8, 12, 0.45)'; ctx.stroke()
        ctx.lineWidth = 2.5; ctx.strokeStyle = h.pinching ? color : '#fff'; ctx.stroke()
        ctx.beginPath(); ctx.arc(p.x, p.y, h.pinching ? Math.max(3, width / 2) : 2.5, 0, 7); ctx.fillStyle = h.pinching ? color : '#fff'; ctx.fill()
      }
    })
    return () => { off(); letGo(); clean(rings) }
  }, [cam.running, cam.listen, strokes])

  const down = (e) => {
    if (e.button) return
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* the pointer is already gone */ }
    strokes.down('mouse', under(e), { color, width })
  }
  return (
    <>
      <canvas ref={paper} aria-hidden className="sight-fill" />
      <canvas ref={tips} aria-hidden className="sight-fill" />
      <div className="sight-fill cursor-crosshair touch-none" data-testid="hand-paper"
        onPointerDown={down} onPointerMove={(e) => strokes.move('mouse', under(e))} onPointerUp={() => strokes.up('mouse')} onPointerCancel={() => strokes.up('mouse')} />
    </>
  )
}

export function DrawPanel({ cam, pen }) {
  const { color, setColor, width, setWidth, count, shown, setShown, strokes } = pen
  const example = shown && !cam.running
  const save = async () => {
    saveBlob(await strokes.picture(), `hand-drawing-${new Date().toISOString().slice(0, 19).replace(/\D/g, '-')}.png`)
    notify.success('It is in your downloads.', { title: 'Drawing saved' })
  }
  return (
    <Panel aria-label="Draw">
      <h2 className="text-[22px] font-bold tracking-tight">Your pen</h2>
      <div role="group" aria-label="Colour" className="mt-4 flex flex-wrap gap-x-0.5 gap-y-2 sm:-mx-1">
        {COLORS.map(([c, name]) => (
          <Button key={c} variant="subtle" aria-label={name} aria-pressed={color === c} title={name} onClick={() => setColor(c)} className="sight-paint" style={{ '--paint': c }}><span /></Button>
        ))}
      </div>
      <div className="mt-6 flex items-baseline justify-between text-[15px]">
        <span id="hand-brush" className="text-ink-2">Line width</span>
        <span className="font-semibold tabular-nums">{width} px</span>
      </div>
      <Slider min={2} max={24} value={width} onChange={setWidth} ariaLabelledByForHandle="hand-brush" tooltip={{ formatter: (v) => `${v} px` }} />
      <svg viewBox="0 0 320 70" className="mt-3 w-full rounded-2xl bg-[#0b0b10]" aria-hidden>
        <path d="M28 42c26-30 50-30 66-6s34 26 52 2 36-28 56-6 48 26 90-6" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      </svg>
      <p className="mt-5 text-[15px] leading-snug text-ink-2">Pinch to put the pen down, open the fingers to lift it. Every hand has its own pen.</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-6">
        <Button variant="primary" icon={<Download size={18} />} disabled={!count} onClick={save} className="min-h-[48px] flex-1 px-5 text-base font-semibold">Save as PNG</Button>
        <Button variant="secondary" icon={<Undo2 size={18} />} disabled={!count} onClick={strokes.undo} className="min-h-[48px] px-4">Undo</Button>
        <Button variant="secondary" icon={<Trash2 size={18} />} disabled={!count && !example} onClick={() => { strokes.clear(); setShown(false) }} className="min-h-[48px] px-4">Clear</Button>
      </div>
    </Panel>
  )
}
