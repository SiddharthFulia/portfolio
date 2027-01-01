// series: lines over one measure, often time, with a band around one of them and an upright line at the place that counts now.
// For the analysis it also takes: range and span (fixed ends of y and x), diagonal, lines with dots or an x of their own, mark [x, y],
// mute lines that nobody names, a rug of ticks where rows lie, whole numbers under the plot, and onMove: then the upright line can be taken hold of.
import { num } from '../fmt.js'
import { markFor, shapeOfTone } from '../marks.jsx'
import { Axes, clamp, ok, Pane, Poly, rangeOf, roomy, TAU } from '../paint.js'

const NONE = [], DASH = [6, 5], toneAt = (l, i) => l.tone ?? 'abcdefgh'[i % 8]

class Series extends Pane {
  constructor(box, env) { super(box, env); this.axes = new Axes(); this.lines = []; this.low = null; this.high = null }
  to(view, k) {
    this.view = view ?? {}
    const { x = NONE, lines = NONE, band, span, range, at, mark } = this.view, old = this.lines
    this.lines = lines.map((l, i) => ({ poly: (old[i] && old[i].label === l.label ? old[i].poly : new Poly()).to({ x: l.x ?? x, y: clip(l.y ?? NONE, (l.x ?? x).length) }, k), tone: toneAt(l, i), dash: l.dash ?? i >= 8, dots: l.dots, label: l.label ?? '', wide: l.wide, mute: !!l.mute, loose: !!l.dots && !same(l.x, x) }))
    if (band) { this.low = (this.low ?? new Poly()).to({ x, y: clip(band.low ?? NONE, x.length) }, k); this.high = (this.high ?? new Poly()).to({ x, y: clip(band.high ?? NONE, x.length) }, k); this.bandTone = band.tone ?? 'main' } else this.low = this.high = null
    // The ends hold for the whole run and only grow.
    let [x0, x1] = rangeOf(x), y0 = Infinity, y1 = -Infinity
    for (const l of lines) { [y0, y1] = rangeOf(l.y, y0, y1); if (l.x) [x0, x1] = rangeOf(l.x, x0, x1) }
    if (band) { [y0, y1] = rangeOf(band.low, y0, y1); [y0, y1] = rangeOf(band.high, y0, y1) }
    if (mark) { y0 = Math.min(y0, mark[1]); y1 = Math.max(y1, mark[1]) }
    if (!(x1 > x0)) [x0, x1] = roomy([x0, x1], 0)
    if (span) [x0, x1] = span
    if (range) [y0, y1] = range
    else {
      const t = this.axes.to, kept = !this.axes.fresh && this.key === x.length && !this.axes.renamed(this.#names())
      ;[y0, y1] = roomy([y0, y1], 0.07)
      if (kept) { y0 = Math.min(y0, t[2]); y1 = Math.max(y1, t[3]) }
      this.key = x.length
    }
    if (ok(x0 + x1 + y0 + y1) && x1 > x0 && y1 > y0 && (this.axes.aim(x0, x1, y0, y1) || this.axes.renamed(this.#names()))) this.#place()
    this.a0 = ok(this.a1) ? this.a0 + (this.a1 - this.a0) * k : at; this.a1 = at
    if (!ok(this.a0)) this.a0 = at
  }
  #names() { return this.view?.axes ?? { x: this.env.names?.x, y: this.env.names?.y } }
  #place() { if (this.w) this.axes.place(this, { bare: this.env.small, names: this.#names(), whole: !!this.view?.whole }) }
  fit() { if (this.w) this.#place() }

  draw(k) {
    this.k = k
    const g = this.clear(), a = this.axes, { theme, view } = this
    if (!this.w || !view) return
    a.go(k); a.draw(this); a.clip(g)
    if (view.diagonal) { const t = a.now; g.strokeStyle = theme.css('ink2', 0.55); g.lineWidth = 1.5; g.setLineDash(DASH); g.beginPath(); g.moveTo(a.X(t[0]), a.Y(t[2])); g.lineTo(a.X(t[1]), a.Y(t[3])); g.stroke(); g.setLineDash(NONE) }
    if (this.low) this.#band(g, k)
    if (view.rug?.length) { g.strokeStyle = theme.css('ink2', 0.5); g.lineWidth = 1; g.beginPath(); for (let i = 0; i < view.rug.length; i++) { const x = a.X(view.rug[i]); if (ok(x)) { g.moveTo(x, a.bottom - 6); g.lineTo(x, a.bottom) } } g.stroke() }
    g.lineJoin = 'round'
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const l = this.lines[i], p = l.poly
      if (!p.n) continue
      const color = theme.css(l.tone === 'quiet' ? 'ink2' : l.tone, l.tone === 'quiet' ? 0.6 : 1)
      if (l.dots) { this.#dots(g, l, k); continue }
      g.setLineDash(l.dash ? DASH : NONE); g.lineCap = l.dash ? 'butt' : 'round'; g.beginPath(); p.trace(g, a, k)
      g.strokeStyle = color; g.lineWidth = l.wide ?? (l.tone === 'quiet' ? 1.25 : 2.25); g.stroke()
    }
    g.setLineDash(NONE)
    const at = this.a0 + (this.a1 - this.a0) * k
    if (ok(at)) {
      const x = a.X(at), grip = this.env.opts?.onMove
      g.strokeStyle = theme.css('main', grip ? 1 : 0.75); g.lineWidth = grip ? 2 : 1.5; g.beginPath(); g.moveTo(x, a.top); g.lineTo(x, a.bottom); g.stroke()
      if (grip) { g.fillStyle = theme.css('main'); g.strokeStyle = theme.css('ground'); g.lineWidth = 3; g.beginPath(); g.roundRect(x - 7, a.top + a.ph / 2 - 15, 14, 30, 7); g.stroke(); g.fill(); g.strokeStyle = theme.css('ground', 0.75); g.lineWidth = 1.5; g.beginPath(); for (const q of GRIP) { g.moveTo(x + q, a.top + a.ph / 2 - 5); g.lineTo(x + q, a.top + a.ph / 2 + 5) } g.stroke() }
      else for (const l of this.lines) { const y = a.Y(valueAt(l.poly, at)); if (ok(y) && l.tone !== 'quiet' && !l.mute && !l.loose) { g.fillStyle = theme.css(l.tone); g.strokeStyle = theme.css('ground'); g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.stroke(); g.fill() } }
    }
    if (view.mark) { const x = a.X(view.mark[0]), y = a.Y(view.mark[1]); g.fillStyle = theme.css('main'); g.strokeStyle = theme.css('ground'); g.lineWidth = 3; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.stroke(); g.fill() }
    if (this.hover) {
      const x = a.X(this.hover.x)
      g.strokeStyle = theme.css('ink1', 0.45); g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x) + 0.5, a.top); g.lineTo(Math.round(x) + 0.5, a.bottom); g.stroke()
      for (const l of this.lines) { const y = a.Y(valueAt(l.poly, this.hover.x)); if (ok(y) && !l.mute && !l.loose) { g.fillStyle = theme.css(l.tone === 'quiet' ? 'ink2' : l.tone); g.strokeStyle = theme.css('ground'); g.lineWidth = 2; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.stroke(); g.fill() } }
    }
    g.restore()
  }
  #dots(g, { poly: p, tone }, k) {
    const r = clamp(Math.sqrt((this.axes.pw * this.axes.ph) / p.n) * 0.14, 1.8, 4.5), m = markFor(this.theme, { color: tone, shape: shapeOfTone(tone), r, dpr: this.dpr, rim: r > 3 ? 1.25 : 0.75 })
    for (let i = 0; i < p.n; i++) { const x = this.axes.X(p.nowX(i, k)), y = this.axes.Y(p.nowY(i, k)); if (ok(x + y)) g.drawImage(m.img, x - m.half, y - m.half, m.half * 2, m.half * 2) }
  }
  #band(g, k) {
    const a = this.axes, { low, high } = this
    g.fillStyle = this.theme.css(this.bandTone, 0.16)
    let from = -1
    for (let i = 0; i <= high.n; i++) { // each piece without a gap is a shape of its own
      const good = i < high.n && ok(high.nowY(i, k)) && ok(low.nowY(i, k))
      if (good && from < 0) from = i
      if (!good && from >= 0) {
        g.beginPath()
        for (let j = from; j < i; j++) g.lineTo(a.X(high.nowX(j, k)), a.Y(high.nowY(j, k)))
        for (let j = i - 1; j >= from; j--) g.lineTo(a.X(low.nowX(j, k)), a.Y(low.nowY(j, k)))
        g.closePath(); g.fill(); from = -1
      }
    }
  }
  at(px, py) {
    const a = this.axes, x = this.view?.x
    if (!x?.length || !this.w || !ok(a.sx) || !a.holds(px, py, 12)) return null
    const dots = this.lines.find((l) => l.dots)
    if (dots && !this.lines.some((l) => !l.dots)) { // only points: the nearest one
      let best = 900, hit = -1
      for (let i = 0; i < dots.poly.n; i++) { const d = (a.X(dots.poly.tx[i]) - px) ** 2 + (a.Y(dots.poly.ty[i]) - py) ** 2; if (d < best) { best = d; hit = i } }
      return hit < 0 ? null : { key: { x: dots.poly.tx[hit] }, x: a.X(dots.poly.tx[hit]), y: a.Y(dots.poly.ty[hit]), title: dots.label, rows: [[a.nameX || 'x', num(dots.poly.tx[hit])], [a.nameY || 'y', num(dots.poly.ty[hit])]] }
    }
    const want = a.backX(px)
    let near = x[0]
    for (let i = 0; i < x.length; i++) if (ok(x[i]) && Math.abs(x[i] - want) < Math.abs(near - want)) near = x[i]
    const rows = this.lines.filter((l) => !l.mute && !l.loose).slice(0, 12).map((l) => [l.label, num(valueAt(l.poly, near))])
    if (this.low) { const lo = valueAt(this.low, near), hi = valueAt(this.high, near); if (ok(lo + hi)) rows.push(['Band', `${num(lo)} to ${num(hi)}`]) }
    return { key: { x: near }, x: a.X(near), y: py, title: `${a.nameX || 'x'} ${num(near)}`, rows }
  }
  /** Where the hand is, in the measure of x: for the line that can be moved. */
  place(px) { const t = this.axes.now; return clamp(this.axes.backX(px), t[0], t[1]) }
}
const GRIP = [-2, 2]
const clip = (y, n) => (y.length === n ? y : Float64Array.from({ length: n }, (_, i) => (i < y.length ? y[i] : NaN)))
/** Does a line lie on the x of the picture? One of its own may hold the same numbers. Points that do not (`loose`) have no value between them. */
function same(own, x) { if (!own || own === x) return true; if (own.length !== x.length) return false; for (let i = 0; i < x.length; i++) if (own[i] !== x[i]) return false; return true }
function valueAt(p, x) { // between two neighbours; x goes up or down
  for (let i = 0; i + 1 < p.n; i++) { const a = p.tx[i], b = p.tx[i + 1]; if ((a <= x && x <= b) || (b <= x && x <= a)) { const q = b === a ? 0 : (x - a) / (b - a); if (q < 1e-9) return p.ty[i]; if (q > 1 - 1e-9) return p.ty[i + 1]; return p.ty[i] + (p.ty[i + 1] - p.ty[i]) * q } }
  return p.n === 1 && p.tx[0] === x ? p.ty[0] : NaN
}

export default {
  name: 'Over time',
  make: (box, env) => new Series(box, env),
  high: (w, room) => clamp(w * 0.52, 200, Math.min(room, 420)),
  legend(view) { const q = (view?.lines ?? NONE).map((l, i) => ({ l, tone: toneAt(l, i), dash: l.dash ?? i >= 8 })).filter((o) => !o.l.mute); return q.length > 1 ? q.slice(0, 16).map(({ l, tone, dash }) => ({ tone, line: !l.dots, dash: !!dash, text: l.label ?? '' })) : [] },
  words(view) {
    const q = (view?.lines ?? NONE).filter((l) => !l.mute), n = view?.x?.length ?? 0
    if (!q.length || !n) return 'No lines yet.'
    return `${view.axes?.y ? `${view.axes.y} over ${view.axes.x ?? 'x'}. ` : ''}${q.slice(0, 8).map((l) => { const [lo, hi] = rangeOf(l.y), last = Array.from(l.y ?? NONE).filter(ok).at(-1); return hi >= lo ? `${l.label}: from ${num(lo)} to ${num(hi)}, at the end ${num(last)}` : `${l.label}: no values yet` }).join('. ')}.`
  },
  // A row stands for one x. What lies on other places is read off there, as in the picture; points at other places have no value there and stay out.
  table(view) {
    const all = (view?.lines ?? NONE).filter((l) => !l.mute), shared = view?.x ?? NONE, x = all[0]?.x ?? shared, band = view?.band
    const q = all.filter((l) => !l.dots || same(l.x ?? shared, x)).slice(0, 12)
    const read = (y = NONE, own = shared) => { if (same(own, x)) return (i) => num(y[i]); const p = { n: Math.min(own.length, y.length), tx: own, ty: y }; return (i) => num(valueAt(p, x[i])) }
    const cells = [...q.map((l) => read(l.y, l.x)), ...(band ? [read(band.low), read(band.high)] : [])]
    return { head: [view?.axes?.x ?? 'x', ...q.map((l) => l.label), ...(band ? ['Low', 'High'] : [])], count: x.length, row: (i) => [num(x[i], 4), ...cells.map((c) => c(i))] }
  },
}
