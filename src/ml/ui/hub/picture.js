// Draws what the small network of learner.js says: the field of its answers, the lines
// of equal chance in it, and the points it learns from. Plain canvas, no React.
//
//   const p = new Picture(canvas, { cell: 9 })
//   p.size(width, height, view, clear)   view: { x0, x1, y0, y1 }, y1 is up. clear: px on the left where words stand, no line goes there
//   p.setPoints(points) p.setField(field, w, h) p.paint(colours) p.on(true) p.end()
const LEVELS = [1, 2.2, 3.8, 6, 9, 13, 18].flatMap((z) => [-z, z])
const rgb = (text) => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  c.fillStyle = text; c.fillRect(0, 0, 1, 1)
  return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3)
}

export class Picture {
  #c; #ctx; #small; #field; #want; #w = 0; #h = 0; #points = []; #born = []; #clock = 0; #seen = true; #dots = []; #rings = []; #still; #settled = 0
  constructor(canvas, { still = false } = {}) {
    this.#c = canvas; this.#ctx = canvas.getContext('2d'); this.#small = document.createElement('canvas'); this.#still = still
  }
  size(width, height, view, clear = 0) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = width; this.h = height; this.dpr = dpr; this.view = view; this.clear = clear
    this.#c.width = Math.round(width * dpr); this.#c.height = Math.round(height * dpr)
    this.#wake()
  }
  /** The colours, read from the page: call again when the theme changes. */
  paint(el) {
    const s = getComputedStyle(el), read = (name) => s.getPropertyValue(name).trim()
    this.dark = document.documentElement.getAttribute('data-theme') !== 'light'
    this.tones = [rgb(read('--ml-a') || '#37a9e0'), rgb(read('--ml-b') || '#ef6a5c')]
    this.ink = `${read('--ink-1-c')}`; this.ground = `${read('--bg-c')}`
    this.#dots = this.tones.map((t) => this.#dot(t))
    this.#wake()
  }
  // a point as a small pearl: light from above, a thin rim in the colour of the ground
  #dot([r, g, b]) {
    const c = document.createElement('canvas'), k = 3, R = 9 * k, x = c.getContext('2d')
    c.width = c.height = R * 2
    const light = this.dark ? 0.62 : 0.5, mix = (v, to, t) => Math.round(v + (to - v) * t)
    x.beginPath(); x.arc(R, R, 6.4 * k, 0, 7); x.fillStyle = `rgb(${this.ground} / 0.9)`; x.fill()
    const shade = x.createRadialGradient(R - 1.6 * k, R - 2 * k, 0.4 * k, R, R, 5.2 * k)
    shade.addColorStop(0, `rgb(${mix(r, 255, light)} ${mix(g, 255, light)} ${mix(b, 255, light)})`)
    shade.addColorStop(0.55, `rgb(${r} ${g} ${b})`)
    shade.addColorStop(1, `rgb(${mix(r, 0, 0.22)} ${mix(g, 0, 0.22)} ${mix(b, 0, 0.22)})`)
    x.beginPath(); x.arc(R, R, 5 * k, 0, 7); x.fillStyle = shade; x.fill()
    return c
  }
  setPoints(points) {
    const now = performance.now(), old = this.#points.length <= points.length && this.#points.length > 0 && points[0] === undefined ? 0 : this.#kept(points)
    this.#born = points.map((_, i) => (i < old ? this.#born[i] : now + (this.#still ? -1e4 : old ? (i - old) * 30 : 120 + Math.random() * 700)))
    if (old && points.length > old) this.#rings.push({ x: points[old][0], y: points[old][1], at: now })
    this.#points = points; this.#wake()
  }
  #kept(points) { let i = 0; while (i < this.#points.length && i < points.length && this.#points[i][0] === points[i][0] && this.#points[i][1] === points[i][1]) i++; return i === this.#points.length ? i : 0 }
  setField(field, w, h) {
    if (!this.#field || this.#w !== w || this.#h !== h || this.#still) this.#field = this.#still ? field.slice() : this.#field?.length === field.length ? this.#field : new Float32Array(w * h)
    this.#w = w; this.#h = h; this.#want = field; this.#settled = 0; this.#wake()
  }
  /** What the network says at a place of the picture: above 0 is class 1. */
  at(x, y) {
    if (!this.#want) return 0
    const c = Math.floor((x / this.w) * this.#w), r = Math.floor((1 - y / this.h) * this.#h)
    return this.#want[Math.min(this.#h - 1, Math.max(0, r)) * this.#w + Math.min(this.#w - 1, Math.max(0, c))]
  }
  on(seen) { this.#seen = seen; if (seen) this.#wake() }
  end() { cancelAnimationFrame(this.#clock); this.#clock = 0; this.#seen = false }
  #wake() { if (!this.#clock && this.#seen) this.#clock = requestAnimationFrame(this.#draw) }

  #draw = (now) => {
    this.#clock = 0
    if (!this.w || !this.tones) return
    const ctx = this.#ctx, { w, h, dpr, view } = this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h)
    let moving = false
    if (this.#want) {
      const f = this.#field, t = this.#want, k = this.#still ? 1 : 0.16
      let far = 0
      for (let i = 0; i < f.length; i++) { const d = t[i] - f[i]; f[i] += d * k; if (d > far) far = d; else if (-d > far) far = -d }
      moving = far > 0.01
      this.#paintField(); this.#paintLines()
    }
    const X = (x) => ((x - view.x0) / (view.x1 - view.x0)) * w, Y = (y) => h - ((y - view.y0) / (view.y1 - view.y0)) * h
    for (let i = 0; i < this.#points.length; i++) {
      const [x, y, c] = this.#points[i], age = (now - this.#born[i]) / 420
      if (age <= 0) { moving = true; continue }
      const size = age >= 1 ? 1 : 1 - (1 - age) ** 3
      if (age < 1) moving = true
      const r = 9 * size
      ctx.globalAlpha = Math.min(1, age * 2); ctx.drawImage(this.#dots[c], X(x) - r, Y(y) - r, r * 2, r * 2)
    }
    this.#rings = this.#rings.filter((g) => now - g.at < 900)
    for (const g of this.#rings) {
      const t = (now - g.at) / 900, e = 1 - (1 - t) ** 3
      ctx.globalAlpha = (1 - t) * 0.7; ctx.strokeStyle = `rgb(${this.ink})`; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(X(g.x), Y(g.y), 14 + e * 46, 0, 7); ctx.stroke(); moving = true
    }
    ctx.globalAlpha = 1
    if (moving && this.#seen) this.#clock = requestAnimationFrame(this.#draw)
  }
  #paintField() {
    const w = this.#w, h = this.#h, s = this.#small, f = this.#field
    if (s.width !== w || s.height !== h) { s.width = w; s.height = h }
    const x = s.getContext('2d'), img = x.createImageData(w, h), d = img.data, most = this.dark ? 0.84 : 0.66, [A, B] = this.tones
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const z = f[(h - 1 - r) * w + c], a = Math.abs(z), t = a / (a + 6), i = (r * w + c) * 4, [R, G, L] = z > 0 ? B : A
      d[i] = R; d[i + 1] = G; d[i + 2] = L; d[i + 3] = 255 * most * t
    }
    x.putImageData(img, 0, 0)
    this.#ctx.imageSmoothingEnabled = true; this.#ctx.imageSmoothingQuality = 'high'
    this.#ctx.drawImage(s, 0, 0, this.w, this.h)
  }
  #paintLines() {
    const ctx = this.#ctx, [A, B] = this.tones
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (const z of LEVELS) { ctx.strokeStyle = this.#fading((z > 0 ? B : A).join(' '), (this.dark ? 0.5 : 0.6) * (1 - Math.abs(z) / 24)); ctx.lineWidth = 1; this.#trace(z) }
    ctx.strokeStyle = this.#fading(this.ink, 0.92); ctx.lineWidth = 2; this.#trace(0)
  }
  // a line comes out of nothing beside the words and never runs through them
  #fading(colour, most) {
    if (!this.clear) return `rgb(${colour} / ${most})`
    const g = this.#ctx.createLinearGradient(this.clear, 0, this.clear + 120, 0)
    g.addColorStop(0, `rgb(${colour} / 0)`); g.addColorStop(1, `rgb(${colour} / ${most})`)
    return g
  }
  // marching squares between the middles of the cells
  #trace(level) {
    const w = this.#w, h = this.#h, f = this.#field, ctx = this.#ctx, sx = this.w / w, sy = this.h / h
    const px = (c) => (c + 0.5) * sx, py = (r) => this.h - (r + 0.5) * sy
    ctx.beginPath()
    for (let r = 0; r < h - 1; r++) for (let c = 0; c < w - 1; c++) {
      const i = r * w + c, a = f[i], b = f[i + 1], e = f[i + w + 1], d = f[i + w]
      const k = (a > level) | ((b > level) << 1) | ((e > level) << 2) | ((d > level) << 3)
      if (k === 0 || k === 15) continue
      const S = [px(c + (level - a) / (b - a)), py(r)], E = [px(c + 1), py(r + (level - b) / (e - b))], N = [px(c + (level - d) / (e - d)), py(r + 1)], W = [px(c), py(r + (level - a) / (d - a))]
      const go = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]) }
      if (k === 1 || k === 14) go(W, S); else if (k === 2 || k === 13) go(S, E); else if (k === 3 || k === 12) go(W, E); else if (k === 4 || k === 11) go(E, N)
      else if (k === 6 || k === 9) go(S, N); else if (k === 7 || k === 8) go(W, N); else if (k === 5) { go(W, N); go(S, E) } else { go(W, S); go(E, N) }
    }
    ctx.stroke()
  }
}
