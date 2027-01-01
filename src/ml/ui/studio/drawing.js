// The drawing of the empty studio: rows of a real table become points, and the model finds the border between them, the curve
// through them, or the groups. Everything in it is worked out from the rows of the sample; it plays once and then stands still.
import { loadSet } from '../../data/index.js'
import { num } from '../../stage/fmt.js'
import { markFor, shapeOf } from '../../stage/marks.jsx'
import { toneOf } from '../../stage/theme.js'
import { tellingPair } from './facts.js'

const POINTS = 240, ROWS = 12, GRID = [216, 162]
const made = new Map()
const out3 = (t) => 1 - (1 - t) ** 3, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

const plain = (name) => String(name).replace(/\s*\([^)]*\)$/, '') // without its unit

/** What the drawing needs of a sample: some of its rows, points between 0 and 1, and the field or the curve over them. */
export function previewOf(id, task) {
  if (!made.has(id)) made.set(id, loadSet(id).then((data) => build(data, task)).catch((e) => { made.delete(id); throw e }))
  return made.get(id)
}
function build(data, task) {
  const { X, y, n, d, classes, names, target } = data, flat = !classes && d < 3
  const [a, b] = flat ? [0, -1] : tellingPair(data), step = Math.max(1, n / POINTS), count = Math.min(n, POINTS), known = !!classes
  const order = Int32Array.from({ length: count }, (_, i) => Math.floor(((i * 97) % count) * step)) // neighbours in the table are not neighbours here
  const raw = [Float64Array.from(order, (i) => X[i * d + a]), Float64Array.from(order, (i) => (b < 0 ? y[i] : X[i * d + b]))]
  const [x, up] = raw.map((list) => { let low = Infinity, high = -Infinity; for (const v of list) { if (v < low) low = v; if (v > high) high = v } const wide = high - low || 1; return Float32Array.from(list, (v) => 0.05 + (0.9 * (v - low)) / wide) })
  const c = known ? Uint8Array.from(order, (i) => y[i]) : null, tone = known ? null : Float32Array.from(order, (i) => y?.[i] ?? 0)
  const columns = [...new Set([a, b < 0 ? 0 : b, 0, 1, 2])].filter((j) => j < d).slice(0, 2)
  const rows = Array.from({ length: Math.min(ROWS, count) }, (_, i) => ({ cells: columns.map((j) => num(X[order[i] * d + j], 3)), last: known ? String(classes[y[order[i]]]) : num(y?.[order[i]], 3) }))
  const out = { task, x, up, c, tone, rows, heads: [...columns.map((j) => plain(names[j])), target?.name ?? ''], across: plain(names[a]), upward: b < 0 ? target?.name : plain(names[b]), field: null, curve: null }
  if (known) out.field = fieldOf(x, up, c, classes.length)
  else if (b < 0) out.curve = curveOf(x, up)
  return out
}
// every place belongs to the class whose points weigh most around it
function fieldOf(x, y, c, k) {
  const [w, h] = GRID, who = new Uint8Array(w * h), sure = new Float32Array(w * h), sum = new Float64Array(k), soft = 1 / (2 * 0.06 ** 2)
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
    const u = i / (w - 1), v = 1 - j / (h - 1)
    sum.fill(1e-9)
    let all = k * 1e-9, best = 0
    for (let q = 0; q < x.length; q++) { const e = ((x[q] - u) ** 2 + (y[q] - v) ** 2) * soft; if (e < 14) { const g = Math.exp(-e); sum[c[q]] += g; all += g } }
    for (let q = 1; q < k; q++) if (sum[q] > sum[best]) best = q
    if (all < 1e-5) { let near = Infinity; for (let q = 0; q < x.length; q++) { const e = (x[q] - u) ** 2 + (y[q] - v) ** 2; if (e < near) { near = e; best = c[q] } } }
    who[p] = best; sure[p] = all < 1e-5 ? 0.6 : (sum[best] / all - 1 / k) / (1 - 1 / k)
  }
  return { w, h, who, sure }
}
function curveOf(x, y) {
  return Array.from({ length: 90 }, (_, i) => {
    const u = 0.05 + (0.9 * i) / 89
    let s = 0, all = 0
    for (let q = 0; q < x.length; q++) { const g = Math.exp(-((x[q] - u) ** 2) / (2 * 0.045 ** 2)); s += g * y[q]; all += g }
    return [u, s / (all || 1)]
  })
}

