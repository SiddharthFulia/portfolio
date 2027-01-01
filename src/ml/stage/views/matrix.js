// matrix: numbers in rows and columns as the strength of a colour: weights, attention, a correlation, who was taken for whom.
import { even, num } from '../fmt.js'
import { Blend, clamp, halo, inTwo, ok, Pane, rangeOf, short } from '../paint.js'
import { mix, oneSided, twoSided } from '../theme.js'

const NONE = [], STEPS = 64, MANY = 1600

class Matrix extends Pane {
  constructor(box, env) { super(box, env); this.v = new Blend(); this.most = 0; this.small = document.createElement('canvas'); this.texts = [] }
  to(view, k) {
    const v = this.view = view ?? {}, rows = v.rows ?? 0, cols = v.cols ?? 0
    const fresh = rows !== this.rows || cols !== this.cols
    this.v.set(v.values ?? NONE, k, rows * cols)
    this.rows = rows; this.cols = cols
    const [lo, hi] = rangeOf(v.values ?? NONE)
    this.two = v.tone ? v.tone === 'two-sided' : lo < 0
    // The scale holds for the whole run: it only grows.
    const most = Math.max(Math.abs(ok(lo) ? lo : 0), Math.abs(ok(hi) ? hi : 0)) || 1
    if (fresh || most > this.most || most < this.most * 0.12) this.most = most
    this.lit = v.lit ?? NONE
    if (fresh || this.named !== v.rowNames || this.axed !== v.axes) { this.named = v.rowNames; this.axed = v.axes; if (this.w) this.fit() }
    this.#words()
  }
  // The colours of the scale, ready as words for the canvas: nothing is made while it moves.
  #scale() {
    if (this.scaled === this.theme && this.sided === this.two) return
    this.scaled = this.theme; this.sided = this.two
    const f = this.two ? twoSided(this.theme) : oneSided(this.theme, 'cool'), { theme } = this
    this.rgb = Array.from({ length: STEPS + 1 }, (_, i) => f(this.two ? (i / STEPS) * 2 - 1 : i / STEPS))
    this.css = this.rgb.map((c) => theme.css(c))
    this.ink = this.rgb.map((c) => { const light = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000; return light > 138 ? 'rgb(16 14 20)' : 'rgb(250 250 252)' })
    this.none = theme.css(mix(theme.ground, theme.ink3, 0.1))
  }
  #step(q) { return ok(q) ? clamp(Math.round((this.two ? (q / this.most + 1) / 2 : q / this.most) * STEPS), 0, STEPS) : -1 }
  #words() {
    this.texts = NONE
    const { rows, cols, view } = this
    if (!this.cw || this.env.small || !(view.numbers || rows * cols <= 64) || this.cw < 30 || this.ch < 20) return
    const list = even(Array.from({ length: rows * cols }, (_, i) => view.values?.[i] ?? NaN), this.most)
    let px = clamp(Math.min(this.cw * 0.3, this.ch * 0.42), 11, 17), wide = 0
    for (const t of list) wide = Math.max(wide, this.wide(t, this.font(px, 600)))
    if (wide > this.cw - 8) px = Math.floor(px * ((this.cw - 8) / wide) * 2) / 2
    if (px < 10) return
    this.texts = list; this.textFont = this.font(px, 600)
  }
  look() { this.scaled = null; super.look() }
  fit() {
    const { w, h, rows, cols, view } = this
    if (!w || !view || !(rows > 0 && cols > 0)) return
    const small = this.env.small, px = this.px = w < 380 ? 12 : 12.5, font = this.nameFont = this.font(px), names = (list, n) => (!small && list?.length ? Array.from({ length: n }, (_, i) => String(list[i] ?? '')) : null)
    const left = names(view.rowNames, rows), top = names(view.colNames, cols), axes = small ? {} : view.axes ?? {}
    let l = 0, t = 0, two = false
    // Names beside the rows: in one line, where that takes too much of the width in two, and only a name that is longer still ends with dots.
    if (left) {
      const g = this.g, cap = w * 0.3
      for (const s of left) l = Math.max(l, this.wide(s, font) + 10)
      if (l > cap) {
        two = (h * 0.6) / rows >= px * 2 + 4; g.font = font
        if (two) { l = 0; for (const s of left) for (const line of inTwo(g, s, cap - 10)) l = Math.max(l, this.wide(line, font) + 10) } else l = Math.min(l, w * 0.42)
      }
    }
    if (axes.y) l += 20
    let cw = (w - l - 2) / cols
    // Names of columns lie flat where there is room, stand slanting where there is not, and are left out where even that fails.
    const most = clamp(h * 0.42, 64, 170)
    let long = 0
    if (top) for (const s of top) long = Math.max(long, this.wide(s, font))
    this.slant = top && long > cw - 6
    if (top) t = this.slant ? Math.min(most, long) * 0.71 + 15 : 22
    if (axes.x) t += 20
    // Slanting names run up to the right: the last ones need room beside the last column.
    let over = 0
    if (this.slant) for (let turn = 0; turn < 3; turn++) {
      over = 0
      const jump = Math.max(1, Math.ceil((px + 4) / cw))
      for (let c = 0; c < cols; c += jump) over = Math.max(over, (c + 0.5 - cols) * cw + Math.min(most, this.wide(top[c], font)) * 0.71 + 8)
      cw = (w - l - 2 - over) / cols
    }
    const foot = this.bar = !small && h > 190 && w > 220 && rows * cols > 9 ? 30 : 0
    let ch = (h - t - foot - 2) / rows
    // Cells are about as high as wide.
    if (cw > ch * 1.9) cw = ch * 1.9
    if (ch > cw * 1.25) ch = cw * 1.25
    this.cw = cw; this.ch = ch; this.side = l; this.l = l + Math.max(0, (w - l - 2 - over - cw * cols) / 2); this.t = t + Math.max(0, (h - t - foot - 2 - ch * rows) * 0.35)
    this.every = Math.max(1, Math.ceil((px + 3) / ch)); this.everyCol = Math.max(1, Math.ceil((px + 4) / cw))
    const g = this.g; g.font = font
    const beside = l - 9 - (axes.y ? 20 : 0); this.rowWords = left?.map((s) => (two ? inTwo(g, s, beside) : [short(g, s, beside)])); this.colWords = top?.map((s) => short(g, s, this.slant ? most : cw - 4)); this.nameX = axes.x ? short(g, axes.x, w - l - 4) : ''; this.nameY = axes.y ? short(g, axes.y, h - t - foot) : ''
    this.#words()
  }
  X(c) { return this.l + c * this.cw }
  Y(r) { return this.t + r * this.ch }
  draw(k) {
    this.k = k
    const g = this.clear(), { rows, cols, cw, ch, theme } = this, n = rows * cols
    if (!this.w || !(n > 0) || !cw) return
    this.#scale()
    if (n > MANY || cw < 5 || ch < 5) this.#image(g, k)
    else {
      const gap = cw > 16 && ch > 12 ? 2 : cw > 8 ? 1 : 0.5, round = Math.min(5, cw / 5, ch / 5)
      for (let s = -1; s <= STEPS; s++) { // all cells of one colour in one go
        let any = false
        for (let i = 0; i < n; i++) {
          if (this.#step(this.v.at(i, k)) !== s) continue
          if (!any) { any = true; g.beginPath() }
          const x = this.X(i % cols) + gap / 2, y = this.Y(Math.floor(i / cols)) + gap / 2
          if (round > 1.5) g.roundRect(x, y, cw - gap, ch - gap, round); else g.rect(x, y, cw - gap, ch - gap)
        }
        if (any) { g.fillStyle = s < 0 ? this.none : this.css[s]; g.fill() }
      }
      if (this.texts.length) {
        g.font = this.textFont; g.textAlign = 'center'; g.textBaseline = 'middle'
        for (let i = 0; i < n; i++) { const s = this.#step(this.v.at(i, k)); g.fillStyle = s < 0 ? theme.css('ink2') : this.ink[s]; g.fillText(this.texts[i], this.X((i % cols) + 0.5), this.Y(Math.floor(i / cols) + 0.5) + 0.5) }
      }
    }
    if (!this.env.small) this.#names(g)
    for (const [r, c] of this.lit) if (r >= 0 && r < rows && c >= 0 && c < cols) halo(this, (q) => q.roundRect(this.X(c), this.Y(r), cw, ch, Math.min(6, cw / 4)))
    const o = this.hover
    if (o) { g.strokeStyle = theme.css('ink1'); g.lineWidth = 1.5; g.beginPath(); g.roundRect(this.X(o.c), this.Y(o.r), cw, ch, Math.min(5, cw / 4)); g.stroke() }
    if (this.bar) this.#legend(g)
  }
  #image(g, k) { // many cells: one picture, a pixel each
    const { rows, cols, small } = this
    if (small.width !== cols || small.height !== rows || !this.pixels) { small.width = cols; small.height = rows; this.pixels = small.getContext('2d').createImageData(cols, rows) }
    const d = this.pixels.data
    for (let i = 0, o = 0; i < rows * cols; i++, o += 4) { const s = this.#step(this.v.at(i, k)); if (s < 0) { d[o + 3] = 0; continue } const c = this.rgb[s]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255 }
    small.getContext('2d').putImageData(this.pixels, 0, 0)
    g.imageSmoothingEnabled = false; g.drawImage(small, this.l, this.t, this.cw * cols, this.ch * rows); g.imageSmoothingEnabled = true
  }
  #names(g) {
    const { theme, rows, cols, rowWords, colWords, hover, nameX, nameY } = this, plain = theme.css('ink2'), strong = theme.css('ink1')
    g.font = this.nameFont; g.textBaseline = 'middle'; g.textAlign = 'right'
    if (rowWords) for (let r = 0; r < rows; r += this.every) { g.fillStyle = hover?.r === r ? strong : plain; const list = rowWords[r]; for (let j = 0; j < list.length; j++) g.fillText(list[j], this.l - 8, this.Y(r + 0.5) + (j - (list.length - 1) / 2) * (this.px + 2)) }
    if (colWords) for (let c = 0; c < cols; c += this.slant ? this.everyCol : 1) {
      g.fillStyle = hover?.c === c ? strong : plain
      if (this.slant) { g.save(); g.translate(this.X(c + 0.5) - 2, this.t - 7); g.rotate(-Math.PI / 4); g.textAlign = 'left'; g.fillText(colWords[c], 0, 0); g.restore() } else { g.textAlign = 'center'; g.fillText(colWords[c], this.X(c + 0.5), this.t - 11) }
    }
    g.fillStyle = plain
    if (nameX) { g.textAlign = 'center'; const half = this.wide(nameX, this.nameFont) / 2; g.fillText(nameX, clamp(this.X(cols / 2), half + 1, this.w - half - 1), 9) }
    if (nameY) { g.save(); g.translate(this.l - this.side + 8, this.Y(rows / 2)); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(nameY, 0, 0); g.restore() }
  }
  // What the colours mean, in numbers.
  #legend(g) {
    const { theme } = this, wide = 92, right = this.X(this.cols), y = Math.min(this.h - 15, this.Y(this.rows) + 14), hi = num(this.most, 2), lo = this.two ? num(-this.most, 2) : '0', font = this.nameFont
    const x = right - wide - this.wide(hi, font) - 8
    for (let i = 0; i < 46; i++) { g.fillStyle = this.css[Math.round((i / 45) * STEPS)]; g.fillRect(x + i * 2, y, 2.2, 8) }
    g.font = font; g.fillStyle = theme.css('ink2'); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(hi, x + wide + 8, y + 4.5); g.textAlign = 'right'; g.fillText(lo, x - 8, y + 4.5)
  }
  at(px, py) {
    if (!this.cw) return null
    const c = Math.floor((px - this.l) / this.cw), r = Math.floor((py - this.t) / this.ch), v = this.view
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return null
    const a = v.axes ?? {}
    return { key: { r, c }, x: this.X(c + 0.5), y: this.Y(r + 0.5), title: '', rows: [[a.y ?? 'Row', v.rowNames?.[r] ?? String(r + 1)], [a.x ?? 'Column', v.colNames?.[c] ?? String(c + 1)], ['Value', num(v.values?.[r * this.cols + c], 4)]] }
  }
}

