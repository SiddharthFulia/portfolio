// Filters: 50 effects that follow the fingertip, chosen by a gesture or by hand.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { still } from '../../redesign/motion'
import { FAMILY_LABELS, FAMILY_ORDER, FILTERS, GESTURE_DEFAULTS } from '../../luxe/HandFilters'
import { GESTURE_NAMES } from '../handReading'
import HandTwin, { GESTURE_HANDS } from '../HandTwin'
import { Panel, Toggle } from '../Stage'
import { TIP, inPainting, under } from './painting'

const POSES = Object.keys(GESTURE_DEFAULTS)
const BY_ID = Object.fromEntries(FILTERS.map((f) => [f.id, f]))
const FIRST = BY_ID[GESTURE_DEFAULTS.point]      // the painted hand is pointing too
const HELD = 160                                  // ms a gesture has to last before it changes the filter

export function useFilter() {
  const [id, setId] = useState(FIRST.id)
  const [auto, setAuto] = useState(true)          // the gesture chooses
  const [pose, setPose] = useState(null)          // the gesture seen now
  const [family, setFamily] = useState(FIRST.family)
  return { id, setId, auto, setAuto, pose, setPose, family, setFamily, vhs: id === 'vhs-aberration' }
}

export function FilterLayer({ cam, filter }) {
  const canvas = useRef(null), tip = useRef(null), there = useRef(false), now = useRef(filter), again = useRef(null)
  now.current = filter
  const { id } = filter

  useEffect(() => {
    if (!cam.running) return
    let was = null, since = 0
    tip.current = null; there.current = false
    const off = cam.listen(({ hands, t }, at) => {
      const h = hands[0]
      if (h) tip.current = at(h.points[8])
      there.current = !!h
      const pose = POSES.includes(h?.gesture) ? h.gesture : null, f = now.current
      if (pose !== was) { was = pose; since = t }
      if (t - since < HELD) return
      if (f.pose !== pose) f.setPose(pose)
      if (f.auto && pose && f.id !== GESTURE_DEFAULTS[pose]) f.setId(GESTURE_DEFAULTS[pose])
    })
    return () => { off(); now.current.setPose(null) }
  }, [cam.running, cam.listen])

  // The effects count in pixels of a picture 1280 wide; the canvas is the part
  // of such a picture that can be seen.
  useEffect(() => {
    const c = canvas.current, ctx = c.getContext('2d')
    if (!cam.running) tip.current = null
    // No hand, no effect: it fades where the hand was last.
    const draw = (t) => {
      c.style.opacity = !cam.running || there.current ? 1 : 0
      const w = c.clientWidth, h = c.clientHeight, k = Math.max(w / 1280, h / 800), W = Math.round(w / k), H = Math.round(h / k)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      const p = tip.current || (cam.running ? { x: w / 2, y: h / 2 } : inPainting(c)(TIP))
      ctx.clearRect(0, 0, W, H)
      BY_ID[id]?.render(ctx, p.x / k, p.y / k, W, H, t)
      if (!cam.running || !there.current) return
      ctx.beginPath(); ctx.arc(p.x / k, p.y / k, 11, 0, 7); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(6, 8, 12, 0.45)'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke()
    }
    if (still()) {
      const paint = again.current = () => draw(1400)
      paint()
      const watch = new ResizeObserver(paint); watch.observe(c)
      const off = cam.running ? cam.listen(paint) : null
      return () => { off?.(); watch.disconnect() }
    }
    let frame, t0
    const step = (t) => { t0 ??= t; draw(t - t0); frame = requestAnimationFrame(step) }
    const eye = new IntersectionObserver((entries) => { cancelAnimationFrame(frame); if (entries.at(-1).isIntersecting) frame = requestAnimationFrame(step) })
    eye.observe(c)
    return () => { eye.disconnect(); cancelAnimationFrame(frame) }
  }, [cam.running, cam.listen, id])

  return (
    <>
      <canvas ref={canvas} aria-hidden className="sight-fill pointer-events-none transition-opacity duration-300" />
      {!cam.running && <div className="sight-fill touch-pan-y" data-testid="hand-paper" onPointerMove={(e) => { tip.current = under(e); again.current?.() }} />}
    </>
  )
}

