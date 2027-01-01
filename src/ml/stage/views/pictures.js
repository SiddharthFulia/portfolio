// pictures: small grey pictures in lines: digits, what a network makes of noise, what a code is turned back into.
// With tone 'one-sided' they are maps and no photographs: from the ground of the page to a strong blue, as in a matrix.
import { num, plural } from '../fmt.js'
import { Blend, clamp, halo, Pane } from '../paint.js'
import { oneSided } from '../theme.js'

const NONE = []
/** How many stand in a line, how large one is, and what lies between them. */
function arrange(view, w, h, small) {
  const { count = 0, w: pw = 1, h: ph = 1, cols, captions } = view ?? {}, words = !small && captions?.length ? 18 : 0
  if (!count) return { cols: 1, rows: 0, size: 0, gap: 0, words }
  const one = (c, gap) => Math.min((w - gap * (c - 1)) / c, (h - (Math.ceil(count / c) - 1) * gap) / Math.ceil(count / c) / (ph / pw) - words * (pw / ph))
  if (cols > 0) { const gap = view.gap ?? (count >= 100 ? 0 : small ? 3 : w < 420 ? 4 : 8); return { cols, rows: Math.ceil(count / cols), size: Math.max(2, one(cols, gap)), gap, words: one(cols, gap) < 26 ? 0 : words } }
  let best = { size: -1 }
  for (let c = 1; c <= count; c++) { const gap = small ? 3 : count > 60 ? 4 : 10, size = one(c, gap); if (size > best.size) best = { cols: c, rows: Math.ceil(count / c), size, gap, words } }
  if (best.size > 132) best.size = 132
  if (best.size < 24) best.words = 0
  return { ...best, size: Math.max(2, best.size) }
}

