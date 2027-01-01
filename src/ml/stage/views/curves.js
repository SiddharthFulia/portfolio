// values: the numbers of every frame as curves over the steps. The loss of training and of the rows held back share one plot;
// every other number has a small one of its own, because its scale is another one.
import { num, ticksOf, words } from '../fmt.js'
import { clamp, ok, Pane, roomy, short, TAU } from '../paint.js'

const HELD = /^(held|heldout|held_out|test|val|valid|validation)$/i
const SIDE = /^(?:(held|test|val)_?([A-Z]\w*|\w+loss)|(\w+?)_?(Held|HeldOut|Test|Val|_held|_test|_val))$/
/** Which curve a number belongs to: { of: 'loss', held: true } for held, heldLoss, lossHeld, test … */
export function kinOf(key, keys) {
  if (HELD.test(key)) return { of: keys.includes('loss') ? 'loss' : key, held: true }
  const m = key.match(SIDE), base = m && (m[2] ? m[2].charAt(0).toLowerCase() + m[2].slice(1) : m[3])
  return base && keys.includes(base) ? { of: base, held: true } : { of: key, held: false }
}
const nameOf = (key, names) => names?.values?.[key] ?? (key === 'loss' ? 'Loss' : HELD.test(key) ? 'Held-out loss' : words(key))

class Curves extends Pane {
  constructor(box, env) { super(box, env); this.keys = []; this.data = new Map(); this.n = 0; this.head0 = this.head1 = 0; this.groups = []; this.log = false; this.from = null; this.fonts = {} }

  to(view, k) {
    const { frames = [], count = frames.length, at = 0 } = view ?? {}
    if (frames !== this.from && !(this.n && frames[0] === this.first && count >= this.n) || count < this.n) { this.from = frames; this.keys = []; this.data = new Map(); this.n = 0; this.groups = []; this.head0 = this.head1 = at; k = 1 }
    this.from = frames; this.first = frames[0]
    this.head0 += (this.head1 - this.head0) * k
    this.head1 = at
    const grown = count > this.n
    if (grown) {
      const now = this.keys.length
      for (let i = this.n; i < count; i++) {
        const v = frames[i]?.values
        if (v) for (const key in v) {
          let d = this.data.get(key)
          if (!d) { this.data.set(key, d = { y: new Float64Array(Math.max(64, count)).fill(NaN), lo: Infinity, hi: -Infinity, low: Infinity }); this.keys.push(key) }
          if (d.y.length < count) { const y = new Float64Array(count * 2).fill(NaN); y.set(d.y); d.y = y }
          const q = v[key]
          if (ok(q)) { d.y[i] = q; if (q < d.lo) d.lo = q; if (q > d.hi) d.hi = q; if (q > 0 && q < d.low) d.low = q }
        }
      }
      this.n = count
      if (now !== this.keys.length) this.#group()
    }
    if (grown || !this.ready) this.#aim(k)
    else for (const g of this.groups) { g.a0 = g.b0; g.a1 = g.b1; g.aw = g.bw }
    this.w0 = this.w1 ?? count; this.w1 = count
  }
  /** Is there anything that a logarithmic scale can show? */
  get canLog() { const g = this.groups[0]; return !!g && g.keys.every((key) => this.data.get(key).lo > 0) }

