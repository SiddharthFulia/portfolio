// The street with the house as a picture, and over it the cells of the game:
// buttons without a look of their own, for fingers, keys and screen readers.
// Every sheet is painted once per size. When the last light is out, sheets that
// are already there fade in or out: stars, moonlight, the sleeping cat.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { paintCat, paintHouse, paintMoon, paintSky, paintStars, paintTown, paintTownLights, places } from './house'
import { makeLamps } from './lamps'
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

export default function Street({ n, lights, won, cursor, onPress, children }) {
  const stage = useRef(null), cross = useRef(null), lamps = useRef(null), sheets = useRef({})
  const [size, setSize] = useState(null)
  const plan = useMemo(() => size && places(size.w, size.h, n), [size, n])
  const on = (name) => (el) => { sheets.current[name] = el }

  useLayoutEffect(() => {
    let timer = 0
    const measure = () => { const { clientWidth: w, clientHeight: h } = stage.current ?? {}; if (w && h) setSize((s) => (s?.w === w && s.h === h ? s : { w, h })) }
    measure()
    const seen = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(measure, 90) })
    seen.observe(stage.current)
    return () => { clearTimeout(timer); seen.disconnect() }
  }, [])

  useEffect(() => {
    lamps.current = makeLamps(sheets.current.lamps, { tick: sounds.flip })
    return () => lamps.current.stop()
  }, [])

  useLayoutEffect(() => {
    if (!plan) return
    const { w, h, moon, cat } = plan, k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (w * h))), s = sheets.current
    paintSky(sheet(s.sky, w, h, k), plan)
    paintStars(sheet(s.stars, w, h, k), plan)
    paintMoon(sheet(s.moon, moon.r * 5.2, moon.r * 5.2, k), moon.r)
    paintTown(sheet(s.town, w, h, k), plan)
    paintTownLights(sheet(s.townLights, w, h, k), plan)
    paintHouse(sheet(s.house, w, h, k), plan)
    paintCat(sheet(s.awake, cat.s, cat.s, k), cat.s, false)
    paintCat(sheet(s.asleep, cat.s, cat.s, k), cat.s, true)
    // Moonlight has the shape of the house.
    const g = sheet(s.moonlight, w, h, k), light = g.createLinearGradient(0, 0, w, h)
    light.addColorStop(0, 'rgba(176,204,255,0.42)'); light.addColorStop(0.5, 'rgba(120,150,235,0.14)'); light.addColorStop(1, 'rgba(10,16,60,0.3)')
    g.drawImage(s.house, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = light; g.fillRect(0, 0, w, h)
  }, [plan])
  useEffect(() => { if (plan) lamps.current.fit(plan, sheets.current.house.width / plan.w) }, [plan])
  useEffect(() => { if (plan) lamps.current.show(lights, calm.matches) }, [plan, lights])
  useEffect(() => { if (won) sounds.night() }, [won])

  // The windows a press would change, shown under the mouse and the arrow keys.
  const point = (r, c) => {
    const el = cross.current
    if (!el) return
    el.toggleAttribute('data-on', r >= 0)
    if (r >= 0) el.style.transform = `translate(${((c - 1) * 100) / 3}%, ${((r - 1) * 100) / 3}%)`
  }
  useEffect(() => { if (cursor.on && !won) point(cursor.r, cursor.c); else point(-1) }, [cursor.on, cursor.r, cursor.c, won])

  const p = plan?.panel, left = lights.reduce((sum, x) => sum + x, 0)
  return (
    <div ref={stage} className="lo-stage" data-night={won || undefined} data-wide={plan?.wide || undefined}>
      <canvas ref={on('sky')} aria-hidden="true" data-scenery />
      <canvas ref={on('stars')} className="lo-stars" aria-hidden="true" data-scenery style={won ? undefined : { opacity: 0.42 * (1 - left / lights.length) ** 1.5 }} />
      <canvas ref={on('moon')} className="lo-moon" aria-hidden="true" data-scenery style={plan && { left: plan.moon.x - plan.moon.r * 2.6, top: plan.moon.y - plan.moon.r * 2.6, width: plan.moon.r * 5.2, height: plan.moon.r * 5.2 }} />
      <canvas ref={on('town')} aria-hidden="true" data-scenery />
      <canvas ref={on('townLights')} className="lo-evening" aria-hidden="true" data-scenery />
      <canvas ref={on('house')} aria-hidden="true" data-scenery />
      <canvas ref={on('moonlight')} className="lo-sleep" aria-hidden="true" data-scenery />
      <canvas ref={on('lamps')} aria-hidden="true" data-scenery />
      {['awake', 'asleep'].map((name) => <canvas key={name} ref={on(name)} className={name === 'awake' ? 'lo-evening' : 'lo-sleep'} aria-hidden="true" data-scenery style={plan && { left: plan.cat.x - plan.cat.s / 2, top: plan.cat.y - plan.cat.s, width: plan.cat.s, height: plan.cat.s }} />)}
      {plan && (
        <>
          <div role="grid" aria-label="Windows" className="lo-grid" style={{ left: plan.grid.x, top: plan.grid.y, width: plan.s, height: plan.s, '--n': n }} onPointerLeave={() => point(-1)}>
            {Array.from({ length: n }, (_, r) => (
              <div role="row" key={r} className="contents">
                {Array.from({ length: n }, (_, c) => (
                  <Button
                    key={c} variant="bare" role="gridcell" className="lo-cell" tabIndex={-1}
                    data-cursor={(cursor.on && cursor.r === r && cursor.c === c) || undefined}
                    aria-label={`Row ${r + 1}, column ${c + 1}, ${lights[r * n + c] ? 'on' : 'off'}`}
                    onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !won) point(r, c) }}
                    onClick={() => onPress(r, c)}
                  />
                ))}
              </div>
            ))}
            <svg ref={cross} className="lo-cross" viewBox="0 0 300 300" aria-hidden="true"><path d="M104 5H196V104H295V196H196V295H104V196H5V104H104Z" /></svg>
          </div>
          <div className="lo-panel" style={{ left: p.x, top: p.y, width: p.w, height: p.h }}>{children}</div>
        </>
      )}
    </div>
  )
}