export function FilterPanel({ cam, filter }) {
  const { id, setId, auto, setAuto, pose, family, setFamily } = filter
  return (
    <Panel aria-label="Filters">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold tracking-tight">{BY_ID[id].name}</h2>
        <Toggle on={auto} onChange={setAuto}>By gesture</Toggle>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {POSES.map((g) => (
          <li key={g}>
            <Button variant="subtle" className="sight-pose" data-on={auto && (cam.running ? pose === g : id === GESTURE_DEFAULTS[g])} onClick={() => { setAuto(true); setId(GESTURE_DEFAULTS[g]) }}>
              <HandTwin fingers={GESTURE_HANDS[g]} className="h-12 w-9 flex-none" />
              <span className="min-w-0 leading-tight">
                <span className="block text-[14px] font-semibold text-ink-1">{GESTURE_NAMES[g]}</span>
                <span className="mt-0.5 block text-[13px] text-ink-2">{BY_ID[GESTURE_DEFAULTS[g]].name}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <CategoryRail small marks={false} label="Kind of filter" unit={['filter', 'filters']} value={family} onChange={setFamily} className="mt-5"
        options={FAMILY_ORDER.map((k) => ({ key: k, label: FAMILY_LABELS[k], count: FILTERS.filter((f) => f.family === k).length }))} />
      <ul className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-5 lg:grid-cols-4">
        {FILTERS.filter((f) => f.family === family).map((f) => (
          <li key={f.id}><FilterPicture filter={f} on={id === f.id} onPick={() => { setId(f.id); setAuto(false) }} /></li>
        ))}
      </ul>
    </Panel>
  )
}

/** A filter as a small picture of itself on the painted hands. */
function FilterPicture({ filter, on, onPick }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, ctx = c.getContext('2d'), img = new Image()
    img.onload = () => {
      // The effects count in pixels, so they are drawn at half the size of the stage and shrunk.
      const W = 480, H = 480, k = c.width / W
      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.drawImage(img, 220, 60, 620, 620, 0, 0, W, H)
      const top = document.createElement('canvas'); top.width = W; top.height = H
      filter.render(top.getContext('2d'), W * 0.52, H * 0.6, W, H, 1400)
      ctx.drawImage(top, 0, 0)
    }
    img.src = '/samples/hands.webp'
    return () => { img.onload = null }
  }, [filter])
  return (
    <Button variant="subtle" aria-pressed={on} onClick={onPick} className="sight-filter">
      <canvas ref={ref} width="176" height="176" aria-hidden />
      <span>{filter.name}</span>
    </Button>
  )
}

/** The chromatic shift of the VHS filter works on the picture itself. */
export const VhsShift = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <defs>
      <filter id="hand-vhs" x="-5%" y="-5%" width="110%" height="110%">
        <feColorMatrix in="SourceGraphic" type="matrix" result="r" values="1 0 0 0 0   0 0 0 0 0   0 0 0 0 0   0 0 0 1 0" />
        <feColorMatrix in="SourceGraphic" type="matrix" result="g" values="0 0 0 0 0   0 1 0 0 0   0 0 0 0 0   0 0 0 1 0" />
        <feColorMatrix in="SourceGraphic" type="matrix" result="b" values="0 0 0 0 0   0 0 0 0 0   0 0 1 0 0   0 0 0 1 0" />
        <feOffset in="r" dx="3" dy="0" result="ro" />
        <feOffset in="b" dx="-3" dy="0" result="bo" />
        <feBlend in="g" in2="ro" mode="screen" result="rg" />
        <feBlend in="rg" in2="bo" mode="screen" />
      </filter>
    </defs>
  </svg>
)
