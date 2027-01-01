// What the model makes of a place in its small space: move the dot, and the picture changes.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MoveRight, MoveUp } from 'lucide-react'
import CategoryRail from '../../../../components/redesign/ui/CategoryRail'
import { readTheme, toneOf } from '../../../stage/theme.js'
import { shown } from '../../parts/Param'
import Glyph from './Glyph'

const MOVE = { ArrowUp: [0, 1], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowLeft: [-1, 0] }, MANY = 12, MOST = 900

export default function Make({ model, got, data }) {
  const state = useMemo(() => model.load(got.saved), [model, got]), box = useMemo(() => model.make.box(state), [model, state]), { x, y } = box
  const [at, setAt] = useState([0.62, 0.42]), [ground, setGround] = useState('rows'), map = useRef(null), held = useRef(false), { picture } = data
  const place = useCallback(([a, b]) => [x[0] + a * (x[1] - x[0]), y[0] + b * (y[1] - y[0])], [x, y])
  const made = useMemo(() => model.make.draw(state, Float64Array.from(place(at)), 1), [model, state, at, place])

  useEffect(() => {
    const el = map.current, draw = () => {
      const size = el.clientWidth, dpr = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d'), theme = readTheme(el)
      if (!size) return
      el.width = el.height = Math.round(size * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (ground === 'made') { // the whole space at once
        const places = new Float64Array(MANY * MANY * 2)
        for (let i = 0; i < MANY * MANY; i++) places.set(place([((i % MANY) + 0.5) / MANY, 1 - (Math.floor(i / MANY) + 0.5) / MANY]), i * 2)
        const all = model.make.draw(state, places, MANY * MANY), [w, h] = picture, cell = size / MANY, s = (cell - 3) / Math.max(w, h)
        for (let i = 0; i < MANY * MANY; i++) for (let p = 0; p < w * h; p++) {
          const v = all[i * w * h + p] / data.most
          if (v > 0.06) { g.fillStyle = theme.css('ink1', Math.min(1, v)); g.fillRect((i % MANY) * cell + 1.5 + (p % w) * s, Math.floor(i / MANY) * cell + 1.5 + Math.floor(p / w) * s, s + 0.3, s + 0.3) }
        }
      } else {
        const Z = model.space(state, data.X, data.n), k = Z.length / data.n, step = Math.max(1, Math.ceil(data.n / MOST))
        for (let r = 0; r < data.n; r += step) {
          g.fillStyle = theme.css(data.classes && data.y ? toneOf(data.y[r]) : 'a', 0.75); g.beginPath()
          g.arc(((Z[r * k] - x[0]) / (x[1] - x[0])) * size, size - (k > 1 ? (Z[r * k + 1] - y[0]) / (y[1] - y[0]) : 0.5) * size, 2.4, 0, 7); g.fill()
        }
      }
    }
    draw(); const see = new ResizeObserver(draw)
    see.observe(el); window.addEventListener('themechange', draw)
    return () => { see.disconnect(); window.removeEventListener('themechange', draw) }
  }, [model, state, ground, data, picture, place, x, y])

  const fit = (v) => Math.min(1, Math.max(0, v))
  const to = (e) => { const r = map.current.getBoundingClientRect(); setAt([fit((e.clientX - r.left) / r.width), fit(1 - (e.clientY - r.top) / r.height)]) }
  const keys = (e) => { const m = MOVE[e.key]; if (!m) return; e.preventDefault(); const s = e.shiftKey ? 0.1 : 0.025; setAt(([a, b]) => [fit(a + m[0] * s), fit(b + m[1] * s)]) }
  const [a, b] = place(at)
  return (
    <section className="ml-panel mlm-box mlm-make" aria-label="Move through the small space">
      <div className="mlm-box-top"><h3 className="text-h3">Move through the small space</h3><p>Every place stands for {picture ? 'a picture' : 'a row'}. Most of them lie between the rows the model has seen, and it makes something up for them.</p></div>
      <div className="mlm-make-row">
        <div>
          <div className="mlm-map" onPointerDown={(e) => { if (!e.button) to(e) }}>
            <canvas ref={map} aria-hidden="true" />
            <i role="slider" tabIndex={0} aria-label="Place in the small space, the arrow keys move it" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at[0] * 100)} aria-valuetext={`${shown(a, 2)} across, ${shown(b, 2)} up`} style={{ left: `${at[0] * 100}%`, top: `${(1 - at[1]) * 100}%` }}
              onKeyDown={keys} onPointerDown={(e) => { e.stopPropagation(); held.current = true; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={(e) => held.current && to(e)} onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }} />
          </div>
          <p className="ml-small mlm-map-axes"><span><MoveRight size={16} aria-label="Across:" role="img" />{box.axes?.x}</span><span><MoveUp size={16} aria-label="Up:" role="img" />{box.axes?.y}</span></p>
        </div>
        <div className="mlm-made">
          {picture && <CategoryRail label="What lies under the dot" small cell={110} value={ground} onChange={setGround} options={[{ key: 'rows', label: 'Rows of the data' }, { key: 'made', label: 'What it makes' }]} />}
          {picture ? <Glyph values={made} size={picture} most={data.most} label="The picture for this place" />
            : <dl>{data.columns.slice(0, 14).map((c, i) => <div key={c.name}><dt>{c.name}</dt><dd className="ml-num">{shown(made[i], 3)}</dd></div>)}</dl>}
          {!picture && data.columns.length > 14 && <p className="ml-small">And {data.columns.length - 14} more columns.</p>}
        </div>
      </div>
    </section>
  )
}