export default {
  name: 'Matrix',
  make: (box, env) => new Matrix(box, env),
  high(w, room, view) { const { rows = 1, cols = 1 } = view ?? {}, cell = clamp((w * 0.84) / cols, 2, 60); return clamp(cell * rows * (cols < 5 ? 0.72 : 1) + (view?.colNames ? 50 : 10) + 36, 150, Math.max(room, 300)) },
  words(view) {
    const { rows = 0, cols = 0, values = NONE } = view ?? {}
    if (!(rows * cols > 0)) return 'No numbers yet.'
    let most = 0
    for (let i = 0; i < rows * cols; i++) if (Math.abs(values[i]) > Math.abs(values[most]) || !ok(values[most])) most = i
    const [lo, hi] = rangeOf(values), r = Math.floor(most / cols), c = most % cols, name = (list, i, what) => list?.[i] ?? `${what} ${i + 1}`
    return `A table of ${rows} rows and ${cols} columns with values from ${num(lo)} to ${num(hi)}. The strongest is ${num(values[most])} at ${name(view.rowNames, r, 'row')}, ${name(view.colNames, c, 'column')}.`
  },
  table(view) { const { rows = 0, cols = 0, values = NONE } = view ?? {}, n = Math.min(cols, 40); return { head: [view?.axes?.y ?? '', ...Array.from({ length: n }, (_, c) => view.colNames?.[c] ?? String(c + 1))], count: rows, row: (r) => [view.rowNames?.[r] ?? String(r + 1), ...Array.from({ length: n }, (_, c) => num(values[r * cols + c]))] } },
}
