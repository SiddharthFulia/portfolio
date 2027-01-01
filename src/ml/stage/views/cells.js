// cells: a small world of squares. What each place is, what it is worth, the best move there, and who walks through it.
import { num, plural } from '../fmt.js'
import { Blend, clamp, head, ok, Pane, TAU } from '../paint.js'

const NONE = [], WAY = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }, WORDS = { n: 'up', e: 'right', s: 'down', w: 'left' }
const SAY = { free: 'Free', wall: 'Wall', start: 'Start', goal: 'Goal', cliff: 'Cliff', hole: 'Hole', ice: 'Ice', wind: 'Wind', gale: 'Strong wind' }
// Places whose worth means something: a wall, a fall and the end have none of their own.
const worth = (kind) => kind !== 'wall' && kind !== 'cliff' && kind !== 'goal' && kind !== 'hole'

class Cells extends Pane {
  constructor(box, env) { super(box, env); this.v = new Blend() }
  to(view, k) {
    const v = this.view = view ?? {}, n = (v.w ?? 0) * (v.h ?? 0), resized = v.w !== this.cols || v.h !== this.rows
    this.v.set(v.values ?? NONE, k, v.values ? n : 0)
    this.cols = v.w; this.rows = v.h
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < this.v.n; i++) if (worth(v.kinds?.[i])) { const q = v.values[i]; if (ok(q)) { if (q < lo) lo = q; if (q > hi) hi = q } }
    this.lo0 = ok(this.lo1) ? this.lo0 + (this.lo1 - this.lo0) * k : lo; this.hi0 = ok(this.hi1) ? this.hi0 + (this.hi1 - this.hi0) * k : hi
    this.lo1 = lo; this.hi1 = hi
    if (!ok(this.lo0)) { this.lo0 = lo; this.hi0 = hi }
    // The walker goes along what is new in the trail.
    const trail = v.trail ?? NONE, before = this.trail ?? NONE, kept = before.length && trail.length >= before.length && same(trail[0], before[0]) && same(trail[before.length - 1], before[before.length - 1])
    this.start = kept ? before.length - 1 : Math.max(0, trail.length - 1); this.trail = trail
    this.was = this.now; this.now = v.agent ?? trail.at(-1)
    if (!this.was || !this.now || Math.hypot(this.was[0] - this.now[0], this.was[1] - this.now[1]) > 3) this.was = this.now
    if (resized && this.w) this.fit()
    this.#texts()
  }
  fit() {
    const { w, h, cols, rows } = this
    if (!w || !(cols > 0 && rows > 0)) return
    this.s = Math.min((w - 2) / cols, (h - 2) / rows, 92); this.l = (w - this.s * cols) / 2; this.t = (h - this.s * rows) / 2
    this.#texts()
  }
  #texts() {
    const { view: v, s } = this
    this.words = NONE
    if (!this.v.n || !(s >= 44) || this.env.small) return
    this.words = Array.from({ length: this.v.n }, (_, i) => (worth(v.kinds?.[i]) ? num(v.values[i], 2) : ''))
  }
  X(c) { return this.l + c * this.s }
  Y(r) { return this.t + r * this.s }
  draw(k) {
    this.k = k
    const g = this.clear(), { theme, view: v, s, cols, rows } = this
    if (!this.w || !v || !(s > 0) || !(cols * rows > 0)) return
    const gap = s > 18 ? 2 : 1, round = Math.min(8, s * 0.14), n = cols * rows, lo = this.lo0 + (this.lo1 - this.lo0) * k, hi = this.hi0 + (this.hi1 - this.hi0) * k, two = lo < 0 && hi > 0, most = Math.max(Math.abs(lo), Math.abs(hi)), flat = !(hi > lo)
    for (let i = 0; i < n; i++) {
      const x = this.X(i % cols) + gap / 2, y = this.Y(Math.floor(i / cols)) + gap / 2, a = s - gap, kind = v.kinds?.[i] ?? 'free'
      g.beginPath(); g.roundRect(x, y, a, a, round)
      if (kind === 'wall') { g.fillStyle = theme.css('ink2', theme.dark ? 0.42 : 0.62); g.fill(); continue }
      g.fillStyle = theme.css('ink1', 0.055); g.fill()
      if (kind === 'goal') { g.fillStyle = theme.css('good', 0.34); g.fill() } else if (kind === 'cliff') { g.fillStyle = theme.css('bad', 0.3); g.fill() } else if (this.v.n && worth(kind)) {
        const q = this.v.at(i, k)
        if (ok(q)) { const p = two ? q / most : flat ? 0.3 : (q - lo) / (hi - lo); g.fillStyle = theme.css(two && p < 0 ? 'warm' : 'cool', 0.04 + 0.56 * clamp(Math.abs(p), 0, 1)); g.fill() }
      }
      this.#kind(g, kind, x, y, a)
    }
    this.#walk(g, k)
    if (v.arrows) this.#arrows(g)
    if (this.words.length) {
      g.font = this.font(clamp(s * 0.22, 11, 15), 600); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = theme.css('ink1')
      for (let i = 0; i < n; i++) if (this.words[i]) g.fillText(this.words[i], this.X((i % cols) + 0.5), this.Y(Math.floor(i / cols) + (v.arrows ? 0.76 : 0.52)))
    }
    this.#walker(g, k)
    if (this.hover) { g.strokeStyle = theme.css('ink1'); g.lineWidth = 1.5; g.beginPath(); g.roundRect(this.X(this.hover.c) + 1, this.Y(this.hover.r) + 1, s - 2, s - 2, round); g.stroke() }
  }
  // Each kind has a drawing of its own, so that none is known by its colour alone.
  #kind(g, kind, x, y, a) {
    const { theme } = this, m = x + a / 2, c = y + a / 2
    if (kind === 'goal') { // a flag
      const u = a * 0.27; g.strokeStyle = theme.css('ink1'); g.lineWidth = Math.max(1.5, a * 0.045); g.lineCap = 'round'; g.beginPath(); g.moveTo(m - u * 0.55, c - u); g.lineTo(m - u * 0.55, c + u); g.stroke(); g.fillStyle = theme.css('good'); g.beginPath(); g.moveTo(m - u * 0.55, c - u); g.lineTo(m + u * 0.95, c - u * 0.45); g.lineTo(m - u * 0.55, c + u * 0.1); g.closePath(); g.fill()
    } else if (kind === 'cliff') { // hatched
      g.save(); g.clip(); g.strokeStyle = theme.css('bad', 0.75); g.lineWidth = Math.max(1, a * 0.035); g.beginPath(); for (let d = -a; d < a; d += Math.max(5, a / 5)) { g.moveTo(x + d, y + a); g.lineTo(x + d + a, y) } g.stroke(); g.restore()
    } else if (kind === 'hole') { g.fillStyle = theme.css(theme.dark ? 'deep' : 'ink1', theme.dark ? 1 : 0.78); g.beginPath(); g.ellipse(m, c, a * 0.34, a * 0.3, 0, 0, TAU); g.fill(); g.strokeStyle = theme.css('ink1', 0.4); g.lineWidth = 1.25; g.stroke() } else if (kind === 'ice') { // a star of snow in the corner
      const u = a * 0.09, p = x + a * 0.17, q = y + a * 0.17; g.strokeStyle = theme.css('cool', 0.95); g.lineWidth = Math.max(1, a * 0.025); g.beginPath(); for (let j = 0; j < 3; j++) { const t = (j * Math.PI) / 3; g.moveTo(p - Math.cos(t) * u, q - Math.sin(t) * u); g.lineTo(p + Math.cos(t) * u, q + Math.sin(t) * u) } g.stroke()
    } else if (kind === 'wind' || kind === 'gale') { const u = a * 0.1; g.strokeStyle = theme.css('ink2', 0.75); g.lineWidth = Math.max(1.25, a * 0.03); g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let j = 0; j < (kind === 'gale' ? 2 : 1); j++) { const q = y + a * (0.13 + j * 0.12); g.moveTo(x + a * 0.1, q + u); g.lineTo(x + a * 0.1 + u, q); g.lineTo(x + a * 0.1 + u * 2, q + u) } g.stroke() } else if (kind === 'start') { g.strokeStyle = theme.css('main'); g.lineWidth = Math.max(1.5, a * 0.035); g.setLineDash(DASH); g.beginPath(); g.roundRect(x + a * 0.07, y + a * 0.07, a * 0.86, a * 0.86, a * 0.1); g.stroke(); g.setLineDash(NONE) }
  }
  #arrows(g) {
    const { view: v, s, cols, theme } = this, l = s * (this.words.length ? 0.17 : 0.24), up = this.words.length ? 0.38 : 0.5
    if (s < 12) return
    g.strokeStyle = g.fillStyle = theme.css('ink1', 0.82); g.lineWidth = clamp(s * 0.045, 1.25, 2.5); g.lineCap = 'butt'
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath()
      for (let i = 0; i < v.arrows.length; i++) { const d = WAY[v.arrows[i]]; if (!d || !worth(v.kinds?.[i])) continue; const x = this.X((i % cols) + 0.5), y = this.Y(Math.floor(i / cols) + up); if (pass) head(g, x + d[0] * l, y + d[1] * l, Math.atan2(d[1], d[0]), l * 0.72); else { g.moveTo(x - d[0] * l, y - d[1] * l); g.lineTo(x + d[0] * l * 0.5, y + d[1] * l * 0.5) } }
      if (pass) g.fill(); else g.stroke()
    }
  }
  #walk(g, k) {
    const { trail, theme, s } = this, n = trail.length, to = this.start + (n - 1 - this.start) * k, whole = Math.floor(to)
    let x = NaN, y = NaN
    if (n) {
      g.strokeStyle = theme.css('main', 0.55); g.lineWidth = clamp(s * 0.1, 2, 6); g.lineJoin = g.lineCap = 'round'; g.beginPath()
      const px = (i) => this.X(trail[i][0] + 0.5), py = (i) => this.Y(trail[i][1] + 0.5), far = (i) => Math.abs(trail[i][0] - trail[i - 1][0]) + Math.abs(trail[i][1] - trail[i - 1][1]) > 3
      for (let i = 0; i <= whole; i++) if (i === 0 || far(i)) g.moveTo(px(i), py(i)); else g.lineTo(px(i), py(i))
      x = px(whole); y = py(whole)
      if (whole < n - 1 && !far(whole + 1)) { x += (px(whole + 1) - x) * (to - whole); y += (py(whole + 1) - y) * (to - whole); g.lineTo(x, y) }
      if (n > 1) g.stroke()
    }
    this.hx = x; this.hy = y
  }
  #walker(g, k) {
    const { trail, theme, s, now } = this, n = trail.length
    let x = this.hx, y = this.hy
    if (!now) return
    const end = n && same(trail[n - 1], now)
    if (!end || !ok(x)) { x = this.X(this.was[0] + (now[0] - this.was[0]) * k + 0.5); y = this.Y(this.was[1] + (now[1] - this.was[1]) * k + 0.5) }
    g.beginPath(); g.arc(x, y, clamp(s * 0.24, 4, 17), 0, TAU); g.strokeStyle = theme.css('ground'); g.lineWidth = clamp(s * 0.1, 2, 5); g.stroke(); g.fillStyle = theme.css('main'); g.fill()
    if (s > 26) { g.fillStyle = theme.css('ground'); g.beginPath(); g.arc(x - s * 0.075, y - s * 0.03, s * 0.036, 0, TAU); g.arc(x + s * 0.075, y - s * 0.03, s * 0.036, 0, TAU); g.fill() }
  }
  at(px, py) {
    const c = Math.floor((px - this.l) / this.s), r = Math.floor((py - this.t) / this.s), { view: v, cols, rows } = this
    if (!(this.s > 0) || c < 0 || r < 0 || c >= cols || r >= rows) return null
    const i = r * cols + c, kind = v.kinds?.[i] ?? 'free', list = [['Column', String(c + 1)], ['Row', String(r + 1)]]
    if (this.v.n && worth(kind)) list.push(['Worth', num(v.values[i], 4)])
    if (WORDS[v.arrows?.[i]] && worth(kind)) list.push(['Best move', WORDS[v.arrows[i]]])
    return { key: { r, c }, x: this.X(c + 0.5), y: this.Y(r + 0.5), title: SAY[kind] ?? 'Free', rows: list }
  }
}
const DASH = [4, 3], same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1]