  #group() {
    const main = this.keys.includes('loss') ? 'loss' : this.keys[0], by = new Map()
    for (const key of [main, ...this.keys.filter((q) => q !== main)]) {
      const { of, held } = kinOf(key, this.keys)
      if (!by.has(of)) by.set(of, { keys: [], held: [] })
      const g = by.get(of)
      if (held) { g.keys.push(key); g.held.push(key) } else g.keys.unshift(key)
    }
    const old = new Map(this.groups.map((g) => [g.id, g]))
    this.groups = [...by].slice(0, 9).map(([id, g]) => ({ id, a0: 0, a1: 1, b0: 0, b1: 1, ...old.get(id), ...g }))
    this.ready = false
  }
  #aim(k) {
    this.groups.forEach((g, i) => {
      let lo = Infinity, hi = -Infinity
      const log = this.log && i === 0 && this.canLog
      for (const key of g.keys) { const d = this.data.get(key); lo = Math.min(lo, d.lo); hi = Math.max(hi, d.hi) }
      const from0 = g.a0 + (g.b0 - g.a0) * k, from1 = g.a1 + (g.b1 - g.a1) * k
      if (log) { lo = Math.log10(lo); hi = Math.log10(hi) }
      if (!log && lo >= 0 && hi > 0 && lo < hi * 0.4) lo = 0                      // a loss that falls far is shown over its zero
      let [b0, b1] = roomy([lo, hi], 0.07)
      if (!log && lo === 0 && hi > 0) b0 = 0
      g.b0 = b0; g.b1 = b1; g.log = log
      g.a0 = g.seen ? from0 : b0; g.a1 = g.seen ? from1 : b1; g.seen = true
    })
    this.ready = true
    if (this.w) this.fit()
  }

  fit() {
    const { w, h, env } = this, gs = this.groups
    this.wash = null
    if (!w || !gs.length) return
    if (env.small) { Object.assign(gs[0], { x: 2, y: 4, w: w - 4, h: h - 8 }); gs.length && gs.slice(1).forEach((g) => { g.w = 0 }); return }
    const g = this.g, font = this.foot0 = this.fontOf(12), minis = gs.length - 1
    const cols = minis < 2 ? 1 : w >= 560 ? Math.min(4, minis) : w >= 250 ? 2 : 1, rows = Math.ceil(minis / cols), one = 62, foot = minis ? rows * one + 10 : 0
    const high = Math.max(70, h - foot - 22 - 24), m = gs[0]
    m.ticks = m.log ? logTicks(m.b0, m.b1, high) : ticksOf(m.b0, m.b1, clamp(Math.round(high / 40), 2, 6))
    let wide = 0
    for (const t of m.ticks.text) wide = Math.max(wide, this.wide(t, font))
    Object.assign(m, { x: Math.ceil(wide) + 12, y: 26, h: high }); m.w = Math.max(20, w - m.x - 10)
    const gap = 20, each = (w - gap * (cols - 1)) / cols
    gs.slice(1).forEach((s, i) => { Object.assign(s, { x: (i % cols) * (each + gap), top: m.y + high + 34 + Math.floor(i / cols) * one, w: each }); s.y = s.top + 22; s.h = one - 36; g.font = this.fontOf(12.5, 500); s.title = short(g, nameOf(s.id, env.names), each * 0.6) })
    this.#steps()
  }
  // The same few fonts again and again: their words are made once.
  fontOf(px, weight = 400) { const key = px * 1000 + weight; return (this.fonts[key] ??= this.font(px, weight)) }
  look() { this.fonts = {}; if (this.groups.length) this.#aimLog(); super.look() }
  #aimLog() { const on = !!this.env.opts?.log; if (on === this.log) return; this.log = on; this.#aim(1); for (const g of this.groups) { g.a0 = g.b0; g.a1 = g.b1 } }

  // The numbers under the plot are the steps of the frames that stand there.
  #steps() {
    const m = this.groups[0], f = this.from, n = this.n
    this.foot = { at: [], text: [] }
    if (!m || n < 2) return
    const most = clamp(Math.floor(m.w / 70), 2, 8), a = f[0]?.step ?? 0, b = f[n - 1]?.step ?? n - 1
    if (!(b > a)) return
    const t = ticksOf(a, b, most, true)
    let i = 0
    t.at.forEach((v, j) => { if (!Number.isInteger(v)) return; while (i < n - 1 && (f[i]?.step ?? i) < v) i++; this.foot.at.push(i); this.foot.text.push(t.text[j]) })
  }

  X(g, i) { return g.x + (this.span > 1 ? (i / (this.span - 1)) * g.w : 0) }
  Y(g, v, k) { const lo = g.a0 + (g.b0 - g.a0) * k, hi = g.a1 + (g.b1 - g.a1) * k, q = g.log ? Math.log10(v) : v; return g.y + g.h - ((q - lo) / (hi - lo)) * g.h }
  #line(g, y, from, to, k) {
    const c = this.g, whole = Math.floor(to)
    let pen = false, x = 0, v = 0
    const jump = Math.max(1, Math.floor((to - from) / (g.w * 1.5)))                   // more frames than pixels: not every one
    for (let i = from; i <= whole; i += jump) {
      if (!ok(y[i])) continue
      x = this.X(g, i); v = this.Y(g, y[i], k)
      if (pen) c.lineTo(x, v); else { c.moveTo(x, v); pen = true }
    }
    if (to > whole && pen && ok(y[whole]) && ok(y[whole + 1])) c.lineTo(this.X(g, to), this.Y(g, y[whole] + (y[whole + 1] - y[whole]) * (to - whole), k))
    return pen
  }
  value(key, at) { const y = this.data.get(key).y; let i = Math.min(this.n - 1, Math.round(at)); while (i > 0 && !ok(y[i])) i--; return { v: y[i], i } }

  draw(k) {
    this.k = k
    const c = this.clear(), { theme, env } = this, gs = this.groups
    if (!gs.length || !this.w || !gs[0].h) return
    this.span = this.w0 + (this.w1 - this.w0) * k
    const head = Math.min(this.head0 + (this.head1 - this.head0) * k, this.n - 1)
    for (let q = 0; q < gs.length; q++) {
      const g = gs[q], main = q === 0
      if (!(g.w > 0)) continue
      if (main && !env.small) {
        c.strokeStyle = theme.css('ink1', 0.08); c.lineWidth = 1; c.beginPath()
        for (const t of g.ticks.at) { const y = Math.round(this.Y(g, g.log ? 10 ** t : t, k)) + 0.5; if (y >= g.y - 1 && y <= g.y + g.h + 1) { c.moveTo(g.x, y); c.lineTo(g.x + g.w, y) } }
        c.stroke()
        c.font = this.foot0; c.fillStyle = theme.css('ink2', 0.92); c.textAlign = 'right'; c.textBaseline = 'middle'
        g.ticks.at.forEach((t, i) => { const y = this.Y(g, g.log ? 10 ** t : t, k); if (y >= g.y - 2 && y <= g.y + g.h + 2) c.fillText(g.ticks.text[i], g.x - 8, y) })
        c.textBaseline = 'alphabetic'; c.textAlign = 'center'
        let free = -1e9 // the frames of a long run lie closer together at its end: a number without room is left out
        this.foot.at.forEach((i, j) => {
          const text = this.foot.text[j], half = this.wide(text, this.foot0) / 2, x = clamp(this.X(g, i), g.x + 2, g.x + g.w - 6)
          if (this.X(g, i) > g.x + g.w + 1 || x - half < free + 10) return
          c.fillText(text, x, g.y + g.h + 17); free = x + half
        })
      }
      c.save(); c.beginPath(); c.rect(g.x - 5, g.y - 6, g.w + 10, g.h + 12); c.clip()
      c.lineJoin = 'round'; c.lineCap = 'round'
      const first = this.data.get(g.keys[0]).y
      if (main && !g.held.includes(g.keys[0])) { // a wash of light under the main curve
        c.beginPath()
        let start = 0
        while (start < head && !ok(first[start])) start++
        if (this.#line(g, first, start, head, k)) {
          if (!this.wash) { this.wash = c.createLinearGradient(0, g.y, 0, g.y + g.h); this.wash.addColorStop(0, theme.css('main', 0.22)); this.wash.addColorStop(1, theme.css('main', 0)) }
          c.lineTo(this.X(g, head), g.y + g.h); c.lineTo(this.X(g, start), g.y + g.h); c.closePath(); c.fillStyle = this.wash; c.fill()
        }
      }
      for (let pass = 0; pass < 2; pass++) for (let i = g.keys.length - 1; i >= 0; i--) { // what is still to come is faint
        const key = g.keys[i], y = this.data.get(key).y, held = g.held.includes(key)
        if (!pass && head >= this.n - 1.01) continue
        c.setLineDash(held ? DASH : NONE); c.beginPath()
        if (pass) this.#line(g, y, 0, head, k); else this.#line(g, y, Math.floor(head), this.n - 1, k)
        c.strokeStyle = theme.css(held ? 'cool' : main ? 'main' : 'ink2', pass ? 1 : 0.28); c.lineWidth = main ? 2.25 : 1.75; c.stroke()
      }
      c.setLineDash(NONE)
      c.restore()
      const spot = main && this.hover ? this.hover.i : head, x = this.X(g, spot)
      if (main && !env.small) { c.strokeStyle = theme.css('ink1', this.hover ? 0.5 : 0.18); c.lineWidth = 1; c.beginPath(); c.moveTo(Math.round(x) + 0.5, g.y); c.lineTo(Math.round(x) + 0.5, g.y + g.h); c.stroke() }
      for (const key of g.keys) {
        const y = this.data.get(key).y, a = Math.floor(spot), b = Math.min(this.n - 1, a + 1), v = ok(y[a]) && ok(y[b]) ? y[a] + (y[b] - y[a]) * (spot - a) : this.value(key, spot).v
        if (!ok(v)) continue
        c.beginPath(); c.arc(x, clamp(this.Y(g, v, k), g.y, g.y + g.h), main ? 4.5 : 3.25, 0, TAU)
        c.fillStyle = theme.css(g.held.includes(key) ? 'cool' : main ? 'main' : 'ink2'); c.strokeStyle = theme.css('ground'); c.lineWidth = 2.5; c.stroke(); c.fill()
      }
      if (!env.small) this.#words(g, main, this.hover ? this.hover.i : head)
    }
  }
  #words(g, main, at) {
    const { g: c, theme, env } = this
    c.textBaseline = 'alphabetic'
    if (main) {
      let x = 2
      for (const key of g.keys) {
        const held = g.held.includes(key), name = nameOf(key, env.names), v = this.#text(key, at), strong = this.fontOf(13, 600), plain = this.fontOf(12.5), wide = this.wide(name, plain)
        if (x + 26 + wide + 52 > this.w && x > 2) break
        c.setLineDash(held ? DASH : NONE); c.strokeStyle = theme.css(held ? 'cool' : 'main'); c.lineWidth = 2.5; c.lineCap = held ? 'butt' : 'round'; c.beginPath(); c.moveTo(x + 1, 9); c.lineTo(x + 18, 9); c.stroke(); c.setLineDash(NONE)
        c.textAlign = 'left'; c.font = plain; c.fillStyle = theme.css('ink2'); c.fillText(name, x + 25, 13)
        c.font = strong; c.fillStyle = theme.css('ink1'); c.fillText(v, x + 31 + wide, 13)
        x += 25 + wide + 6 + Math.max(44, this.wide(v, strong)) + 18
      }
      return
    }
    c.textAlign = 'left'; c.font = this.fontOf(12.5, 500); c.fillStyle = theme.css('ink2'); c.fillText(g.title, g.x, g.top + 12)
    c.textAlign = 'right'; c.font = this.fontOf(13, 600); c.fillStyle = theme.css('ink1'); c.fillText(this.#text(g.keys[0], at), g.x + g.w, g.top + 12)
  }
  // The words of a number are made when it changes, not in every picture.
  #text(key, at) { const d = this.data.get(key), { v, i } = this.value(key, at); if (d.said !== i) { d.said = i; d.text = num(v) } return d.text }

  at(px, py) {
    const m = this.groups[0]
    if (!m?.h || !this.n || this.env.small) return null
    const g = this.groups.find((q) => px >= q.x - 8 && px <= q.x + q.w + 8 && py >= q.y - 14 && py <= q.y + q.h + 14)
    if (!g) return null
    const i = clamp(Math.round(((px - g.x) / g.w) * (this.span - 1)), 0, this.n - 1), f = this.from[i]
    return { key: { i }, seek: i, x: this.X(g, i), y: this.Y(g, this.value(g.keys[0], i).v, 1), title: `Step ${f?.step ?? i}`, rows: this.keys.slice(0, 8).map((key) => [nameOf(key, this.env.names), num(this.value(key, i).v)]) }
  }
}
const DASH = [5, 4], NONE = []
function logTicks(lo, hi, high) {
  const a = Math.ceil(lo), b = Math.floor(hi), room = Math.max(2, Math.floor(high / 30))
  // Whole powers of ten, or 1, 2 and 5 between them where that is not enough, or else plain round numbers.
  for (const set of [[1], [1, 3], [1, 2, 5], [1, 1.5, 2, 3, 5, 7]]) {
    const at = []
    for (let e = a - 1; e <= b; e++) for (const m of set) { const v = e + Math.log10(m); if (v >= lo && v <= hi) at.push(v) }
    const jump = Math.ceil(at.length / room), out = at.filter((_, i) => i % jump === 0)
    if (out.length > 2 || (out.length === 2 && out[1] - out[0] > (hi - lo) * 0.35)) return { at: out, text: out.map((v) => num(10 ** v, 2)) }
  }
  const t = ticksOf(10 ** lo, 10 ** hi, Math.min(4, room)), good = t.at.map((v, i) => [Math.log10(v), t.text[i]]).filter(([v]) => ok(v))
  return { at: good.map((q) => q[0]), text: good.map((q) => q[1]) }
}

