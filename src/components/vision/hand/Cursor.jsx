// Cursor: the fingertip leads a pointer over the whole page, a pinch presses
// what is under it. The frame on the camera picture stands for the window.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import { play } from '../../redesign/motion'
import CursorVisual, { CURSORS } from '../CursorVisual'
import { Panel } from '../Stage'
import { TIP, under } from './painting'
import { clean } from './paper'

const EDGE = 0.16           // of the picture around the frame
const PRESSABLE = 'a[href], button, input, textarea, select, label, summary, [role="tab"], [role="radio"], [role="button"]'
const clamp = (n) => Math.min(1, Math.max(0, n))

export function useCursor() {
  const [id, setId] = useState('bullseye')
  return { id, setId, look: CURSORS.find((c) => c.id === id) }
}

export function CursorLayer({ cam, cursor }) {
  const canvas = useRef(null), pointer = useRef(null), ring = useRef(null)
  const [click, setClick] = useState(false)

  useEffect(() => {
    if (!cam.running) { clean(canvas.current); return }
    let who = null, gone = 0, aim = null, pressed = false, target = null, looked = 0
    const box = ring.current, dot = pointer.current
    const mark = (el) => {
      target = el
      if (!el) { box.style.opacity = 0; return }
      const r = el.getBoundingClientRect()
      Object.assign(box.style, { opacity: 1, transform: `translate(${r.left - 5}px, ${r.top - 5}px)`, width: `${r.width + 10}px`, height: `${r.height + 10}px`, borderRadius: `calc(${getComputedStyle(el).borderTopLeftRadius} + 5px)` })
    }
    const off = cam.listen(({ hands, t }, at) => {
      const { ctx, W, H } = clean(canvas.current), m = EDGE * Math.min(W, H), w = W - 2 * m, h = H - 2 * m
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.roundRect(m, m, w, h, 14); ctx.stroke(); ctx.setLineDash([])
      // One hand leads until it is gone for good.
      const hand = hands.find((x) => x.id === who) || (t - gone > 400 ? hands[0] : null)
      if (!hand) { if (!hands.length && t - gone > 400) { dot.style.opacity = 0; mark(null) } if (pressed) { pressed = false; setClick(false) } return }
      if (hand.id !== who) { who = hand.id; aim = null }
      gone = t
      const p = at(hand.points[8])
      // Closing the fingers moves the tip, so the pointer stays where it aimed.
      const hold = clamp((hand.pinch - 0.3) / 0.3), want = { x: clamp((p.x - m) / w), y: clamp((p.y - m) / h) }
      aim = aim ? { x: want.x + (aim.x - want.x) * hold, y: want.y + (aim.y - want.y) * hold } : want
      const x = aim.x * (innerWidth - 1), y = aim.y * (innerHeight - 1)
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 7); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(6, 8, 12, 0.45)'; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke()
      dot.style.opacity = 1; dot.style.transform = `translate(${x}px, ${y}px)`
      if (t - looked > 70 && !hand.pinching) { looked = t; mark(document.elementFromPoint(x, y)?.closest(PRESSABLE) || null) }
      if (hand.pinching === pressed) return
      pressed = hand.pinching; setClick(pressed)
      if (!pressed) return
      const el = target?.isConnected ? target : document.elementFromPoint(x, y)
      play(box, { scale: [1, 0.94, 1] }, { id: 'press', duration: 260 })
      if (el?.matches?.('input, textarea, select')) el.focus()
      el?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }))
    })
    return () => { off(); mark(null); dot.style.opacity = 0 }
  }, [cam.running, cam.listen])

  const move = (e) => { const p = under(e); pointer.current.style.left = `${p.x}px`; pointer.current.style.top = `${p.y}px` }
  if (cam.running) return (
    <>
      <canvas ref={canvas} aria-hidden className="sight-fill pointer-events-none" />
      <div ref={ring} aria-hidden className="hand-target" />
      <div ref={pointer} aria-hidden className="hand-pointer"><span><CursorVisual id={cursor.id} accent={cursor.look.accent} state={click ? 'click' : 'idle'} /></span></div>
    </>
  )
  return (
    <>
      <canvas ref={canvas} aria-hidden className="sight-fill pointer-events-none" />
      <div className="sight-fill cursor-none touch-pan-y" data-testid="hand-paper"
        onPointerMove={move} onPointerDown={(e) => { move(e); setClick(true); play(pointer.current, { scale: [1, 1.25, 1] }, { id: 'click', duration: 320 }) }}
        onPointerUp={() => setClick(false)} onPointerCancel={() => setClick(false)} onPointerLeave={() => setClick(false)} />
      <span ref={pointer} aria-hidden className="pointer-events-none absolute z-[2] -ml-5 -mt-5 grid h-10 w-10 place-items-center [zoom:1.5]"
        style={{ filter: 'drop-shadow(0 0 3px rgb(0 0 0 / 0.75))', left: `${TIP.x * 100}%`, top: `${TIP.y * 100}%` }}>
        <CursorVisual id={cursor.id} accent={cursor.look.accent} state={click ? 'click' : 'idle'} />
      </span>
    </>
  )
}

export function CursorPanel({ cam, cursor }) {
  return (
    <Panel aria-label="Cursor">
      <h2 className="text-[22px] font-bold tracking-tight">Your pointer</h2>
      <ul className="mt-4 grid grid-cols-4 gap-2.5">
        {CURSORS.map((c) => (
          <li key={c.id}>
            <Button variant="subtle" aria-pressed={cursor.id === c.id} onClick={() => cursor.setId(c.id)} className="sight-choice">
              <span className="grid h-14 place-items-center"><CursorVisual id={c.id} accent={c.accent} state="idle" /></span>
              <span>{c.label}</span>
            </Button>
          </li>
        ))}
      </ul>
      <p className="mt-auto pt-6 text-[15px] leading-snug text-ink-2">
        {cam.running ? 'The dashed frame on your picture is this whole window. Point at any button and pinch to press it.' : 'With the camera on it floats over the whole page: point at any button and pinch to press it.'}
      </p>
    </Panel>
  )
}
