// What the canvas views share: a sharp canvas in a box, axes with clean numbers, lines that turn into other lines, and contours.
//
// A view keeps two pictures, the one that was on the screen (from) and the one that comes (to). draw(k) puts the mixture on the
// canvas, k from 0 to 1. Everything a draw needs is made in to() and size(): while something moves, nothing is allocated.
import { label, ticksOf } from './fmt.js'

export const TAU = Math.PI * 2
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
export const ok = Number.isFinite
export const near = (a, b) => Math.abs(a - b) < 1e-9

export class Pane {
  constructor(box, env) {
    this.box = box
    this.env = env
    this.w = 0; this.h = 0; this.dpr = 1
    this.k = 1            // how far the last draw was on its way
    this.hover = null
    this.widths = new Map()
    const c = this.canvas = document.createElement('canvas')
    c.className = 'mls-canvas'
    c.setAttribute('aria-hidden', 'true')
    box.append(c)
    this.g = c.getContext('2d')
  }
  get theme() { return this.env.theme }
  size(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr
    this.canvas.width = Math.max(1, Math.round(w * dpr))
    this.canvas.height = Math.max(1, Math.round(h * dpr))
    this.fit?.()
  }
  look() { this.widths.clear(); this.fit?.() }  // new colours or fonts
  clear() { const { g, dpr } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, this.w, this.h); return g }
  font(px, weight = 400, mono = false) { return `${weight} ${px}px ${mono ? this.theme.mono : this.theme.font}` }
  /** The width of a text, measured once. */
  wide(text, font) {
    const key = font + text
    let w = this.widths.get(key)
    if (w === undefined) { if (this.widths.size > 3000) this.widths.clear(); this.g.font = font; this.widths.set(key, w = this.g.measureText(text).width) }
    return w
  }
  end() { this.canvas.remove() }
}

/** A text that fits into `room`, with … at its end where it does not. */
export function short(g, text, room, raw = false) {
  const s = raw ? String(text) : label(text)
  if (g.measureText(s).width <= room) return s
  let lo = 0, hi = s.length
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g.measureText(`${s.slice(0, m).trimEnd()}…`).width <= room) lo = m; else hi = m - 1 }
  return lo > 0 ? `${s.slice(0, lo).trimEnd()}…` : ''
}

/** A name over two lines: as many words as fit in the first, the rest in the second. */
export function inTwo(g, name, room) {
  const words = label(name).split(/\s+/)
  if (words.length < 2 || g.measureText(words.join(' ')).width <= room) return [short(g, name, room)]
  let n = words.length - 1
  while (n > 1 && g.measureText(words.slice(0, n).join(' ')).width > room) n--
  return [short(g, words.slice(0, n).join(' '), room), short(g, words.slice(n).join(' '), room)]
}

/** The range of some numbers as [low, high], without what is no number. */
export function rangeOf(list, lo = Infinity, hi = -Infinity) {
  if (list) for (let i = 0; i < list.length; i++) { const v = list[i]; if (ok(v)) { if (v < lo) lo = v; if (v > hi) hi = v } }
  return [lo, hi]
}
/** With air at both ends, and never empty. */
export function roomy([lo, hi], air = 0.06) {
  if (!(hi >= lo)) return [0, 1]
  let span = hi - lo
  if (!(span > 1e-9 * Math.max(1e-300, Math.abs(lo), Math.abs(hi)))) { span = Math.max(Math.abs(hi) * 0.2, hi === 0 ? 2 : 1e-12); return [lo - span / 2, hi + span / 2] }
  return [lo - span * air, hi + span * air]
}

