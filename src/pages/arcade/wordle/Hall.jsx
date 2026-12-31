// The station hall as a picture: the evening outside, a train, the hall, and the
// board with its flaps. Every sheet is painted once per size of the stage; the
// train is a finished picture that only moves along.

import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COLS } from './engine'
import { paintInside, paintOutside, paintTrain, trackOf } from './scene'
import { makePanel } from './panel'
import { places } from './places'
import sounds from './sounds'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const MOST = 2.4e6 // pixels of one sheet: a 4K window must not cost more than it shows

const sheet = (canvas, w, h, k) => {
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  const g = canvas.getContext('2d')
  g.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  return g
}

// `show` is what panel.show() takes, `train` is '', 'stops' or 'passes'.
export default function Hall({ rows, show, train, board, marks, children }) {
  const stage = useRef(null), outside = useRef(null), coach = useRef(null), inside = useRef(null), flaps = useRef(null), panel = useRef(null)
  const [size, setSize] = useState(null)
  const plan = useMemo(() => size && places(size.w, size.h, rows), [size, rows])

  useLayoutEffect(() => {
    let timer = 0
    const measure = () => { const { clientWidth: w, clientHeight: h } = stage.current ?? {}; if (w && h) setSize((s) => (s?.w === w && s.h === h ? s : { w, h })) }
    measure()
    const seen = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(measure, 90) })
    seen.observe(stage.current)
    return () => { clearTimeout(timer); seen.disconnect() }
  }, [])

  useEffect(() => {
    panel.current = makePanel(flaps.current, { clack: sounds.clack })
    return () => panel.current.stop()
  }, [])
  useImperativeHandle(board, () => ({ rattle: (row) => { if (!calm.matches) panel.current.rattle(row) }, cheer: (row) => { if (!calm.matches) panel.current.cheer(row) } }), [])

  useLayoutEffect(() => {
    if (!plan) return undefined
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (plan.w * plan.h)))
    let gone = false
    const paint = () => {
      if (gone) return
      paintOutside(sheet(outside.current, plan.w, plan.h, k), plan)
      paintInside(sheet(inside.current, plan.w, plan.h, k), plan)
      panel.current?.fit(plan, k)
    }
    paint()
    // The letters are drawn, so they need their font before they can be right.
    if (!document.fonts.check('700 20px Poppins')) document.fonts.load('700 20px Poppins').then(paint, () => {})
    return () => { gone = true }
  }, [plan])

  useEffect(() => { if (plan) panel.current.show(show, calm.matches) }, [plan, show])

  // The train is painted when it is needed for the first time.
  const track = plan && trackOf(plan), long = plan && Math.round(Math.max(plan.w * 1.25, plan.arch.half * 3.4))
  useEffect(() => {
    if (!train || !plan) return undefined
    const el = coach.current, { high } = track, { x, half } = plan.arch
    paintTrain(sheet(el, long, high, Math.min(window.devicePixelRatio || 1, 2, 4000 / long)), long, high)
    const stop = Math.round(plan.wide ? x - half * 0.72 : -plan.w * 0.12)
    const at = (px) => ({ transform: `translateX(${Math.round(px)}px)` })
    if (calm.matches) { Object.assign(el.style, at(train === 'stops' ? stop : plan.w + 40)); return undefined }
    const run = train === 'stops'
      ? el.animate([at(plan.w + 20), at(stop)], { duration: 2600, easing: 'cubic-bezier(0.12, 0.62, 0.22, 1)', fill: 'both' })
      : el.animate([at(plan.w + 20), at(-long - 40)], { duration: 3000, easing: 'cubic-bezier(0.5, 0.1, 0.75, 0.6)', delay: 350, fill: 'both' })
    return () => run.cancel()
  }, [train, plan]) // eslint-disable-line react-hooks/exhaustive-deps

  const m = plan?.machine
  return (
    <div ref={stage} className="wd-stage" data-wide={plan?.wide || undefined}>
      <canvas ref={outside} aria-hidden="true" data-scenery />
      {train && plan && <canvas ref={coach} aria-hidden="true" data-scenery style={{ width: long, height: track.high, top: track.rail - track.high * 0.93 }} />}
      {plan && <Signal plan={plan} track={track} state={train} />}
      <canvas ref={inside} aria-hidden="true" data-scenery />
      {plan?.clock && <Hands {...plan.clock} />}
      <canvas ref={flaps} aria-hidden="true" data-scenery />
      {plan && (
        <>
          <div role="group" aria-label="Board">
            {Array.from({ length: rows * COLS }, (_, i) => {
              const { x, y, w, h } = plan.tile(Math.floor(i / COLS), i % COLS)
              return <div key={i} className="wd-tile" role="img" aria-label={marks(Math.floor(i / COLS), i % COLS)} style={{ left: x, top: y, width: w, height: h }} />
            })}
          </div>
          <div className="wd-machine" style={{ left: m.x, top: m.y, width: m.w, height: m.h, '--rim': `${m.rim}px`, '--key': `${m.key}px`, '--say': `${m.say}px`, '--act': `${m.act}px` }}>{children}</div>
        </>
      )}
    </div>
  )
}

// The lights on the mast: red until the train may come in.
function Signal({ plan, track, state }) {
  const u = track.high / 130, x = plan.arch.x + plan.arch.half * 0.72, y = track.rail - track.high * 1.42
  return <i className="wd-signal" data-go={state === 'stops' || undefined} style={{ left: x - 5 * u, top: y + 4 * u, '--s': `${10 * u}px` }} />
}

// The clock of the hall shows the time it is.
function Hands({ x, y, r }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setTimeout(() => setNow(new Date()), 60000 - (Date.now() % 60000) + 20)
    return () => clearTimeout(id)
  }, [now])
  const minutes = now.getHours() * 60 + now.getMinutes()
  return (
    <div className="wd-hands" aria-hidden="true" style={{ left: x, top: y, '--r': `${r}px` }}>
      <i style={{ transform: `rotate(${minutes / 2}deg)` }} />
      <i style={{ transform: `rotate(${(minutes % 60) * 6}deg)` }} />
    </div>
  )
}
