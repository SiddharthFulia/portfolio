// The data sets of a model as small pictures: what the points look like is the reason to
// take one or the other.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { loadSet, setOf } from '../../data/index.js'
import { readTheme, toneOf } from '../../stage/theme.js'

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
export const sizeOf = (set) => `${set.rows.toLocaleString('en-US')} rows, ${set.columns === 1 ? '1 column' : `${set.columns} columns`}`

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

function Picture({ id, show = [0, 1] }) {
  const box = useRef(null), [a, b] = show
  useEffect(() => {
    let here = true, data = null
    const draw = () => {
      const el = box.current
      if (!here || !el || !data) return
      const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = el.getContext('2d')
      if (!w) return
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      sketch(g, w, h, data, readTheme(el), [a, b].map((c) => Math.min(c, data.d - 1)))
      el.dataset.there = ''
    }
    dataOf(id).then((d) => { data = d; draw() }, () => {})
    const size = new ResizeObserver(draw)
    size.observe(box.current); window.addEventListener('themechange', draw)
    return () => { here = false; size.disconnect(); window.removeEventListener('themechange', draw) }
  }, [id, a, b])
  return <canvas ref={box} aria-hidden="true" />
}

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
export default function Sets({ ids, value, onChange, show }) {
  const row = useRef(null), chosen = setOf(value)
  const keys = (e) => {
    if (!STEP[e.key]) return
    e.preventDefault()
    const i = (ids.indexOf(value) + STEP[e.key] + ids.length) % ids.length
    onChange(ids[i]); row.current.children[i].focus({ preventScroll: true })
  }
  return (
    <div className="mlm-sets">
      <div ref={row} role="radiogroup" aria-label="Data" className="mlm-tiles" data-many={ids.length > 5 || undefined} style={{ '--cols': ids.length === 5 ? 5 : 4 }} onKeyDown={keys}>
        {ids.map((id) => { const s = setOf(id); return s && (
          <Button key={id} variant="bare" role="radio" aria-checked={id === value} tabIndex={id === value ? 0 : -1} aria-label={`${s.title}, ${sizeOf(s)}`} title={s.title} className="mlm-tile" onClick={() => onChange(id)}><Picture id={id} show={show} /></Button>
        ) })}
      </div>
      {chosen && <p className="mlm-set"><b>{chosen.title}</b><span>{sizeOf(chosen)}</span></p>}
    </div>
  )
}
