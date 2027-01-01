// surface: the loss over two parameters as a map with lines of equal height, and the way the training took on it.
// The same as a relief (Relief.js) on request: the map then rises, and a sideways pull turns it.
import { num } from '../fmt.js'
import { Axes, clamp, contour, ok, Pane, Poly, rangeOf, tag, TAU } from '../paint.js'
import { Track } from '../ticker.js'

const NONE = [], DASH = [6, 5], LEVELS = 13, NAME = { align: 'center', raw: true }

/** Heights from 0 (the lowest place) to 1. What is high is pressed together, or one steep wall would hide every valley. */
export function pressed(z) {
  const [lo, hi] = rangeOf(z), out = new Float32Array(z.length)
  if (!(hi > lo)) return { lo, hi, h: out, back: () => lo }
  const some = Float64Array.from({ length: Math.min(900, z.length) }, (_, i) => z[Math.floor((i * z.length) / Math.min(900, z.length))]).filter(ok).sort()
  const unit = Math.max((some[some.length >> 1] - lo) * 0.35, (hi - lo) * 1e-4), top = Math.log1p((hi - lo) / unit)
  for (let i = 0; i < z.length; i++) out[i] = ok(z[i]) ? Math.log1p((z[i] - lo) / unit) / top : 1
  return { lo, hi, h: out, of: (v) => Math.log1p(Math.max(0, v - lo) / unit) / top, back: (q) => lo + unit * Math.expm1(q * top) }
}
/** The strength of the tone at a height: the valley glows. */
export const glow = (q, dark) => (dark ? 0.06 + 0.56 * (1 - q) ** 1.5 : 0.04 + 0.5 * (1 - q) ** 1.5)

class Surface extends Pane {
  constructor(box, env) {
    super(box, env)
    this.axes = new Axes(); this.map = document.createElement('canvas'); this.old = document.createElement('canvas'); this.small = document.createElement('canvas')
    this.path = new Poly(); this.others = []; this.rise = 0
  }
  to(view, k) {
    const v = this.view = view ?? {}
    if (v.z && v.z !== this.z) {
      const first = !this.z
      this.z = v.z; this.press = pressed(v.z)
      if (this.w && v.x && v.y && this.axes.aim(v.x[0], v.x[1], v.y[0], v.y[1])) this.#place()
      else if (v.x && v.y) this.axes.aim(v.x[0], v.x[1], v.y[0], v.y[1])
      if (!first) { [this.old, this.map] = [this.map, this.old]; this.fade = true }
      this.#paint(); this.relief?.set(v, this.press)
    } else this.fade = false
    if (this.w && this.axes.renamed(v.axes)) this.#place()
    this.path.to(v.path ?? NONE, k)
    const was = this.others
    this.others = (v.others ?? NONE).map((o, i) => ({ poly: (was[i]?.label === o.label ? was[i].poly : new Poly()).to(o.path ?? NONE, k), tone: o.tone ?? 'bdcgahfe'[i % 8], label: o.label ?? '' }))
    const at = v.at ?? v.path?.at(-1)
    this.a = this.b && at ? [this.a[0] + (this.b[0] - this.a[0]) * k, this.a[1] + (this.b[1] - this.a[1]) * k] : at; this.b = at
  }
  #place() { this.axes.place(this, { bare: this.env.small, names: this.view?.axes ?? {} }) }
  fit() { if (this.w && this.view) { this.#place(); this.fade = false; this.#paint(); this.relief?.size(this.w, this.h, this.dpr) } }
  // The map is drawn once and then only laid down.
  #paint() {
    const { view: v, press, theme, dpr } = this, { w, h } = v ?? {}, a = this.axes
    if (!this.w || !press || !(w > 1 && h > 1)) return
    this.small.width = w; this.small.height = h
    const s = this.small.getContext('2d'), img = s.createImageData(w, h), c = theme.cool
    for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) { const o = ((h - 1 - r) * w + q) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255 * glow(press.h[i], theme.dark) }
    s.putImageData(img, 0, 0)
    this.map.width = Math.max(1, Math.round(a.pw * dpr)); this.map.height = Math.max(1, Math.round(a.ph * dpr))
    const g = this.map.getContext('2d'), dx = a.pw / (w - 1), dy = a.ph / (h - 1)
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high'
    g.drawImage(this.small, -dx / 2, -dy / 2, dx * w, dy * h)
    g.lineWidth = 1
    for (let l = 1; l < LEVELS; l++) { g.strokeStyle = theme.css('ink1', 0.34 - 0.2 * (l / LEVELS)); g.beginPath(); contour(g, press.h, press.h, 1, w, h, l / LEVELS, 0, a.ph, dx, -dy); g.stroke() }
  }
  // ── the relief ──
  look() { super.look(); this.#turnTo(this.env.opts?.mode === 'relief' && !this.env.small); this.relief?.look(this.theme) }
  async #turnTo(on) {
    if (on === !!this.wants) return
    this.wants = on
    if (on && !this.relief) { const { Relief } = await import('./Relief.js').catch(() => ({})); if (!this.wants || !Relief || this.gone) return; this.relief = Relief.make(this.box, this.canvas); if (!this.relief) { this.wants = false; return } this.relief.look(this.theme); this.relief.size(this.w, this.h, this.dpr); if (this.z) this.relief.set(this.view, this.press); this.#pull() }
    const from = this.rise, to = on ? 1 : 0
    this.up?.end()
    this.up = new Track((k) => { this.rise = from + (to - from) * k; this.draw(this.k); if (k >= 1 && !on) { this.relief?.end(); this.relief = null; this.hands?.abort(); this.hands = null; this.draw(1) } })
    this.up.seen = true; this.up.run(this.env.still?.() ? 0 : 900)
  }
  #pull() {
    const { signal } = (this.hands = new AbortController()), b = this.box
    let at = null
    b.style.cursor = 'grab'; signal.addEventListener('abort', () => { b.style.cursor = '' })
    b.addEventListener('pointerdown', (e) => { at = [e.clientX, e.clientY]; b.setPointerCapture?.(e.pointerId); b.style.cursor = 'grabbing' }, { signal })
    b.addEventListener('pointermove', (e) => { if (!at || !this.relief) return; this.relief.yaw += (e.clientX - at[0]) * 0.008; if (e.pointerType === 'mouse') this.relief.pitch = clamp(this.relief.pitch + (e.clientY - at[1]) * 0.006, 0.2, 1.45); at = [e.clientX, e.clientY]; if (!this.up?.seen || this.rise === 1) this.draw(this.k) }, { signal })
    for (const end of ['pointerup', 'pointercancel']) b.addEventListener(end, () => { at = null; b.style.cursor = 'grab' }, { signal })
  }

