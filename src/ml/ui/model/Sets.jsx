// The data sets of a model as small pictures: what the points look like is the reason to
// take one or the other. A model that learns by trying shows its worlds here.
import { useEffect, useMemo, useRef, useState } from 'react'
import { PencilLine } from 'lucide-react'
import { Button } from '../../../components/ui'
import Credit from '../parts/Credit'
import { loadSet, setOf } from '../../data/index.js'
import { readTheme, toneOf } from '../../stage/theme.js'
import { readable } from '../../core/fit.js'
import { dataOfWorld, sketchWorld } from './live/worlds.js'
import { setsOf, worldOf } from './setup.js'

const kept = new Map()
/** The data of a set, fetched or made once. */
export function dataOf(id) {
  if (!kept.has(id)) { const p = loadSet(id); kept.set(id, p); p.catch(() => kept.delete(id)) }
  return kept.get(id)
}
/** { data, error } of the set with this id; data is null until it is there, and for a model without data. */
export function useSet(id) {
  const [got, setGot] = useState({ id: null })
  useEffect(() => {
    if (!id) return undefined
    let here = true
    dataOf(id).then((data) => here && setGot({ id, data }), () => here && setGot({ id, error: 'This data set could not be loaded. Check the connection and try again.' }))
    return () => { here = false }
  }, [id])
  return got.id === id ? got : { data: null }
}
/** What a setup trains on: { data, error, ready }. */
export function useData({ model }, { set, drawn }) {
  const { data, error } = useSet(model.needs ? set : null), world = useMemo(() => worldOf(model, set, drawn), [model, set, drawn])
  return world ? { data: dataOfWorld(world), ready: true } : { data, error, ready: !model.needs || !!data }
}
export const sizeOf = (set) => `${readable(set.rows)} rows, ${set.columns === 1 ? '1 column' : `${set.columns} columns`}`

/** Draws what a set looks like into w × h: digits as digits, a series as a line, everything else as points. */
function sketch(g, w, h, data, theme, [i, j]) {
  const { X, y, n, d, classes, picture, most = 16 } = data
  if (picture) {
    const [pw, ph] = picture, across = 4, down = 3, s = Math.min((w - 10) / across / pw, (h - 8) / down / ph), x0 = (w - s * pw * across) / 2, y0 = (h - s * ph * down) / 2
    for (let k = 0; k < across * down; k++) for (let p = 0; p < pw * ph; p++) {
      const v = X[k * d + p] / most
      if (v > 0.08) { g.fillStyle = theme.css('ink1', v); g.fillRect(x0 + ((k % across) * pw + (p % pw)) * s, y0 + (Math.floor(k / across) * ph + Math.floor(p / pw)) * s, s + 0.3, s + 0.3) }
    }
    return
  }
  const words = data.text ?? data.texts?.[0]
  if (words) { // as many whole words as there is room for
    const line = 12, rows = Math.floor((h - 8) / line), all = words.slice(0, 200).split(/\s+/)
    g.font = `500 10px ${getComputedStyle(g.canvas).fontFamily}`; g.fillStyle = theme.css('ink2'); g.textBaseline = 'middle'
    for (let r = 0, at = 0; r < rows; r++) {
      let now = ''
      while (at < all.length && g.measureText(`${now} ${all[at]}`).width < w - 12) now = `${now} ${all[at++]}`.trim()
      g.fillText(now, 7, (h - rows * line) / 2 + (r + 0.5) * line)
    }
    return
  }
  if (d === 1 && data.columns[0]?.kind === 'class') { // signs one after the other, a dot among them is nothing
    const s = 9, gap = 2.5, across = Math.floor((w - 10 + gap) / (s + gap)), down = Math.floor((h - 8 + gap) / (s + gap)), left = (w - across * (s + gap) + gap) / 2, top = (h - down * (s + gap) + gap) / 2, none = data.columns[0].classes?.[X[1]] === '.' ? X[1] : -1
    for (let k = 0; k < across * down; k++) { g.fillStyle = X[k] === none ? theme.css('ink2', 0.22) : theme.css(toneOf(X[k])); g.beginPath(); g.roundRect(left + (k % across) * (s + gap), top + Math.floor(k / across) * (s + gap), s, s, 2.5); g.fill() }
    return
  }
  const plain = d === 1, px = (r) => (plain ? X[r] : X[r * d + i]), py = (r) => (plain ? y?.[r] ?? 0 : X[r * d + j]), step = Math.max(1, Math.floor(n / 260))
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (let r = 0; r < n; r += step) { const a = px(r), b = py(r); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b) }
  const pad = 7, X1 = (v) => pad + ((v - x0) / (x1 - x0 || 1)) * (w - 2 * pad), Y1 = (v) => h - pad - ((v - y0) / (y1 - y0 || 1)) * (h - 2 * pad)
  if (plain && data.columns[0]?.name && /month|time/.test(data.columns[0].name)) {
    g.beginPath(); for (let r = 0; r < n; r++) g.lineTo(X1(px(r)), Y1(py(r)))
    g.strokeStyle = theme.css('a'); g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke()
    return
  }
  for (let r = 0; r < n; r += step) {
    const t = classes && y ? toneOf(y[r]) : 'a'
    g.fillStyle = theme.css(t, 0.9)
    g.beginPath(); g.arc(X1(px(r)), Y1(py(r)), plain ? 1.5 : 1.35, 0, 7); g.fill()
  }
}

