// flow: a differential equation as a field of arrows, and the ways that solve it or that follow it in steps.
import { num } from '../fmt.js'
import { Axes, clamp, head, ok, Pane, Poly, TAU } from '../paint.js'

const NONE = [], DASH = [6, 5], BINS = 5

class Flow extends Pane {
  constructor(box, env) { super(box, env); this.axes = new Axes(); this.layer = document.createElement('canvas'); this.lines = [] }
  to(view, k) {
    const v = this.view = view ?? {}, was = this.lines
    if (v.x && v.y && this.axes.aim(v.x[0], v.x[1], v.y[0], v.y[1]) && this.w) this.#place()
    if (this.w && this.axes.renamed(v.axes)) this.#place()
    if (v.arrows !== this.arrows) { this.arrows = v.arrows; this.#paint() }
    this.lines = (v.paths ?? NONE).map((l, i) => ({ poly: (was[i]?.label === (l.label ?? '') ? was[i].poly : new Poly()).to(l.points ?? NONE, k), tone: l.tone ?? 'main', dash: l.dash, label: l.label ?? '' }))
    this.a = this.b && v.at ? [this.a[0] + (this.b[0] - this.a[0]) * k, this.a[1] + (this.b[1] - this.a[1]) * k] : v.at; this.b = v.at
  }
  #place() { this.axes.place(this, { bare: this.env.small, names: this.view?.axes ?? {} }); this.axes.go(1) }
  fit() { if (this.w && this.view) { this.#place(); this.#paint() } }
  // The arrows stand still for most runs: they are drawn once.
  #paint() {
    const A = this.arrows, a = this.axes, { dpr, theme } = this
    if (!this.w || !(A?.w > 0 && A.h > 0)) return
    this.layer.width = Math.max(1, Math.round(a.pw * dpr)); this.layer.height = Math.max(1, Math.round(a.ph * dpr))
    const g = this.layer.getContext('2d'), cw = a.pw / A.w, ch = a.ph / A.h, sx = a.pw / (a.to[1] - a.to[0]), sy = a.ph / (a.to[3] - a.to[2])
    // On a narrow screen every second arrow, or they stand on each other.
    const jump = Math.max(1, Math.ceil(24 / Math.min(cw, ch))), room = Math.min(cw, ch) * jump * 0.82
    let most = 0
    for (let i = 0; i < A.w * A.h; i++) { const m = Math.hypot(A.dx[i], A.dy[i]); if (ok(m) && m > most) most = m }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round'
    if (!(most > 0)) return
    for (let b = 0; b < BINS; b++) {
      g.beginPath()
      const tip = []
      for (let r = jump >> 1; r < A.h; r += jump) for (let q = jump >> 1; q < A.w; q += jump) {
        const i = r * A.w + q, m = Math.hypot(A.dx[i], A.dy[i]) / most
        if (!ok(m) || m < 1e-9 || Math.min(BINS - 1, Math.floor(Math.sqrt(m) * BINS)) !== b) continue
        const ux = A.dx[i] * sx, uy = -A.dy[i] * sy, n = Math.hypot(ux, uy), l = room * (0.34 + 0.66 * Math.sqrt(m)), x = (q + 0.5) * cw, y = a.ph - (r + 0.5) * ch, ex = x + (ux / n) * l * 0.5, ey = y + (uy / n) * l * 0.5
        g.moveTo(x - (ux / n) * l * 0.5, y - (uy / n) * l * 0.5); g.lineTo(ex - (ux / n) * 3, ey - (uy / n) * 3); tip.push([ex, ey, Math.atan2(uy, ux)])
      }
      g.strokeStyle = g.fillStyle = theme.css('cool', 0.26 + 0.16 * b); g.lineWidth = 1.35; g.stroke()
      g.beginPath(); for (const [x, y, t] of tip) head(g, x, y, t, 5.5); g.fill()
    }
  }
  draw(k) {
    this.k = k
    const g = this.clear(), a = this.axes, { theme } = this
    if (!this.w || !this.view) return
    a.go(k); a.draw(this, { lines: false }); a.clip(g)
    if (this.arrows && this.layer.width > 1) g.drawImage(this.layer, a.left, a.top, a.pw, a.ph)
    g.lineJoin = 'round'
    for (const l of this.lines) {
      if (!l.poly.n) continue
      g.lineCap = 'round'; g.beginPath(); l.poly.trace(g, a, k); g.strokeStyle = theme.css('ground', 0.75); g.lineWidth = 5.5; g.stroke()
      g.setLineDash(l.dash ? DASH : NONE); g.lineCap = l.dash ? 'butt' : 'round'; g.strokeStyle = theme.css(l.tone); g.lineWidth = 2.5; g.stroke(); g.setLineDash(NONE)
      if (!l.dash && l.poly.n > 1 && l.poly.n < 60 && !this.env.small) { g.fillStyle = theme.css(l.tone); g.beginPath(); for (let i = 0; i < l.poly.upTo(k); i++) { const x = a.X(l.poly.nowX(i, k)), y = a.Y(l.poly.nowY(i, k)); g.moveTo(x + 2.8, y); g.arc(x, y, 2.8, 0, TAU) } g.fill() }
      const x = a.X(l.poly.headX(k)), y = a.Y(l.poly.headY(k))
      if (ok(x + y)) { g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.strokeStyle = theme.css('ground'); g.lineWidth = 3.5; g.stroke(); g.fillStyle = theme.css(l.tone); g.fill() }
    }
    if (this.b) { const x = a.X(this.a[0] + (this.b[0] - this.a[0]) * k), y = a.Y(this.a[1] + (this.b[1] - this.a[1]) * k); g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.strokeStyle = theme.css('ground'); g.lineWidth = 4; g.stroke(); g.fillStyle = theme.css('main'); g.fill() }
    if (this.hover && !this.env.small) { const x = a.X(this.hover.x), y = a.Y(this.hover.y); g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.strokeStyle = theme.css('ink1', 0.9); g.lineWidth = 1.5; g.stroke() }
    g.restore()
  }
  at(px, py, reach) {
    const a = this.axes, A = this.arrows, n = this.view?.axes ?? {}
    if (!this.view || !ok(a.sx) || !a.holds(px, py)) return null
    let best = reach * reach * 0.5, hit = null
    for (const l of this.lines) for (let i = 0; i < l.poly.n; i++) { const d = (a.X(l.poly.tx[i]) - px) ** 2 + (a.Y(l.poly.ty[i]) - py) ** 2; if (d < best) { best = d; hit = [l, i] } }
    if (hit) { const [l, i] = hit, x = l.poly.tx[i], y = l.poly.ty[i]; return { key: { x, y }, x: a.X(x), y: a.Y(y), title: l.label || 'Way', tone: l.tone, rows: [['Point', String(i)], [n.x ?? 'x', num(x)], [n.y ?? 'y', num(y)]] } }
    if (!(A?.w > 0)) return null
    const q = clamp(Math.floor(((px - a.left) / a.pw) * A.w), 0, A.w - 1), r = clamp(Math.floor(((a.bottom - py) / a.ph) * A.h), 0, A.h - 1), i = r * A.w + q, x = a.now[0] + ((q + 0.5) / A.w) * (a.now[1] - a.now[0]), y = a.now[2] + ((r + 0.5) / A.h) * (a.now[3] - a.now[2])
    return { key: { x, y }, x: a.X(x), y: a.Y(y), title: '', rows: [[n.x ?? 'x', num(x)], [n.y ?? 'y', num(y)], ['Goes across by', num(A.dx[i])], ['Goes up by', num(A.dy[i])]] }
  }
}

export default {
  name: 'Flow',
  make: (box, env) => new Flow(box, env),
  high: (w, room) => clamp(w * (w < 480 ? 0.86 : 0.66), 220, room),
  legend: (view) => (view?.paths ?? NONE).filter((l) => l.label).map((l) => ({ tone: l.tone ?? 'main', line: true, dash: !!l.dash, text: l.label })),
  words(view) {
    const n = view?.axes ?? {}, p = view?.paths ?? NONE
    return `A field of arrows over ${n.x ?? 'x'} and ${n.y ?? 'y'}: each shows which way things go from there.${p.length ? ` ${p.map((l, i) => { const e = l.points?.at?.(-1); return `${l.label || `Way ${i + 1}`}: ${l.points?.length ?? 0} points${e ? `, now at ${num(e[0])}, ${num(e[1])}` : ''}` }).join('. ')}.` : ''}`
  },
  table(view) { const p = (view?.paths ?? NONE).flatMap((l, i) => Array.from(l.points ?? NONE, (q, j) => [l.label || `Way ${i + 1}`, String(j), num(q[0], 4), num(q[1], 4)])), n = view?.axes ?? {}; return { head: ['Way', 'Point', n.x ?? 'x', n.y ?? 'y'], count: p.length, row: (i) => p[i] } },
}