class Pictures extends Pane {
  constructor(box, env) { super(box, env); this.v = new Blend(); this.all = document.createElement('canvas') }
  to(view, k) {
    const v = this.view = view ?? {}, n = (v.w ?? 0) * (v.h ?? 0) * (v.count ?? 0), key = `${v.w} ${v.h} ${v.count} ${v.cols}`
    this.v.set(v.values ?? NONE, k, n); this.still = false
    this.map = v.tone === 'one-sided'
    if (key !== this.key) { this.key = key; if (this.w) this.fit() }
  }
  look() { this.scale = null; this.still = false; super.look() }
  fit() {
    const { view: v, w, h } = this
    if (!v || !w) return
    const a = this.a = arrange(v, w, h, this.env.small), ph = a.size * ((v.h ?? 1) / (v.w ?? 1))
    a.high = ph; a.x = (w - a.cols * a.size - (a.cols - 1) * a.gap) / 2; a.y = Math.max(0, (h - a.rows * (ph + a.words) - (a.rows - 1) * a.gap) / 2)
    // Whole pixels of the screen for each pixel of the picture, or some come out wider than others.
    if (a.size * this.dpr > (v.w ?? 1) * 2 && !a.gap) { const s = (Math.floor((a.size * this.dpr) / v.w) * v.w) / this.dpr; a.x += ((a.size - s) * a.cols) / 2; a.size = s; a.high = s * (v.h / v.w) }
  }
  draw(k) {
    this.k = k
    const g = this.clear(), { view: v, a, theme } = this, count = v?.count ?? 0
    if (!this.w || !a || !count || !(v.w > 0 && v.h > 0)) return
    this.#pixels(k)
    const round = a.gap ? Math.min(8, a.size * 0.09) : 0, { w, h } = v
    g.imageSmoothingEnabled = a.size * this.dpr < w
    for (let i = 0; i < count; i++) {
      const x = this.X(i), y = this.Y(i)
      if (round > 1.5) { g.save(); g.beginPath(); g.roundRect(x, y, a.size, a.high, round); g.clip() }
      g.drawImage(this.all, 0, i * h, w, h, x, y, a.size, a.high)
      if (round > 1.5) g.restore()
    }
    if (a.gap && a.size > 14) { g.strokeStyle = theme.css('ink1', 0.14); g.lineWidth = 1; g.beginPath(); for (let i = 0; i < count; i++) g.roundRect(this.X(i) + 0.5, this.Y(i) + 0.5, a.size - 1, a.high - 1, round); g.stroke() }
    if (a.words) { g.font = this.font(12.5, 500); g.fillStyle = theme.css('ink2'); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < count; i++) { const t = v.captions[i]; if (t !== undefined && this.wide(String(t), g.font) < a.size + a.gap) g.fillText(String(t), this.X(i) + a.size / 2, this.Y(i) + a.high + 10) } }
    for (const i of v.lit ?? NONE) if (i >= 0 && i < count) this.#ring(i)
    if (this.hover && this.hover.i < count) { const i = this.hover.i; g.strokeStyle = theme.css('ink1'); g.lineWidth = 1.5; g.beginPath(); g.roundRect(this.X(i) - 1, this.Y(i) - 1, a.size + 2, a.high + 2, round + 1); g.stroke() }
  }
  #ring(i) { const { a } = this; halo(this, (g) => g.roundRect(this.X(i) - 1, this.Y(i) - 1, a.size + 2, a.high + 2, Math.min(9, a.size * 0.09 + 1))) }
  X(i) { const { a } = this; return a.x + (i % a.cols) * (a.size + a.gap) }
  Y(i) { const { a } = this; return a.y + Math.floor(i / a.cols) * (a.high + a.words + a.gap) }
  #pixels(k) {
    const { view: v, all } = this, n = this.v.n, high = v.h * v.count
    if (this.still && k === 1) return
    if (all.width !== v.w || all.height !== high || !this.image) { all.width = v.w; all.height = high; this.image = all.getContext('2d').createImageData(v.w, high); this.image.data.fill(255) }
    const d = this.image.data, { from, to } = this.v
    if (this.map) {
      if (!this.scale) { const f = oneSided(this.theme, 'cool'); this.scale = new Uint8ClampedArray(768); for (let i = 0; i < 256; i++) this.scale.set(f(i / 255), i * 3) }
      const s = this.scale
      for (let i = 0, o = 0; i < n; i++, o += 4) { const q = clamp(Math.round(from[i] + (to[i] - from[i]) * k), 0, 255) * 3; d[o] = s[q]; d[o + 1] = s[q + 1]; d[o + 2] = s[q + 2] }
    } else for (let i = 0, o = 0; i < n; i++, o += 4) { const q = from[i] + (to[i] - from[i]) * k; d[o] = d[o + 1] = q; d[o + 2] = q * 0.98 + 5 }
    all.getContext('2d').putImageData(this.image, 0, 0)
    this.still = k === 1
  }
  at(px, py) {
    const { a, view: v } = this
    if (!a?.size || !v.count) return null
    const c = Math.floor((px - a.x + a.gap / 2) / (a.size + a.gap)), r = Math.floor((py - a.y + a.gap / 2) / (a.high + a.words + a.gap)), i = r * a.cols + c
    if (c < 0 || r < 0 || c >= a.cols || i >= v.count) return null
    const q = clamp(Math.floor(((px - this.X(i)) / a.size) * v.w), 0, v.w - 1), s = clamp(Math.floor(((py - this.Y(i)) / a.high) * v.h), 0, v.h - 1)
    return { key: { i }, x: this.X(i) + a.size / 2, y: this.Y(i) + a.high / 2, title: v.captions?.[i] !== undefined ? `Picture ${i + 1}: ${v.captions[i]}` : `Picture ${i + 1}`, rows: [['Place', `${q + 1}, ${s + 1}`], [this.map ? 'Strength' : 'Light', `${num(v.values?.[(i * v.h + s) * v.w + q])} of 255`]] }
  }
}

export default {
  name: 'Pictures',
  make: (box, env) => new Pictures(box, env),
  high(w, room, view) { const n = view?.count ?? 1, cols = view?.cols ?? Math.min(n, Math.max(2, Math.round(w / (n > 40 ? 40 : 72)))), gap = view?.cols && n >= 100 ? 0 : 8, one = Math.min(132, (w - gap * (cols - 1)) / cols) * ((view?.h ?? 1) / (view?.w ?? 1)); return clamp(Math.ceil(n / cols) * (one + gap + (view?.captions ? 18 : 0)) + 4, 90, Math.max(room, 360)) },
  words: (view) => (view?.count ? `${plural(view.count, 'picture')} of ${view.w} by ${view.h} points${view.captions ? `: ${Array.from(view.captions).slice(0, 20).join(', ')}` : ''}.` : 'No pictures yet.'),
  table(view) { const { w = 1, h = 1, count = 0, values = NONE } = view ?? {}; return { head: ['Picture', ...(view?.captions ? ['Name'] : []), ...(view?.tone === 'one-sided' ? ['Mean strength', 'Strongest'] : ['Mean light', 'Brightest'])], count, row: (i) => { let s = 0, m = 0; for (let q = i * w * h; q < (i + 1) * w * h; q++) { s += values[q]; m = Math.max(m, values[q]) } return [String(i + 1), ...(view.captions ? [String(view.captions[i] ?? '')] : []), num(s / (w * h)), num(m)] } } },
}
