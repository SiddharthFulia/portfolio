// plane: points in two columns, and what the model thinks of every place between them.
// view.only: the classes that are lifted out, as numbers. All others turn faint and lie below them.
import { label, num, plural } from '../fmt.js'
import { markFor, shapeOf, shapeOfTone } from '../marks.jsx'
import { mix, oneSided, toneOf, twoSided } from '../theme.js'
import { Axes, clamp, contour, ok, Pane, Poly, rangeOf, roomy, tag, TAU } from '../paint.js'
import { regions, trace } from './regions.js'

const NONE = [], BINS = 24, FAINT = 33
const className = (i, names, none) => (i < 0 ? none ?? names?.none ?? 'No class' : names?.classes?.[i] ?? `${names?.class ?? 'Class'} ${i + 1}`)
const sizeOf = (p) => Math.min(p?.x?.length ?? 0, p?.y?.length ?? 0)

class Plane extends Pane {
  constructor(box, env) {
    super(box, env)
    this.axes = new Axes()
    this.n = 0
    this.fx = this.fy = this.tx = this.ty = new Float64Array(0)
    this.fk = this.tk = new Int16Array(0)          // which mark each point has, before and after
    this.turned = new Int32Array(0); this.turns = 0 // the points that change their mark now
    this.marksSet = []                              // the ready pictures of the marks by number
    this.only = null; this.up = 0                   // the lifted classes, and how many points they have
    this.lines = []; this.marks = []; this.rings = []; this.links = null; this.lit = NONE
    this.field = null
    this.layer = document.createElement('canvas')
    this.small = document.createElement('canvas')
    this.size0 = null
  }