export default {
  name: 'Grid',
  make: (box, env) => new Cells(box, env),
  high: (w, room, view) => clamp(Math.min(92, w / (view?.w || 1)) * (view?.h || 1) + 2, 80, Math.max(room, 380)),
  words(view) {
    const { w = 0, h = 0, kinds = NONE, values, agent, trail } = view ?? {}, count = {}
    if (!(w * h > 0)) return 'No grid yet.'
    for (const q of kinds) count[q] = (count[q] ?? 0) + 1
    const s = kinds.indexOf('start'), goal = kinds.indexOf('goal'), place = (i) => `column ${(i % w) + 1}, row ${Math.floor(i / w) + 1}`
    return `A grid of ${w} by ${h} places${Object.entries(count).filter(([q]) => !['free', 'start', 'goal'].includes(q)).map(([q, n]) => `, ${n} times ${(SAY[q] ?? q).toLowerCase()}`).join('')}.${s >= 0 ? ` Start at ${place(s)}${values ? `, worth ${num(values[s])}` : ''}.` : ''}${goal >= 0 ? ` Goal at ${place(goal)}.` : ''}${agent ? ` The walker stands at column ${agent[0] + 1}, row ${agent[1] + 1}${trail?.length > 1 ? ` after ${plural(trail.length - 1, 'move')}` : ''}.` : ''}`
  },
  table(view) { const { w = 1, h = 0, kinds = NONE, values, arrows } = view ?? {}; return { head: ['Place', 'Kind', ...(values ? ['Worth'] : []), ...(arrows ? ['Best move'] : [])], count: w * h, row: (i) => [`${(i % w) + 1}, ${Math.floor(i / w) + 1}`, SAY[kinds[i]] ?? 'Free', ...(values ? [num(values[i], 4)] : []), ...(arrows ? [WORDS[arrows[i]] ?? ''] : [])] } },
}