  draw(k) {
    this.k = k
    const g = this.clear(), a = this.axes, { theme, view } = this
    if (!this.w || !view?.z || !this.press) return
    a.go(k)
    if (this.relief) {
      this.relief.draw(this.rise)
      this.#way(g, k, (x, y) => this.relief.spot(this.#part(x, 0), this.#part(y, 1), this.#height(x, y)))
      if (this.rise === 1) this.#edges()
      return
    }
    a.draw(this, { lines: false }); a.clip(g)
    if (this.fade && k < 1) { g.globalAlpha = 1 - k; g.drawImage(this.old, a.left, a.top, a.pw, a.ph); g.globalAlpha = k }
    g.drawImage(this.map, a.left, a.top, a.pw, a.ph); g.globalAlpha = 1
    this.#way(g, k, (x, y) => { this.spot ??= [0, 0]; this.spot[0] = a.X(x); this.spot[1] = a.Y(y); return this.spot })
    g.restore()
  }
  // The names of the two directions at the edges that are nearer to us.
  #edges() {
    const n = this.view.axes ?? {}, { w, h } = this.view, z = this.press.h, mid = (h >> 1) * w, front = (a, b) => (a[1] >= b[1] ? a : b), at = (x, y, i) => [...this.relief.spot(x, y, z[i])]
    if (n.x) { const s = front(at(0.5, 0, w >> 1), at(0.5, 1, (h - 1) * w + (w >> 1))); tag(this, n.x, s[0], s[1] + 20, NAME) }
    if (n.y) { const s = front(at(0, 0.5, mid), at(1, 0.5, mid + w - 1)); tag(this, n.y, s[0], s[1] + 20, NAME) }
  }
  #part(v, i) { const r = i ? this.view.y : this.view.x; return (v - r[0]) / (r[1] - r[0]) }
  #z(x, y, of = this.z) { const { w, h } = this.view, u = clamp(this.#part(x, 0), 0, 1) * (w - 1), v = clamp(this.#part(y, 1), 0, 1) * (h - 1), c = Math.min(w - 2, Math.floor(u)), r = Math.min(h - 2, Math.floor(v)), i = r * w + c, p = u - c, q = v - r; return (of[i] * (1 - p) + of[i + 1] * p) * (1 - q) + (of[i + w] * (1 - p) + of[i + w + 1] * p) * q }
  #height(x, y) { return this.#z(x, y, this.press.h) }
  // The ways over the map, or over the relief: `place` says where a pair of numbers stands.
  #way(g, k, place) {
    const { theme } = this, lines = this.others.length
    g.lineJoin = g.lineCap = 'round'
    for (let i = 0; i <= lines; i++) {
      const o = this.others[i], p = o ? o.poly : this.path
      if (!p.n) continue
      this.#trace(g, p, k, place); g.setLineDash(NONE)
      g.strokeStyle = theme.css('ground', 0.7); g.lineWidth = o ? 4 : 5; g.stroke()
      if (o) g.setLineDash(DASH)
      g.strokeStyle = theme.css(o ? o.tone : 'main'); g.lineWidth = o ? 1.75 : 2.5; g.stroke(); g.setLineDash(NONE)
      const end = p.upTo(k)
      if (!o && p.n > 1 && p.n < 70 && !this.env.small) { g.fillStyle = theme.css('main'); g.beginPath(); for (let j = 0; j < end; j++) { const s = place(p.nowX(j, k), p.nowY(j, k)); g.moveTo(s[0] + 2.6, s[1]); g.arc(s[0], s[1], 2.6, 0, TAU) } g.fill() }
      if (o) { const s = place(p.headX(k), p.headY(k)); this.#dot(g, s[0], s[1], 4, o.tone) }
    }
    if (this.b) { const s = place(this.a[0] + (this.b[0] - this.a[0]) * k, this.a[1] + (this.b[1] - this.a[1]) * k); this.#dot(g, s[0], s[1], this.env.small ? 4.5 : 6.5, 'main') }
    if (this.hover && !this.relief) { const s = place(this.hover.x, this.hover.y); g.strokeStyle = theme.css('ink1', 0.9); g.lineWidth = 1.5; g.beginPath(); g.arc(s[0], s[1], 5, 0, TAU); g.stroke() }
  }
  #trace(g, p, k, place) {
    const end = p.upTo(k), whole = Math.floor(end)
    let pen = false
    g.beginPath()
    for (let i = 0; i <= whole; i++) { const s = place(p.nowX(i, k), p.nowY(i, k)); if (!ok(s[0] + s[1])) { pen = false; continue } const x = clamp(s[0], -1e4, 1e4), y = clamp(s[1], -1e4, 1e4); if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true } }
    if (pen && end > whole) { const s = place(p.headX(k), p.headY(k)); if (ok(s[0] + s[1])) g.lineTo(s[0], s[1]) }
  }
  #dot(g, x, y, r, tone) { if (!ok(x + y)) return; g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = this.theme.css('ground'); g.lineWidth = 4; g.stroke(); g.fillStyle = this.theme.css(tone); g.fill() }

  at(px, py) {
    const a = this.axes, v = this.view
    if (this.relief || !this.press || !v?.z || !ok(a.sx) || !a.holds(px, py)) return null
    const names = v.axes ?? {}, p = this.path
    let best = 144, hit = -1
    for (let i = 0; i < p.n; i++) { const d = (a.X(p.tx[i]) - px) ** 2 + (a.Y(p.ty[i]) - py) ** 2; if (d < best) { best = d; hit = i } }
    const x = hit < 0 ? a.backX(px) : p.tx[hit], y = hit < 0 ? a.backY(py) : p.ty[hit]
    return { key: { x, y }, x: a.X(x), y: a.Y(y), title: hit < 0 ? '' : `Step ${hit}`, rows: [[names.x ?? 'x', num(x)], [names.y ?? 'y', num(y)], [names.z ?? 'Loss', num(this.#z(x, y))]] }
  }
  end() { this.gone = true; this.up?.end(); this.hands?.abort(); this.relief?.end(); super.end() }
}

export default {
  name: 'Loss surface',
  make: (box, env) => new Surface(box, env),
  high: (w, room) => clamp(w * (w < 480 ? 0.86 : 0.66), 220, room),
  modes: (view) => (view?.z ? [{ id: 'relief', label: '3D', say: 'The same map as a relief. Pull it sideways to turn it.' }] : []),
  legend: (view) => (view?.others?.length ? [{ tone: 'main', line: true, text: view.label ?? 'This run' }, ...view.others.map((o, i) => ({ tone: o.tone ?? 'bdcgahfe'[i % 8], line: true, dash: true, text: o.label ?? '' }))] : []),
  words(view) {
    if (!view?.z) return 'No surface yet.'
    const { lo, hi } = pressed(view.z), i = view.z.indexOf(Math.min(...view.z)), { w, h, x, y } = view, n = view.axes ?? {}, at = view.at ?? view.path?.at(-1)
    return `A map of the ${n.z ?? 'loss'} over ${n.x ?? 'x'} and ${n.y ?? 'y'}, from ${num(lo)} to ${num(hi)}. The lowest place is near ${num(x[0] + ((i % w) / (w - 1)) * (x[1] - x[0]))}, ${num(y[0] + (Math.floor(i / w) / (h - 1)) * (y[1] - y[0]))}.${at ? ` The training stands at ${num(at[0])}, ${num(at[1])}${view.path ? ` after ${view.path.length - 1} steps` : ''}.` : ''}`
  },
  table(view) { const p = view?.path ?? NONE, n = view?.axes ?? {}; return { head: ['Step', n.x ?? 'x', n.y ?? 'y'], count: p.length, row: (i) => [String(i), num(p[i][0], 4), num(p[i][1], 4)] } },
}