  to(view, k) {
    this.view = view ?? {}
    this.#range(k)
    if (this.axes.renamed(this.#names())) this.#place()
    this.#points(k)
    this.#field(k)
    const { lines, marks, rings, links, lit } = this.view
    // what was there and glides, what comes, and what goes
    const old = this.lines
    this.lines = (lines ?? NONE).map((l, i) => { const last = old[i], was = last && last.label === (l.label ?? '') ? last : null; return { poly: (was?.poly ?? new Poly()).to(l.points, k), tone: l.tone ?? 'main', dash: l.dash, label: l.label ?? '', wide: l.wide, rank: was?.rank } })
    this.marks = (marks ?? NONE).map((m, i) => { const was = this.marks[i]; return { fx: was ? was.fx + (was.x - was.fx) * k : m.x, fy: was ? was.fy + (was.y - was.fy) * k : m.y, x: m.x, y: m.y, label: label(m.label), tone: m.tone ?? toneOf(i), born: !was } })
    this.rings = (rings ?? NONE).map((r, i) => {
      const was = this.rings[i], at = (f) => (was ? was.from[f] + (was[f] - was.from[f]) * k : f === 'rx' || f === 'ry' ? r[f] * 0.6 : r[f])
      const angle = r.angle ?? 0, from = { x: at('x'), y: at('y'), rx: at('rx'), ry: at('ry'), angle: was ? at('angle') : angle }
      if (from.angle - angle > Math.PI / 2) from.angle -= Math.PI; else if (angle - from.angle > Math.PI / 2) from.angle += Math.PI
      return { x: r.x, y: r.y, rx: r.rx, ry: r.ry ?? r.rx, angle, tone: r.tone ?? toneOf(i), from }
    })
    this.#links(links, k)
    this.lit = lit ?? NONE
    this.#labels()
  }
  // Where the names of the marks stand when they have arrived: beside them, and not over each other.
  #labels() {
    if (!this.w || this.env.small) return
    const a = this.axes, t = a.to, sx = a.pw / (t[1] - t[0]), sy = a.ph / (t[3] - t[2]), font = this.font(this.w < 420 ? 12 : 12.5, 600), taken = []
    const spots = this.marks.map((m) => [a.left + (m.x - t[0]) * sx, a.top + a.ph - (m.y - t[2]) * sy])
    for (const [x, y] of spots) taken.push([x - 13, y - 13, x + 13, y + 13])
    const order = [...this.marks.keys()].sort((i, j) => (this.marks[j].tone === 'main') - (this.marks[i].tone === 'main')) // the one that is watched gets its name first
    for (const i of order) {
      const m = this.marks[i]
      m.side = null
      if (!m.label) continue
      const [x, y] = spots[i], w = this.wide(m.label, font) + 12, h = 21
      for (const [dx, dy] of [[17, -14], [-17 - w, -14], [17, 14], [-17 - w, 14], [-w / 2, -27], [-w / 2, 27]]) {
        const box = [x + dx, y + dy - h / 2, x + dx + w, y + dy + h / 2]
        if (box[0] < a.left + 2 || box[2] > a.left + a.pw - 2 || box[1] < a.top + 2 || box[3] > a.top + a.ph - 2 || taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue
        m.side = [dx, dy]; m.far = w; taken.push(box)
        break
      }
    }
  }

  // The plot shows the field where there is one; else all points, and it follows them only when they leave it or shrink in it.
  #range() {
    const { points, field, marks, box } = this.view, a = this.axes
    let x0, x1, y0, y1
    if (box) [x0, x1, y0, y1] = box.length === 4 ? box : [box.x0, box.x1, box.y0, box.y1]
    else if (field && field.x1 > field.x0 && field.y1 > field.y0) ({ x0, x1, y0, y1 } = field)
    else {
      if (this.size0 && this.size0.px === points?.x && this.size0.py === points?.y) return
      let [lx, hx] = rangeOf(points?.x), [ly, hy] = rangeOf(points?.y)
      if (!(hx >= lx)) { [lx, hx] = rangeOf((marks ?? NONE).map((m) => m.x)); [ly, hy] = rangeOf((marks ?? NONE).map((m) => m.y)) }
      if (!(hx >= lx) && this.view.lines?.length) { for (const l of this.view.lines) for (const p of l.points ?? NONE) { lx = Math.min(lx, p[0]); hx = Math.max(hx, p[0]); ly = Math.min(ly, p[1]); hy = Math.max(hy, p[1]) } }
      [x0, x1] = roomy([lx, hx]); [y0, y1] = roomy([ly, hy], 0.08)
      if (!a.fresh && hx >= lx) {
        const t = a.to, fits = (lo, hi, t0, t1) => lo >= t0 && hi <= t1 && hi - lo > (t1 - t0) * 0.55
        if (fits(lx, hx, t[0], t[1]) && fits(ly, hy, t[2], t[3])) { x0 = t[0]; x1 = t[1]; y0 = t[2]; y1 = t[3] }
      }
      this.size0 = { px: points?.x, py: points?.y }
    }
    if (![x0, x1, y0, y1].every(ok) || !(x1 > x0) || !(y1 > y0)) return
    this.want = [x0, x1, y0, y1]
    this.#equal()
  }
  // `equal`: one unit is as long upwards as sideways, the side with room shows more.
  #equal() {
    let [x0, x1, y0, y1] = this.want
    const a = this.axes
    if (this.view.equal && this.w && a.pw > 1) {
      const unit = Math.max((x1 - x0) / a.pw, (y1 - y0) / a.ph), dx = (unit * a.pw - (x1 - x0)) / 2, dy = (unit * a.ph - (y1 - y0)) / 2
      x0 -= dx; x1 += dx; y0 -= dy; y1 += dy
    }
    if (a.aim(x0, x1, y0, y1)) this.#place()
  }
  #names() { const own = this.view?.axes, n = this.env.names; return { x: own?.x ?? n?.x, y: own?.y ?? n?.y } }
  #place() {
    if (this.w) this.axes.place(this, { bare: this.env.small, names: this.#names() })
  }
  fit() {
    if (!this.w) return
    this.#place()
    if (this.view?.equal && this.want) { this.axes.fresh = true; this.#equal() }
    this.layer.width = this.canvas.width; this.layer.height = this.canvas.height
    this.lasting = false
    this.#sizes()
    this.#bins()
    this.#tint()
    this.#labels()
  }
  #sizes() {
    const area = this.axes.pw * this.axes.ph, most = this.env.small ? 3 : 5.4
    const fit = (n) => clamp(Math.sqrt(area / Math.max(1, n)) * 0.17, this.env.small ? 1.5 : 2.1, most)
    this.r = fit(this.n)
    this.rUp = this.only ? Math.min(this.r * 1.5, fit(this.up)) : this.r // fewer points have room for larger marks, and their shape is seen
    this.marksSet = []
  }

  // Marks of points: 0 … 31 classes, 32 for none, 33 for those that step back, 40 … a scale of values.
  #mark(kind) {
    let m = this.marksSet[kind]
    if (!m) {
      const { theme, dpr, r } = this
      if (kind >= 40) m = markFor(theme, { color: this.scale[kind - 40], shape: 0, r, dpr, rim: 0.8 })
      else if (kind === 32) m = markFor(theme, { color: 'quiet', shape: 6, r: r * 0.72, dpr, rim: 0.8 })
      else if (kind === FAINT) m = markFor(theme, { color: mix(theme.quiet, theme.ground, 0.55), shape: 0, r: r * 0.62, dpr, rim: 0 })
      else m = markFor(theme, { color: toneOf(kind), shape: shapeOf(kind), r: this.rUp, dpr, rim: r > 3 ? 1.25 : 0.8 })
      this.marksSet[kind] = m
    }
    return m
  }
  #points(k) {
    const p = this.view.points, n = sizeOf(p), again = n === this.n, was = this.was
    const same = again && was && was.x === p?.x && was.y === p?.y
    const sized = p?.size !== was?.size, only = this.view.only?.length ? this.view.only : null, lifts = String(only) !== String(this.only)
    if (!same) {
      if (again && n) for (let i = 0; i < n; i++) { this.fx[i] += (this.tx[i] - this.fx[i]) * k; this.fy[i] += (this.ty[i] - this.fy[i]) * k }
      else { this.fx = new Float64Array(n); this.fy = new Float64Array(n); this.tx = new Float64Array(n); this.ty = new Float64Array(n); this.fk = new Int16Array(n); this.tk = new Int16Array(n); this.turned = new Int32Array(n) }
      for (let i = 0; i < n; i++) { this.tx[i] = p.x[i]; this.ty[i] = p.y[i]; if (!again || !ok(this.fx[i] + this.fy[i])) { this.fx[i] = p.x[i]; this.fy[i] = p.y[i] } }
      this.still = !again || !n
    } else if (!this.still) { this.fx.set(this.tx); this.fy.set(this.ty); this.still = true }
    const recount = n !== this.n
    this.n = n
    if (lifts) { this.only = only; this.lasting = false }
    if (only && (lifts || was?.c !== p?.c)) { this.up = 0; for (let i = 0; i < n; i++) if (only.includes(p?.c?.[i])) this.up++ }
    if (recount || sized || lifts) { this.#sizes(); this.sizes = p?.size ? rangeOf(p.size) : null }
    if (!again || lifts || was?.c !== p?.c || was?.v !== p?.v) {
      this.turns = 0
      if (p?.v && !p.c) { const [lo, hi] = rangeOf(p.v); this.span = [lo, hi] } else this.span = null
      this.#bins()
      const [lo, hi] = this.span ?? NONE, two = lo < 0 && hi > 0, most = two ? Math.max(-lo, hi) : hi - lo
      for (let i = 0; i < n; i++) {
        let kind = 0
        if (p.c) { const c = p.c[i]; kind = only && !only.includes(c) ? FAINT : c >= 0 && ok(c) ? (c < 32 ? c | 0 : 24 + ((c | 0) % 8)) : 32 }
        else if (this.span) { const v = p.v[i]; kind = !ok(v) ? 32 : 40 + Math.round((two ? 0.5 + v / most / 2 : most > 0 ? (v - lo) / most : 0.5) * (BINS - 1)) }
        const old = again && !lifts ? this.tk[i] : kind // what is lifted out stands there at once
        this.fk[i] = old; this.tk[i] = kind
        if (old !== kind) this.turned[this.turns++] = i
      }
      this.lasting = false
    } else if (this.turns) { this.fk.set(this.tk); this.turns = 0; this.lasting = false }
    if (!same) this.lasting = false
    this.was = p ? { x: p.x, y: p.y, c: p.c, v: p.v, size: p.size } : null
  }
  #bins() {
    if (!this.span) return // points that turn from a value into a class still need the old colours
    const two = this.span[0] < 0 && this.span[1] > 0, { theme } = this
    const f = two ? twoSided(theme) : (v) => mix(mix(theme.cool, theme.ground, 0.62), theme.dark ? mix(theme.cool, [255, 255, 255], 0.45) : mix(theme.cool, [0, 0, 0], 0.35), v)
    this.scale = Array.from({ length: BINS }, (_, i) => f(two ? (i / (BINS - 1)) * 2 - 1 : i / (BINS - 1)))
    this.marksSet = this.marksSet.slice(0, 33)
  }
  #one(g, i, kind, x, y) {
    const m = this.#mark(kind)
    let q = m.half
    if (this.sizes) { const [lo, hi] = this.sizes, s = this.view.points.size?.[i]; q *= ok(s) ? 0.55 + 1.35 * Math.sqrt(hi > lo ? (s - lo) / (hi - lo) : 0.5) : 0.55 }
    g.drawImage(m.img, x - q, y - q, q * 2, q * 2)
  }

  // ── The field ──
  #field(k) {
    const f = this.view.field, was = this.field
    if (!f || !(f.w > 0 && f.h > 0) || !(f.c || f.v || f.p)) { this.field = null; return }
    if (was && was.data === f) { if (was.fresh) { was.fromTint.set(was.toTint); for (let c = 0; c < was.layers.length; c++) was.layers[c].from.set(was.layers[c].to); was.fresh = false } return }
    const n = f.w * f.h, fits = was && was.w === f.w && was.h === f.h
    const next = { data: f, w: f.w, h: f.h, x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, n, fresh: true, fromTint: fits ? was.fromTint : new Float32Array(n * 4), toTint: fits ? was.toTint : new Float32Array(n * 4), layers: [], k: 0, pixels: fits ? was.pixels : null }
    if (fits) for (let i = 0; i < n * 4; i++) was.fromTint[i] += (was.toTint[i] - was.fromTint[i]) * k
    // The borders: for classes one layer each (regions.js), for numbers the numbers themselves.
    if (f.c) {
      let most = 0, none = fits && !!was.none
      for (let i = 0; i < n; i++) if (f.c[i] >= 32) none = true; else if (f.c[i] > most) most = f.c[i]
      next.classes = Math.max(most + 1, fits && was.classes ? was.classes : 0); next.none = none; next.count = next.classes + (none ? 1 : 0)
      // Cells without a class are a region of their own.
      if (next.count > 1) next.layers = regions(none ? Uint8Array.from(f.c, (c) => (c < 32 ? c : next.classes)) : f.c, none ? null : f.p, f.w, f.h, next.count).map((to, c) => {
        const old = fits && was.count === next.count ? was.layers[c] : null, from = old ? old.from : to.slice()
        if (old) for (let i = 0; i < to.length; i++) from[i] += (old.to[i] - from[i]) * k
        return { from, to }
      })
      if (!this.win || this.win.length !== n) this.win = new Uint8Array(n)
    } else if (f.v) {
      const [lo, hi] = rangeOf(f.v)
      next.two = lo < 0 && hi > 0; next.lo = lo; next.hi = hi
      const old = fits && !was.classes ? was.layers[0] : null, to = wider(f.v, f.w, f.h), from = old ? old.from : to.slice()
      if (old) for (let i = 0; i < to.length; i++) from[i] += (old.to[i] - from[i]) * k
      next.layers.push({ from, to })
      // The heights of the lines hold as long as they lie well in the field. Where it has grown or shrunk, the old lines fade while the new ones come.
      const cut = old ? was.levels.reduce((n, l) => n + (l > lo && l < hi ? 1 : 0), 0) : 0, size = old ? (hi - lo) / (was.made || 1) : 0
      const keep = cut >= 5 && size < 1.35 && size > 0.6
      next.levels = keep ? was.levels : hi > lo ? Array.from({ length: 7 }, (_, i) => lo + ((i + 1) / 8) * (hi - lo)) : NONE
      next.made = keep ? was.made : hi - lo; next.past = keep || !old ? null : was.levels
    }
    this.field = next
    this.#tint()
    if (!fits) next.fromTint.set(next.toTint)
  }
  /** The colours of the field cell by cell, ready to be mixed (already multiplied by their strength). */
  #tint() {
    const F = this.field
    if (!F) return
    const { theme } = this, f = F.data, t = F.toTint, n = F.n, strong = theme.dark ? 0.36 : 0.3, weak = theme.dark ? 0.11 : 0.09
    const put = (i, c, a) => { t[i * 4] = c[0] * a; t[i * 4 + 1] = c[1] * a; t[i * 4 + 2] = c[2] * a; t[i * 4 + 3] = a }
    if (f.c) {
      const least = 1 / Math.max(2, F.classes), tone = Array.from({ length: 33 }, (_, i) => theme[toneOf(i)])
      for (let i = 0; i < n; i++) { const c = f.c[i], sure = f.p ? clamp((f.p[i] - least) / (1 - least), 0, 1) : 0.6; put(i, c < 32 ? tone[c] : theme.quiet, ok(sure) ? weak + (strong - weak) * sure : weak) }
    } else if (f.v) {
      const most = F.two ? Math.max(-F.lo, F.hi) : F.hi - F.lo
      for (let i = 0; i < n; i++) { const v = f.v[i], q = !ok(v) ? 0 : F.two ? v / most : most > 0 ? (v - F.lo) / most : 0.5; put(i, F.two && q > 0 ? theme.warm : theme.cool, ok(v) ? (F.two ? 0.03 + 0.42 * Math.abs(q) : 0.04 + 0.46 * q) : 0) }
    } else for (let i = 0; i < n; i++) put(i, theme.cool, ok(f.p[i]) ? 0.45 * clamp(f.p[i], 0, 1) : 0)
    if (this.small.width !== F.w || this.small.height !== F.h || !F.pixels) { this.small.width = F.w; this.small.height = F.h; F.pixels = this.small.getContext('2d').createImageData(F.w, F.h) }
  }
  #drawField(g, k) {
    const F = this.field, a = this.axes, d = F.pixels.data, { w, h, fromTint: p, toTint: t } = F
    for (let r = 0; r < h; r++) {
      let o = (h - 1 - r) * w * 4, i = r * w * 4                     // the lowest row of the data is the last of the picture
      for (let q = 0; q < w; q++, i += 4, o += 4) {
        const s = p[i + 3] + (t[i + 3] - p[i + 3]) * k
        if (s <= 0.002) { d[o + 3] = 0; continue }
        d[o] = (p[i] + (t[i] - p[i]) * k) / s; d[o + 1] = (p[i + 1] + (t[i + 1] - p[i + 1]) * k) / s; d[o + 2] = (p[i + 2] + (t[i + 2] - p[i + 2]) * k) / s; d[o + 3] = s * 255
      }
    }
    this.small.getContext('2d').putImageData(F.pixels, 0, 0)
    const x = a.X(F.x0), y = a.Y(F.y1), wide = (F.x1 - F.x0) * a.sx, high = (F.y1 - F.y0) * a.sy
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    g.drawImage(this.small, x, y, wide, high)
  }
  #drawBorders(g, k) {
    const F = this.field, a = this.axes, { theme } = this
    const dx = ((F.x1 - F.x0) * a.sx) / F.w, dy = -((F.y1 - F.y0) * a.sy) / F.h
    g.lineJoin = g.lineCap = 'round'
    if (F.levels) {
      const ox = a.X(F.x0) - dx / 2, oy = a.Y(F.y0) - dy / 2, w = F.w + 2, h = F.h + 2 // with one more cell all around
      const L = F.layers[0]
      g.lineWidth = 1
      for (const levels of [F.past, F.levels]) {
        const seen = 0.2 * (!F.past ? 1 : levels === F.past ? 1 - k : k)
        if (!levels || seen < 0.01) continue
        g.strokeStyle = theme.css('ink1', seen); g.beginPath()
        for (const level of levels) contour(g, L.from, L.to, k, w, h, level, ox, oy, dx, dy)
        g.stroke()
      }
      if (F.two) { g.strokeStyle = theme.css('ink1', 0.8); g.lineWidth = 1.75; g.beginPath(); contour(g, L.from, L.to, k, w, h, 0, ox, oy, dx, dy); g.stroke() }
      return
    }
    if (!F.layers.length) return
    g.beginPath()
    trace(g, F.layers, k, F.w, F.h, a.X(F.x0) + dx / 2, a.Y(F.y0) + dy / 2, dx, dy, this.win)
    g.strokeStyle = theme.css('ground', 0.7); g.lineWidth = 4; g.stroke()
    g.strokeStyle = theme.css('ink1', 0.82); g.lineWidth = 1.5; g.stroke()
  }

  #links(links, k) {
    const n = links?.length ?? 0, was = this.links
    if (!n) { this.links = null; return }
    if (was && was.data === links) { was.from.set(was.to); was.born = false; return }
    const to = new Float64Array(n * 4), from = new Float64Array(n * 4), fits = was && was.n === n, tones = new Map()
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) { to[i * 4 + j] = links[i][j]; from[i * 4 + j] = fits ? was.from[i * 4 + j] + (was.to[i * 4 + j] - was.from[i * 4 + j]) * k : links[i][j] }
      const t = links[i][4] ?? 'quiet'
      if (!tones.has(t)) tones.set(t, [])
      tones.get(t).push(i)
    }
    this.links = { data: links, n, from, to, born: !fits, tones: [...tones].map(([tone, list]) => ({ tone, list: Int32Array.from(list) })) }
  }

  draw(k) {
    this.k = k
    const g = this.clear(), a = this.axes, { theme } = this
    if (!this.w || !this.view) return
    a.go(k)
    a.draw(this, { ground: !this.field, lines: !this.field })
    a.clip(g)
    if (this.field) { this.#drawField(g, k); this.#drawBorders(g, k) }
    const L = this.links
    if (L) {
      g.lineWidth = L.n > 400 ? 0.75 : 1.25; g.lineCap = 'butt'
      const strength = (L.n > 400 ? 0.3 : 0.6) * (L.born ? k : 1)
      for (const { tone, list } of L.tones) {
        g.strokeStyle = theme.css(tone, strength); g.beginPath()
        for (let q = 0; q < list.length; q++) { const i = list[q] * 4; g.moveTo(a.X(L.from[i] + (L.to[i] - L.from[i]) * k), a.Y(L.from[i + 1] + (L.to[i + 1] - L.from[i + 1]) * k)); g.lineTo(a.X(L.from[i + 2] + (L.to[i + 2] - L.from[i + 2]) * k), a.Y(L.from[i + 3] + (L.to[i + 3] - L.from[i + 3]) * k)) }
        g.stroke()
      }
    }
    for (const r of this.rings) {
      const f = r.from, x = a.X(f.x + (r.x - f.x) * k), y = a.Y(f.y + (r.y - f.y) * k), rx = f.rx + (r.rx - f.rx) * k, ry = f.ry + (r.ry - f.ry) * k, t = f.angle + (r.angle - f.angle) * k
      if (!ok(x + y + rx + ry)) continue
      // An ellipse in the units of the data; the two axes of the plot may have other lengths.
      const c = Math.cos(t), s = Math.sin(t)
      g.save(); g.transform(a.sx * c * rx, -a.sy * s * rx, -a.sx * s * ry, -a.sy * c * ry, x, y); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.restore()
      g.fillStyle = theme.css(r.tone, 0.1); g.fill(); g.strokeStyle = theme.css(r.tone, 0.9); g.lineWidth = 1.75; g.stroke()
    }
    g.restore(); a.clip(g, this.r + 2)
    this.#drawPoints(g, k)
    if (this.lit.length) {
      // A few rings are strong, a whole group of them is fine: many strong ones would cover the colours they point at.
      const many = clamp((this.lit.length - 24) / 60, 0, 1)
      g.strokeStyle = theme.css('ink1', 1 - 0.5 * many); g.lineWidth = 1.75 - 0.75 * many; g.beginPath()
      const q = this.r + 3 - many + 3 * (1 - k)
      for (let j = 0; j < this.lit.length && j < 400; j++) { const i = this.lit[j]; if (!(i < this.n)) continue; const x = this.#px(i, k), y = this.#py(i, k); if (ok(x + y)) { g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU) } }
      g.stroke()
    }
    g.restore(); a.clip(g)
    g.lineJoin = 'round'
    for (const l of this.lines) {
      if (!l.poly.n) continue
      g.globalAlpha = l.poly.born ? k : 1
      g.lineCap = l.dash ? 'butt' : 'round'
      g.setLineDash(l.dash ? DASH : NONE)
      g.beginPath(); l.poly.trace(g, a, k)
      const wide = l.wide ?? (l.dash ? 1.75 : l.tone === 'quiet' && !l.label ? 1.25 : 2.5) // quiet lines without a name are the background of the others
      g.strokeStyle = theme.css('ground', 0.75); g.lineWidth = wide + 2.5; if (!l.dash) g.stroke()
      g.strokeStyle = theme.css(l.tone); g.lineWidth = wide; g.stroke()
    }
    g.setLineDash(NONE); g.globalAlpha = 1
    g.restore(); a.clip(g, 14)
    const named = this.env.small ? 0 : this.#lineNames(k)
    for (const m of this.marks) this.#drawMark(g, m, k, named)
    if (this.hover) this.#drawHover(g, k)
    for (let i = 0; i < named; i++) tag(this, this.ends[i].line.label, this.ends[i].x, this.ends[i].y)
    g.restore()
  }
  #px(i, k) { return this.axes.X(this.fx[i] + (this.tx[i] - this.fx[i]) * k) }
  #py(i, k) { return this.axes.Y(this.fy[i] + (this.ty[i] - this.fy[i]) * k) }
  #drawPoints(g, k) {
    const n = this.n
    if (!n) return
    if (!this.still || this.axes.moving) {
      for (const below of this.only ? [true, false] : [null]) for (let i = 0; i < n; i++) {
        const x = this.#px(i, k), y = this.#py(i, k)
        if (!ok(x + y) || (below !== null && (this.tk[i] === FAINT) !== below)) continue
        if (this.fk[i] === this.tk[i]) this.#one(g, i, this.tk[i], x, y)
        else { g.globalAlpha = 1 - k; this.#one(g, i, this.fk[i], x, y); g.globalAlpha = k; this.#one(g, i, this.tk[i], x, y); g.globalAlpha = 1 }
      }
      this.lasting = false
      return
    }
    // Points that stand still are painted once into a layer of their own; only those that change are drawn again.
    if (!this.lasting) {
      const l = this.layer.getContext('2d'), { dpr } = this
      l.setTransform(dpr, 0, 0, dpr, 0, 0); l.clearRect(0, 0, this.w, this.h)
      for (const below of this.only ? [true, false] : [null]) for (let i = 0, t = 0; i < n; i++) {
        if (t < this.turns && this.turned[t] === i) { t++; continue }
        const x = this.#px(i, 1), y = this.#py(i, 1)
        if (ok(x + y) && (below === null || (this.tk[i] === FAINT) === below)) this.#one(l, i, this.tk[i], x, y)
      }
      this.lasting = true
    }
    g.drawImage(this.layer, 0, 0, this.w, this.h)
    for (let pass = 0; pass < 2; pass++) {
      g.globalAlpha = pass ? k : 1 - k
      if (g.globalAlpha > 0.01) for (let t = 0; t < this.turns; t++) { const i = this.turned[t], x = this.#px(i, k), y = this.#py(i, k); if (ok(x + y)) this.#one(g, i, pass ? this.tk[i] : this.fk[i], x, y) }
    }
    g.globalAlpha = 1
  }
  #drawMark(g, m, k, named) {
    const { theme, dpr } = this, x = this.axes.X(m.fx + (m.x - m.fx) * k), y = this.axes.Y(m.fy + (m.y - m.fy) * k), little = this.env.small
    if (!ok(x + y)) return
    if (!m.born && k < 1 && !little) { const ox = this.axes.X(m.fx), oy = this.axes.Y(m.fy); g.strokeStyle = theme.css(m.tone, 0.7 * (1 - k)); g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke() }
    const r = little ? 4 : this.w < 420 ? 7 : 8, pic = markFor(theme, { color: m.tone, shape: shapeOfTone(m.tone), r, dpr, rim: little ? 1.25 : 3 }), q = pic.half * (m.born ? 0.4 + 0.6 * k : 1)
    g.drawImage(pic.img, x - q, y - q, q * 2, q * 2)
    if (little) return
    g.strokeStyle = theme.css('ink1', 0.95); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 12.5 * (m.born ? 0.5 + 0.5 * k : 1), 0, TAU); g.stroke()
    if (!m.side) return
    const l = x + m.side[0], at = y + m.side[1] // the name of a line goes first: the one of a mark waits until its place is free
    for (let i = 0; i < named; i++) { const e = this.ends[i]; if (l < e.x + e.w && e.x < l + m.far && Math.abs(e.y - at) < 21) return }
    tag(this, m.label, l, at, TAG)
  }
  /** Where the name of a line stands: above its last point that is inside, or where it crosses when both ends are outside. */
  #lineEnd(l, k, out) {
    const a = this.axes, p = l.poly
    for (let i = Math.floor(p.upTo(k)); i >= 0; i--) {
      const x = a.X(p.nowX(i, k)), y = a.Y(p.nowY(i, k))
      if (a.holds(x, y, 1)) { out.x = x > a.left + a.pw * 0.3 ? x - 6 - out.w : x - 6; out.y = y - 14; return true }
    }
    if (p.n !== 2) return false
    const x = a.left + a.pw * 0.78, x0 = p.nowX(0, k), x1 = p.nowX(1, k), y = a.Y(p.nowY(0, k) + (p.nowY(1, k) - p.nowY(0, k)) * ((a.backX(x) - x0) / (x1 - x0)))
    out.x = x - out.w / 2; out.y = y - 14
    return ok(y) && a.holds(x, y)
  }
  /** Places for the names of all lines, and how many there are. Where two would lie on each other the lower one moves down, and they change places only when it is clear. */
  #lineNames(k) {
    const a = this.axes, list = this.ends ??= [], font = this.font(12.5, 500), top = a.top + 13, low = a.top + a.ph - 13
    let n = 0
    for (const l of this.lines) {
      if (!l.label || !l.poly.n) continue
      const e = list[n] ??= { x: 0, y: 0, w: 0, key: 0, line: null }
      e.w = this.wide(label(l.label), font) + 12
      if (!this.#lineEnd(l, k, e)) continue
      e.x = clamp(e.x, a.left + 2, Math.max(a.left + 2, a.left + a.pw - e.w - 2)); e.y = clamp(e.y, top, low); e.line = l; e.key = e.y + (l.rank ?? n) * 12
      for (let i = n++; i > 0 && list[i - 1].key > list[i].key; i--) { const other = list[i]; list[i] = list[i - 1]; list[i - 1] = other }
    }
    const meet = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w
    for (let i = 0; i < n; i++) { list[i].line.rank = i; for (let j = 0; j < i; j++) if (meet(list[i], list[j])) list[i].y = Math.max(list[i].y, list[j].y + 22) }
    for (let i = n - 1, floor = low; i >= 0; i--) { list[i].y = Math.min(list[i].y, floor); for (let j = i + 1; j < n; j++) if (meet(list[i], list[j])) list[i].y = Math.min(list[i].y, list[j].y - 22) }
    return n
  }
  #drawHover(g, k) {
    const { theme } = this, h = this.hover, x = h.mark ? this.axes.X(h.mark.x) : this.#px(h.i, k), y = h.mark ? this.axes.Y(h.mark.y) : this.#py(h.i, k)
    g.strokeStyle = theme.css('ground'); g.lineWidth = 5; g.beginPath(); g.arc(x, y, h.mark ? 15 : this.r + 4, 0, TAU); g.stroke()
    g.strokeStyle = theme.css('main'); g.lineWidth = 2; g.stroke()
  }

  at(px, py, reach) {
    const a = this.axes, { view, env } = this
    if (!view || !this.sx0()) return null
    const nx = a.nameX || view.axes?.x || 'x', ny = a.nameY || view.axes?.y || 'y'
    for (const m of this.marks) { const x = a.X(m.x), y = a.Y(m.y); if (Math.hypot(x - px, y - py) < 16) return { key: { mark: m }, x, y, title: m.label || 'Mark', tone: m.tone, rows: [[nx, num(m.x)], [ny, num(m.y)]] } }
    let best = reach * reach, hit = -1
    for (let i = 0; i < this.n; i++) { const dx = this.#px(i, this.k) - px, dy = this.#py(i, this.k) - py, d = dx * dx + dy * dy; if (d < best) { best = d; hit = i } }
    if (hit < 0) return null
    const p = view.points, rows = [[nx, num(p.x[hit])], [ny, num(p.y[hit])]]
    if (p.v) rows.push([env.names?.v ?? 'Value', num(p.v[hit])])
    if (p.size) rows.push([env.names?.size ?? 'Weight', num(p.size[hit])])
    return { key: { i: hit }, x: this.#px(hit, this.k), y: this.#py(hit, this.k), title: p.c ? className(p.c[hit], env.names, this.view.none) : `Point ${hit + 1}`, mark: p.c ? p.c[hit] : undefined, rows: p.c ? [['Point', `${hit + 1}`], ...rows] : rows }
  }
  sx0() { return this.w > 0 && ok(this.axes.sx) }
}

/** With one more cell all around, where the numbers go on as they came, so that the lines run to the very edge. */
function wider(a, w, h) {
  const W = w + 2, out = new Float32Array(W * (h + 2)), on = (u, v) => (ok(2 * u - v) ? 2 * u - v : u)
  for (let r = 0; r < h; r++) {
    const o = (r + 1) * W + 1, i = r * w
    for (let q = 0; q < w; q++) out[o + q] = a[i + q]
    out[o - 1] = on(a[i], a[i + Math.min(1, w - 1)]); out[o + w] = on(a[i + w - 1], a[i + Math.max(0, w - 2)])
  }
  for (let q = 0; q < W; q++) { out[q] = on(out[W + q], out[Math.min(2, h) * W + q]); out[(h + 1) * W + q] = on(out[h * W + q], out[Math.max(1, h - 1) * W + q]) }
  return out
}
const DASH = [6, 5], TAG = { strong: true }

export default {
  name: 'Points',
  make: (box, env) => new Plane(box, env),
  high: (w, room) => clamp(w * (w < 480 ? 0.9 : 0.68), 240, room),
  legend(view, names) {
    const c = view?.points?.c, list = []
    if (c) {
      const seen = new Uint8Array(33)
      for (let i = 0; i < c.length; i++) seen[c[i] >= 0 && c[i] < 32 ? c[i] : 32] = 1
      const top = seen.lastIndexOf(1, 31)
      if (top >= 0 && (top > 0 || names?.classes)) for (let i = 0; i <= top && i < 12; i++) if (seen[i]) list.push({ i, text: className(i, names, view?.none) })
      const none = view.none ?? names?.none // rows that have no class: the page says what that means (not seen yet, noise), or they stand there without an entry
      if (seen[32] && none) list.push({ tone: 'quiet', text: none })
    }
    const done = new Set()
    for (const l of view?.lines ?? NONE) { const key = `${l.tone ?? 'main'}${l.dash ? 1 : 0}`; if (l.label && !done.has(key)) { done.add(key); list.push({ tone: l.tone ?? 'main', line: true, dash: !!l.dash, text: l.label }) } }
    return list
  },
  words(view, names) {
    const n = sizeOf(view?.points), x = view?.axes?.x ?? names?.x, y = view?.axes?.y ?? names?.y, out = [`${n ? plural(n, 'point') : 'No points'}${x ? `, ${x} across and ${y ?? 'y'} up` : ''}.`]
    if (view?.points?.c) { const count = new Map(); for (let i = 0; i < n; i++) { const c = view.points.c[i]; count.set(c, (count.get(c) ?? 0) + 1) } out.push(`${[...count].sort((a, b) => a[0] - b[0]).slice(0, 12).map(([c, m]) => `${className(c, names, view?.none)}: ${m}`).join(', ')}.`) }
    if (view?.marks?.length) out.push(`${view.marks.slice(0, 12).map((m, i) => `${m.label || `Mark ${i + 1}`} at ${num(m.x)}, ${num(m.y)}`).join('. ')}.`)
    if (view?.field?.c) { const f = view.field, count = new Map(); for (const c of f.c) count.set(c, (count.get(c) ?? 0) + 1); out.push(`Of the area, ${[...count].sort((a, b) => a[0] - b[0]).slice(0, 12).map(([c, m]) => `${Math.round((m / f.c.length) * 100)} percent go to ${className(c, names, view?.none)}`).join(', ')}.`) }
    return out.join(' ')
  },
  table(view, names) {
    const p = view?.points, n = sizeOf(p), x = view?.axes?.x ?? names?.x ?? 'x', y = view?.axes?.y ?? names?.y ?? 'y', marks = view?.marks ?? NONE
    return {
      head: ['Point', x, y, ...(p?.c ? [names?.class ?? 'Class'] : []), ...(p?.v ? [names?.v ?? 'Value'] : [])],
      count: marks.length + n,
      row: (i) => { if (i < marks.length) { const m = marks[i]; return [m.label || 'Mark', num(m.x), num(m.y), ...(p?.c ? [''] : []), ...(p?.v ? [''] : [])] } const j = i - marks.length; return [String(j + 1), num(p.x[j]), num(p.y[j]), ...(p.c ? [className(p.c[j], names, view?.none)] : []), ...(p.v ? [num(p.v[j])] : [])] },
    }
  },
}