/** The place of the plot in the canvas and the numbers at its edges. The range glides too. */
export class Axes {
  constructor() {
    this.from = new Float64Array([0, 1, 0, 1]); this.to = new Float64Array([0, 1, 0, 1]); this.now = new Float64Array([0, 1, 0, 1])
    this.fresh = true; this.round = 10; this.left = 0; this.top = 0; this.pw = 1; this.ph = 1; this.tx = { at: [], text: [] }; this.ty = this.tx
  }
  aim(x0, x1, y0, y1) {
    const t = this.to
    if (!this.fresh && t[0] === x0 && t[1] === x1 && t[2] === y0 && t[3] === y1) { this.from.set(t); return false }
    this.from.set(this.fresh ? [x0, x1, y0, y1] : this.now)
    t[0] = x0; t[1] = x1; t[2] = y0; t[3] = y1
    if (this.fresh) { this.now.set(t); this.fresh = false }
    return true
  }
  get moving() { const { from: a, to: b } = this; return a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2] || a[3] !== b[3] }
  /** Whether the names beside the plot are others than those it was placed with: the range may stay where it is then. */
  renamed(names) { return !!this.names && ((names?.x ?? '') !== (this.names.x ?? '') || (names?.y ?? '') !== (this.names.y ?? '')) }
  /** Room for the numbers and names around the plot. */
  place(pane, { bare = false, names = {}, right = 12, top = 8, log = false, whole = false } = {}) {
    const { w, h } = pane, small = w < 380, px = small ? 12 : 12.5, font = this.font = pane.font(px)
    this.px = px; this.bare = bare; this.round = 10; this.names = names
    if (bare) { const edge = pane.env.opts?.bare ? 0 : 2; this.round = edge * 5; this.left = this.top = edge; this.pw = Math.max(1, w - edge * 2); this.ph = Math.max(1, h - edge * 2); this.tx = this.ty = { at: [], text: [] }; return }
    this.top = names.y ? Math.max(top, 24) : top
    const foot = names.x ? 40 : 24, high = Math.max(20, h - this.top - foot)
    this.ty = log ? log(this.to[2], this.to[3], high) : ticksOf(this.to[2], this.to[3], clamp(Math.round(high / 46), 2, 7))
    let wide = 0
    for (const t of this.ty.text) wide = Math.max(wide, pane.wide(t, font))
    this.left = Math.min(Math.ceil(wide) + 12, w * 0.3)
    this.pw = Math.max(20, w - this.left - right); this.ph = Math.max(1, high)
    let most = clamp(Math.round(this.pw / 74), 2, 9)
    do { this.tx = ticksOf(this.to[0], this.to[1], whole ? Math.min(most, Math.max(1, this.to[1] - this.to[0])) : most, whole); let sum = 0; for (const t of this.tx.text) sum = Math.max(sum, pane.wide(t, font)); if ((sum + 14) * this.tx.at.length <= this.pw) break } while (--most > 0)
    pane.g.font = pane.font(px, 500)
    this.nameX = names.x ? short(pane.g, names.x, this.pw, true) : '' // the names of columns stay as they are
    this.nameY = names.y ? short(pane.g, names.y, w - 8, true) : ''
  }
  go(k) {
    const { now: n, from: a, to: b } = this
    for (let i = 0; i < 4; i++) n[i] = a[i] + (b[i] - a[i]) * k
    this.sx = this.pw / (n[1] - n[0]); this.sy = this.ph / (n[3] - n[2]); this.bottom = this.top + this.ph
  }
  X(v) { return this.left + (v - this.now[0]) * this.sx }
  Y(v) { return this.bottom - (v - this.now[2]) * this.sy }
  backX(px) { return this.now[0] + (px - this.left) / this.sx }
  backY(py) { return this.now[2] + (this.bottom - py) / this.sy }
  holds(px, py, by = 0) { return px >= this.left - by && px <= this.left + this.pw + by && py >= this.top - by && py <= this.bottom + by }
  /** Nothing is drawn outside the plot, or `more` pixels outside it: a mark that stands on the border stays whole. */
  clip(g, more = 0) { g.save(); g.beginPath(); g.roundRect(this.left - more, this.top - more, this.pw + more * 2, this.ph + more * 2, Math.min(this.round, this.pw / 2, this.ph / 2)); g.clip() }
  /** The ground, the hairlines and their numbers. */
  draw(pane, { ground = true, lines = true } = {}) {
    const { g, theme } = pane
    if (ground) { g.fillStyle = theme.css('ink1', theme.dark ? 0.03 : 0.03); g.beginPath(); g.roundRect(this.left, this.top, this.pw, this.ph, Math.min(this.round, this.ph / 2)); g.fill() }
    if (this.bare) return
    const { tx, ty } = this, l = this.left, r = l + this.pw
    g.lineWidth = 1
    if (lines) {
      g.strokeStyle = theme.css('ink1', 0.08); g.beginPath()
      for (let i = 0; i < tx.at.length; i++) { const x = Math.round(this.X(tx.at[i])) + 0.5; if (x > l + 4 && x < r - 4) { g.moveTo(x, this.top); g.lineTo(x, this.bottom) } }
      for (let i = 0; i < ty.at.length; i++) { const y = Math.round(this.Y(ty.at[i])) + 0.5; if (y > this.top + 4 && y < this.bottom - 4) { g.moveTo(l, y); g.lineTo(r, y) } }
      g.stroke()
    }
    g.font = this.font; g.fillStyle = theme.css('ink2', 0.92); g.textBaseline = 'middle'; g.textAlign = 'right'
    for (let i = 0; i < ty.at.length; i++) { const y = this.Y(ty.at[i]); if (y >= this.top - 1 && y <= this.bottom + 1) g.fillText(ty.text[i], l - 8, y) }
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'
    for (let i = 0; i < tx.at.length; i++) { const x = this.X(tx.at[i]); if (x >= l - 1 && x <= r + 1) g.fillText(tx.text[i], Math.min(clamp(x, l, r - 2), pane.w - pane.wide(tx.text[i], this.font) / 2 - 1), this.bottom + 17) }
    if (this.nameX || this.nameY) {
      g.fillStyle = theme.css('ink2')
      if (this.nameX) { g.textAlign = 'right'; g.fillText(this.nameX, r, this.bottom + 34) }
      if (this.nameY) { g.textAlign = 'left'; g.fillText(this.nameY, 2, 13) }
    }
  }
}