function Picture({ id, world, show = [0, 1] }) {
  const box = useRef(null), [a, b] = show
  useEffect(() => {
    let here = true, data = world ?? null
    const draw = () => {
      const el = box.current
      if (!here || !el || !data) return
      const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')
      if (!w) return
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (world) sketchWorld(g, w, h, world, readTheme(el)); else sketch(g, w, h, data, readTheme(el), [a, b].map((c) => Math.min(c, data.d - 1)))
      el.dataset.there = ''
    }
    if (!world) dataOf(id).then((d) => { data = d; draw() }, () => {})
    const size = new ResizeObserver(draw)
    size.observe(box.current); window.addEventListener('themechange', draw)
    return () => { here = false; size.disconnect(); window.removeEventListener('themechange', draw) }
  }, [id, world, a, b])
  return <canvas ref={box} aria-hidden="true" />
}

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
/** onDraw: opens the drawing of a world that may be changed. */
export default function Sets({ loaded, setup, onChange, onDraw }) {
  const row = useRef(null), { page, model } = loaded, { set: value, drawn } = setup, ids = setsOf(loaded)
  const world = useMemo(() => worldOf(model, value, drawn), [model, value, drawn]), chosen = world ?? setOf(value)
  const of = (id) => (model.worlds ? (id === value ? world : worldOf(model, id, drawn)) : setOf(id))
  const keys = (e) => {
    if (!STEP[e.key]) return
    e.preventDefault()
    const i = (ids.indexOf(value) + STEP[e.key] + ids.length) % ids.length
    onChange(ids[i]); row.current.children[i].focus({ preventScroll: true })
  }
  if (!ids.length || (!model.needs && !model.worlds)) return null
  return (
    <div className="mlm-sets">
      <div ref={row} role="radiogroup" aria-label={model.worlds ? 'World' : 'Data'} className="mlm-tiles" data-many={ids.length > 5 || undefined} style={{ '--cols': ids.length > 6 ? 4 : Math.max(4, ids.length) }} onKeyDown={keys}>
        {ids.map((id) => { const s = of(id); return s && (
          <Button key={id} variant="bare" role="radio" aria-checked={id === value} tabIndex={id === value ? 0 : -1} aria-label={`${s.title}, ${model.worlds ? s.about : sizeOf(s)}`} title={s.title} className="mlm-tile" onClick={() => onChange(id)}><Picture id={id} world={model.worlds ? s : undefined} show={page.stage.show} /></Button>
        ) })}
      </div>
      <div className="mlm-told">
        {chosen && <div className="mlm-set"><b>{chosen.title}</b>{world ? <p>{readable(world.about)}</p> : <span>{sizeOf(chosen)}</span>}</div>}
        {!world && <Credit of={chosen} />}
        {world?.draw && onDraw && <Button className="mlm-drawn" icon={<PencilLine size={17} aria-hidden />} onClick={onDraw}>Draw your own</Button>}
      </div>
    </div>
  )
}
