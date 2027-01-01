// A world drawn by the visitor: choose a brush, tap or drag over the cells. With the
// keyboard the arrows walk over the cells and Enter paints.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, RotateCcw, Undo2, X } from 'lucide-react'
import { Button } from '../../../../components/ui'
import { BRUSHES, LIMITS, paint, problemOf, resize } from '../../../models/_worlds/worlds.js'
import { Screen } from '../../../stage/View.jsx'
import Param from '../../parts/Param'
import './live.css'

const MOVE = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }
const SIZES = [['w', 'Columns'], ['h', 'Rows']].map(([id, label]) => ({ id, label, kind: 'whole', min: LIMITS[id][0], max: LIMITS[id][1], step: 1, def: LIMITS[id][0] }))

function Swatch({ kind }) {
  const box = useRef(null)
  useEffect(() => { box.current.show({ w: 1, h: 1, kinds: [kind] }, 0, true) }, [kind])
  return <span aria-hidden="true" data-sign={/ice|wind|gale/.test(kind) || undefined}><Screen ref={box} id="cells" small /></span>
}

/** now: a ref that always holds the world as it is drawn, for a button outside. */
export default function Draw({ world: given, first, now, onDone }) {
  const [world, setWorld] = useState(given), [brush, setBrush] = useState('wall'), [at, setAt] = useState(null)
  const grid = useRef(null), screen = useRef(null), past = useRef([]), stroke = useRef(null)
  const wrong = useMemo(() => problemOf(world), [world]), chosen = BRUSHES.find((b) => b.kind === brush), view = useMemo(() => ({ w: world.w, h: world.h, kinds: world.kinds }), [world])
  now.current = wrong ? null : { w: world.w, h: world.h, kinds: world.kinds }
  const keep = () => { past.current = [...past.current.slice(-60), world] }
  const put = (next) => { if (next !== world) { keep(); setWorld(next) } }
  useEffect(() => { screen.current.show(view, 0, true) }, [view])
  useEffect(() => { grid.current.focus({ preventScroll: true }) }, [])

  // The drawing of the stage puts the cells in its middle, as large as they fit.
  const cellAt = (e) => {
    const r = grid.current.getBoundingClientRect(), s = Math.min((r.width - 2) / world.w, (r.height - 2) / world.h, 92), x = Math.floor((e.clientX - r.left - (r.width - s * world.w) / 2) / s), y = Math.floor((e.clientY - r.top - (r.height - s * world.h) / 2) / s)
    return x >= 0 && y >= 0 && x < world.w && y < world.h ? [x, y] : null
  }
  const down = (e) => {
    const c = cellAt(e)
    if (!c || e.button) return
    e.currentTarget.setPointerCapture(e.pointerId); keep(); setAt(null)
    // A press on what is already there takes it away.
    const same = world.kinds[c[1] * world.w + c[0]] === brush && brush !== 'start' && brush !== 'goal'
    stroke.current = { kind: same ? 'free' : brush, last: c }
    setWorld(paint(world, ...c, stroke.current.kind))
  }
  const move = (e) => {
    const on = stroke.current, c = on && cellAt(e)
    if (!c || (c[0] === on.last[0] && c[1] === on.last[1])) return
    const [x, y] = on.last, n = Math.max(Math.abs(c[0] - x), Math.abs(c[1] - y)) // a quick hand leaves no gaps
    on.last = c
    setWorld((w) => { for (let i = 1; i <= n; i++) w = paint(w, Math.round(x + ((c[0] - x) * i) / n), Math.round(y + ((c[1] - y) * i) / n), on.kind); return w })
  }
  const up = () => { stroke.current = null }
  const keys = (e) => {
    const [x, y] = at ?? [0, 0]
    if (MOVE[e.key]) { e.preventDefault(); setAt(at ? [Math.min(world.w - 1, Math.max(0, x + MOVE[e.key][0])), Math.min(world.h - 1, Math.max(0, y + MOVE[e.key][1]))] : [0, 0]) }
    else if ((e.key === 'Enter' || e.key === ' ') && at) { e.preventDefault(); put(paint(world, x, y, world.kinds[y * world.w + x] === brush ? 'free' : brush)) }
    else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo() }
  }
  const undo = () => { const last = past.current.at(-1); if (last) { past.current = past.current.slice(0, -1); setWorld(last) } }
  const empty = () => put({ ...world, kinds: world.kinds.map((k) => (k === 'start' || k === 'goal' ? k : 'free')) })
  const here = at && BRUSHES.find((b) => b.kind === world.kinds[at[1] * world.w + at[0]])

  return (
    <div className="mlm-draw" style={{ '--ratio': world.h / world.w }}>
      <div className="mlm-draw-top">
        <div role="radiogroup" aria-label="Brush" className="mlm-brushes">
          {BRUSHES.map((b) => <Button key={b.kind} variant="bare" role="radio" aria-checked={b.kind === brush} title={b.say} onClick={() => setBrush(b.kind)}><Swatch kind={b.kind} />{b.label}</Button>)}
        </div>
        <p className="ml-small">{chosen.say}</p>
      </div>
      <div ref={grid} className="mlm-grid" tabIndex={0} role="application" aria-label={`Drawing with ${world.w} columns and ${world.h} rows. The arrow keys walk over the cells, Enter paints.`} style={{ '--w': world.w, '--h': world.h }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onBlur={() => setAt(null)}>
        <Screen ref={screen} id="cells" />
        {at && <i aria-hidden="true" style={{ '--x': at[0], '--y': at[1] }} />}
      </div>
      <p className="sr-only" aria-live="polite">{at ? `Column ${at[0] + 1}, row ${at[1] + 1}: ${here?.label ?? ''}` : ''}</p>
      <div className="mlm-draw-foot">
        <div className="mlm-draw-size">{SIZES.map((p) => <Param key={p.id} of={p} value={world[p.id]} onChange={(v) => put(resize(world, p.id === 'w' ? v : world.w, p.id === 'h' ? v : world.h))} />)}</div>
        <p className="mlm-draw-wrong" role="status">{wrong}</p>
        <div className="mlm-draw-go">
          <Button variant="primary" size="large" icon={<Play size={17} aria-hidden />} disabled={!!wrong} onClick={() => onDone(now.current)}>Train on it</Button>
          <Button size="large" className="mlm-dice" icon={<Undo2 size={18} />} aria-label="Undo" title="Undo" disabled={!past.current.length} onClick={undo} />
          <Button size="large" onClick={empty}>Empty it</Button>
          <Button size="large" className="mlm-dice" icon={<RotateCcw size={18} />} aria-label="As it was at first" title="As it was at first" onClick={() => put({ ...world, w: first.w, h: first.h, kinds: first.kinds })} />
          <Button size="large" className="mlm-dice" icon={<X size={19} />} aria-label="Close without training" title="Close" onClick={() => onDone(null)} />
        </div>
      </div>
    </div>
  )
}