export class Living {
  #g; #canvas; #now = null; #old = null; #from = 0; #long = 2800; #beat = 0; #on = true; #theme = null; #box = [0, 0]; #cloth = null; #still
  constructor(canvas, { still }) { this.#canvas = canvas; this.#g = canvas.getContext('2d'); this.#still = still }
  paint(theme) { this.#theme = theme; this.#cloth = null; this.#draw(performance.now()) }
  size(w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.#box = [w, h]; this.#canvas.width = Math.round(w * dpr); this.#canvas.height = Math.round(h * dpr)
    this.#g.setTransform(dpr, 0, 0, dpr, 0, 0); this.#draw(performance.now())
  }
  show(preview) {
    if (this.#now === preview) return
    this.#long = this.#now ? 1700 : 2800
    this.#old = this.#now; this.#now = preview; this.#cloth = null; this.#from = performance.now(); this.#go()
  }
  on(yes) { this.#on = yes; if (yes) this.#go() }
  end() { cancelAnimationFrame(this.#beat); this.#beat = 0; this.#on = false }
  #go() { if (!this.#beat && this.#on) this.#beat = requestAnimationFrame((t) => { this.#beat = 0; this.#draw(t); if (this.#now && t - this.#from < this.#long && !this.#still) this.#go() }) }

  #weave(field) { // the regions as one small picture, drawn large and soft
    if (this.#cloth) return this.#cloth
    const img = document.createElement('canvas'), { w, h, who, sure } = field
    img.width = w; img.height = h
    const g = img.getContext('2d'), px = g.createImageData(w, h), dark = this.#theme.dark
    for (let p = 0; p < w * h; p++) {
      const c = this.#theme[toneOf(who[p])], i = p % w, edge = (i + 1 < w && who[p + 1] !== who[p]) || (p + w < w * h && who[p + w] !== who[p])
      px.data[4 * p] = c[0]; px.data[4 * p + 1] = c[1]; px.data[4 * p + 2] = c[2]; px.data[4 * p + 3] = edge ? 210 : (dark ? 26 : 20) + sure[p] * (dark ? 46 : 38)
    }
    g.putImageData(px, 0, 0)
    return (this.#cloth = img)
  }
  #draw(time) {
    const g = this.#g, [W, H] = this.#box, T = this.#theme, s = this.#now
    if (!T || !W) return
    g.clearRect(0, 0, W, H)
    if (!s) return
    const t = this.#still ? 1 : clamp((time - this.#from) / this.#long), fresh = this.#old && !this.#still ? clamp(t * 5) : 1
    const narrow = W < 400, shown = Math.min(narrow ? 2 : 3, s.heads.length), dpr = this.#canvas.width / W
    const tw = Math.min(W * (narrow ? 0.4 : 0.46), 280), px = tw + (narrow ? 14 : 26), py = 24, pw = W - px - 2, ph = H - py - 24
    const line = Math.min(26, (H - 8) / (ROWS + 1)), count = Math.min(s.rows.length, Math.floor((H - 8) / line) - 1), last = tw * (narrow ? 0.5 : 0.3), part = (tw - last) / Math.max(1, shown - 1), col = (j) => (j < shown - 1 ? j * part : tw - last)
    const X = (v) => px + v * pw, Y = (v) => py + (1 - v) * ph
    g.globalAlpha = fresh

    // the plane
    const late = clamp((t - 0.64) / 0.36), lit = inOut(late)
    g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 14); g.clip()
    g.fillStyle = T.css('ink1', T.dark ? 0.04 : 0.03); g.fillRect(px, py, pw, ph)
    if (s.field && lit > 0) { g.globalAlpha = lit * fresh; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(this.#weave(s.field), px, py, pw, ph); g.globalAlpha = fresh }
    if (s.curve && lit > 0) {
      const upto = Math.max(2, Math.round(s.curve.length * lit))
      g.beginPath(); s.curve.slice(0, upto).forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))))
      g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = T.css('main'); g.stroke()
    }
    g.restore()
    g.fillStyle = T.css('ink2'); g.font = `12px ${T.font}`; g.textBaseline = 'middle'
    const cut = (text, wide) => { let v = String(text); if (g.measureText(v).width <= wide) return v; while (v.length > 1 && g.measureText(`${v}…`).width > wide) v = v.slice(0, -1); return `${v}…` }
    g.textAlign = 'right'; g.fillText(`${cut(s.across ?? '', pw * 0.7)} →`, px + pw - 4, H - 10)
    if (s.upward) { g.textAlign = 'left'; g.fillText(`↑ ${cut(s.upward, pw - 30)}`, px + 2, 11) }

    // the table: the columns of the picture, and the one that is the answer
    const keep = shown - 1, heads = [...s.heads.slice(0, keep), s.heads.at(-1)]
    g.textAlign = 'left'
    heads.forEach((name, j) => { g.fillStyle = T.css(j === keep ? 'ink1' : 'ink2', clamp(t * 6) || 1); g.fillText(cut(name, (j === keep ? last : part) - 8), col(j), line / 2 + 2) })
    for (let i = 0; i < count; i++) {
      const y = line * (i + 1.5) + 2, a = this.#still || this.#old ? 1 : out3(clamp(t * 7 - i * 0.14)), row = s.rows[i]
      g.globalAlpha = a * fresh
      g.fillStyle = T.css('line', T.dark ? 0.1 : 0.12); g.fillRect(0, y - line / 2, tw - 6, 1)
      g.font = `12px ${T.mono}`; g.fillStyle = T.css('ink2')
      for (let j = 0; j < keep; j++) g.fillText(cut(row.cells[j] ?? '', part - 8), col(j), y)
      g.fillStyle = T.css('ink1')
      if (s.c) { const m = markFor(T, { color: toneOf(s.c[i]), shape: shapeOf(s.c[i]), r: 3.6, dpr, rim: 0 }); g.drawImage(m.img, col(keep) + 4 - m.half, y - m.half, 2 * m.half, 2 * m.half); g.fillText(cut(row.last, last - 20), col(keep) + 15, y) } else g.fillText(cut(row.last, last - 8), col(keep), y)
    }
    // each row leaves the table and takes its place
    const r = narrow ? 3 : 3.7, n = s.x.length, groups = s.task === 'clustering'
    for (let i = n - 1; i >= 0; i--) {
      const wait = i < count ? i * 0.012 : 0.12 + ((i * 61) % n) / n * 0.26, k = clamp((t - 0.1 - wait) / 0.3)
      if (k <= 0) continue
      const e = inOut(k), x0 = tw - 12, y0 = line * ((i % count) + 1.5) + 2, x1 = X(s.x[i]), y1 = Y(s.up[i]), mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 26
      const x = (1 - e) ** 2 * x0 + 2 * (1 - e) * e * mx + e * e * x1, y = (1 - e) ** 2 * y0 + 2 * (1 - e) * e * my + e * e * y1
      const plain = !s.c || (groups && late < 0.5), m = markFor(T, { color: plain ? (s.c ? 'quiet' : 'a') : toneOf(s.c[i]), shape: plain ? 0 : shapeOf(s.c[i]), r, dpr })
      g.globalAlpha = Math.min(1, k * 4) * fresh
      g.drawImage(m.img, x - m.half, y - m.half, 2 * m.half, 2 * m.half)
    }
    g.globalAlpha = 1
  }
}