export default {
  name: 'Curves',
  modes: (view, pane) => (pane?.canLog ? [{ id: 'log', label: 'Log', say: 'Show the loss on a logarithmic scale' }] : []),
  make: (box, env) => new Curves(box, env),
  high: (w, room, view) => { const keys = Object.keys(view?.frames?.[0]?.values ?? { loss: 0 }), n = Math.min(8, keys.filter((k) => !kinOf(k, keys).held).length - 1), cols = n < 2 ? 1 : w >= 560 ? Math.min(4, n) : 2; return clamp(w * 0.42, 190, 240) + (n > 0 ? Math.ceil(n / cols) * 62 + 10 : 0) },
  words(view, names) {
    const { frames = [], count = frames.length, at = 0 } = view ?? {}, v = frames[at]?.values, first = frames[0]?.values
    if (!count || !v) return 'No values yet.'
    return `Step ${frames[at].step ?? at} of ${frames[count - 1]?.step ?? count - 1}. ${Object.keys(v).slice(0, 8).map((k) => `${nameOf(k, names)} ${num(v[k])}${first && first[k] !== v[k] && ok(first[k]) ? `, at first ${num(first[k])}` : ''}`).join('. ')}.`
  },
  table(view, names) {
    const { frames = [], count = frames.length } = view ?? {}, keys = [...new Set(frames.slice(0, count).flatMap((f) => Object.keys(f?.values ?? {})))].slice(0, 9)
    return { head: ['Step', ...keys.map((k) => nameOf(k, names))], count, row: (i) => [String(frames[i]?.step ?? i), ...keys.map((k) => num(frames[i]?.values?.[k]))] }
  },
}