const pair = (p, i, out) => { if (Array.isArray(p) || ArrayBuffer.isView(p)) { out[0] = p[i][0]; out[1] = p[i][1] } else { out[0] = p.x[i]; out[1] = p.y[i] } }
const countOf = (p) => (!p ? 0 : p.x ? p.x.length : p.length)

/** One line of many points that glides into the next: point by point, by growing, or, where the counts differ, along its length. */
export class Poly {
  constructor() { this.n = 0; this.fx = this.fy = this.tx = this.ty = new Float64Array(0); this.grow = -1; this.born = true }
  to(points, k) {
    const m = countOf(points), p = [0, 0], old = this.n, tx = new Float64Array(m), ty = new Float64Array(m)
    for (let i = 0; i < m; i++) { pair(points, i, p); tx[i] = p[0]; ty[i] = p[1] }
    const fx = new Float64Array(m), fy = new Float64Array(m)
    this.born = old === 0
    this.grow = -1
    if (!old) { fx.set(tx); fy.set(ty) } else {
      const same = (i, j) => near(this.tx[i], tx[j]) && near(this.ty[i], ty[j])
      if (m > old && same(0, 0) && same(old - 1, old - 1) && same(old >> 1, old >> 1)) { fx.set(tx); fy.set(ty); this.grow = old }
      else for (let i = 0; i < m; i++) {
        const at = m === old ? i : m > 1 ? (i * (old - 1)) / (m - 1) : 0, a = Math.floor(at), b = Math.min(old - 1, a + 1), q = at - a
        const ax = this.nowX(a, k), bx = this.nowX(b, k), ay = this.nowY(a, k), by = this.nowY(b, k)
        fx[i] = ok(ax + bx) ? ax + (bx - ax) * q : tx[i]; fy[i] = ok(ay + by) ? ay + (by - ay) * q : ty[i]
      }
    }
    this.n = m; this.tx = tx; this.ty = ty; this.fx = fx; this.fy = fy
    return this
  }
  nowX(i, k) { return this.fx[i] + (this.tx[i] - this.fx[i]) * k }
  nowY(i, k) { return this.fy[i] + (this.ty[i] - this.fy[i]) * k }
  /** How many of its points stand at k; the last one is on its way. */
  upTo(k) { return this.grow < 0 ? this.n - 1 : this.grow - 1 + (this.n - this.grow) * k }
  headX(k) { return this.#head(k, this.tx, this.fx) }
  headY(k) { return this.#head(k, this.ty, this.fy) }
  #head(k, t, f) {
    if (!this.n) return NaN
    const at = Math.max(0, this.upTo(k)), a = Math.floor(at), b = Math.min(this.n - 1, a + 1), u = f[a] + (t[a] - f[a]) * k, v = f[b] + (t[b] - f[b]) * k
    return u + (v - u) * (at - a)
  }
  trace(g, axes, k) {
    const end = this.upTo(k), whole = Math.floor(end)
    let pen = false
    for (let i = 0; i <= whole; i++) {
      const x = axes.X(this.nowX(i, k)), y = axes.Y(this.nowY(i, k))
      if (!ok(x + y)) { pen = false; continue }
      if (pen) g.lineTo(clamp(x, -1e5, 1e5), clamp(y, -1e5, 1e5)); else { g.moveTo(clamp(x, -1e5, 1e5), clamp(y, -1e5, 1e5)); pen = true }
    }
    if (pen && end > whole) { const x = axes.X(this.headX(k)), y = axes.Y(this.headY(k)); if (ok(x + y)) g.lineTo(x, y) }
  }
}

/**
 * The line along which a grid of numbers passes `level`, drawn into the open path of g. Between two grids a and b at k.
 * ox, oy: the place of the first value, dx, dy: the steps to the next ones, in pixels.
 */
export function contour(g, a, b, k, w, h, level, ox, oy, dx, dy) {
  for (let r = 0; r + 1 < h; r++) {
    let i = r * w, v00 = a[i] + (b[i] - a[i]) * k - level, v01 = a[i + w] + (b[i + w] - a[i + w]) * k - level
    for (let q = 0; q + 1 < w; q++, i++) {
      const v10 = a[i + 1] + (b[i + 1] - a[i + 1]) * k - level, v11 = a[i + w + 1] + (b[i + w + 1] - a[i + w + 1]) * k - level
      const code = (v00 > 0 ? 1 : 0) | (v10 > 0 ? 2 : 0) | (v11 > 0 ? 4 : 0) | (v01 > 0 ? 8 : 0)
      if (code !== 0 && code !== 15) {
        const x = ox + q * dx, y = oy + r * dy
        const bx = x + (v00 / (v00 - v10)) * dx, rx = x + dx, ry = y + (v10 / (v10 - v11)) * dy, tx = x + (v01 / (v01 - v11)) * dx, ly = y + (v00 / (v00 - v01)) * dy
        switch (code) {
          case 1: case 14: g.moveTo(x, ly); g.lineTo(bx, y); break
          case 2: case 13: g.moveTo(bx, y); g.lineTo(rx, ry); break
          case 3: case 12: g.moveTo(x, ly); g.lineTo(rx, ry); break
          case 4: case 11: g.moveTo(tx, y + dy); g.lineTo(rx, ry); break
          case 6: case 9: g.moveTo(bx, y); g.lineTo(tx, y + dy); break
          case 7: case 8: g.moveTo(x, ly); g.lineTo(tx, y + dy); break
          case 5: g.moveTo(x, ly); g.lineTo(tx, y + dy); g.moveTo(bx, y); g.lineTo(rx, ry); break
          default: g.moveTo(x, ly); g.lineTo(bx, y); g.moveTo(tx, y + dy); g.lineTo(rx, ry)
        }
      }
      v00 = v10; v01 = v11
    }
  }
}

/** An arrow head at (x, y) that looks along the angle, into the open path. */
export function head(g, x, y, angle, s) {
  const c = Math.cos(angle), n = Math.sin(angle)
  g.moveTo(x, y); g.lineTo(x - s * c + s * 0.55 * n, y - s * n - s * 0.55 * c); g.lineTo(x - s * c - s * 0.55 * n, y - s * n + s * 0.55 * c); g.closePath()
}

/** A label on a small ground of its own, so that it can be read over points and lines. */
export function tag(pane, said, x, y, { align = 'left', strong = false, px = 12.5, bound = null, raw = false } = {}) {
  const text = raw ? String(said) : label(said)
  const { g, theme } = pane
  const font = pane.font(px, strong ? 600 : 500), w = pane.wide(text, font), hi = px + 8
  let l = align === 'center' ? x - w / 2 - 6 : align === 'right' ? x - w - 12 : x
  if (bound) { l = clamp(l, bound.left + 2, Math.max(bound.left + 2, bound.left + bound.pw - w - 14)); y = clamp(y, bound.top + hi / 2 + 2, bound.top + bound.ph - hi / 2 - 2) }
  g.fillStyle = theme.css('ground', 0.86); g.beginPath(); g.roundRect(l, y - hi / 2, w + 12, hi, hi / 2); g.fill()
  g.font = font; g.fillStyle = theme.css('ink1'); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, l + 6, y + 0.5)
}

/** Numbers that glide into the next ones. A value that is none (NaN) has nothing to glide from. */
export class Blend {
  constructor() { this.n = 0; this.from = this.to = new Float32Array(0) }
  set(list, k, n = list?.length ?? 0) {
    if (n !== this.n) { this.n = n; this.from = new Float32Array(n); this.to = new Float32Array(n); for (let i = 0; i < n; i++) this.to[i] = list[i] ?? NaN; this.from.set(this.to); return this }
    const { from, to } = this
    for (let i = 0; i < n; i++) { const v = list[i] ?? NaN, now = from[i] + (to[i] - from[i]) * k; to[i] = v; from[i] = now === now ? now : v } // eslint-disable-line no-self-compare
    return this
  }
  at(i, k) { const a = this.from[i]; return a + (this.to[i] - a) * k }
}

/** A ring in the colour of the model around something, with the ground between them. */
export function halo(pane, trace, wide = 2.25) {
  const { g, theme } = pane
  g.beginPath(); trace(g); g.strokeStyle = theme.css('ground'); g.lineWidth = wide + 2.5; g.stroke(); g.strokeStyle = theme.css('main'); g.lineWidth = wide; g.stroke()
}
