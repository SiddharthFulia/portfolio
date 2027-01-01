// The small drawings on the cards of /ml, each made from a real run of that model:
//
//   node scripts/ml/pictures.mjs              draws those that are missing
//   node scripts/ml/pictures.mjs k-means …    draws these again      --all   every one
//   node scripts/ml/pictures.mjs --check      says which are missing, writes nothing
//
// The model runs with the data set and the settings its own page opens with, and the
// last frame is drawn in a few lines: 160 × 100, colours as variables, so that it
// follows the theme. One file for each family, src/ml/ui/hub/drawings/<family>.js,
// which the page fetches when that family comes into view.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { mergeViews } from '../../src/ml/core/fit.js'
import { runModel } from '../../src/ml/core/run.js'
import { setOf } from '../../src/ml/data/index.js'
import { FAMILIES } from '../../src/ml/families.js'
import { MODELS } from '../../src/ml/list.js'

const OUT = 'src/ml/ui/hub/drawings', W = 160, H = 100
// Where the first picture of the page isn't the one that says most on a card: view, share of the run, way, set, settings, lines by name.
const TAKE = {
  'gradient-descent': { view: 'surface' }, momentum: { view: 'surface' }, 'adam-family': { view: 'surface' }, 'newton-and-lbfgs': { view: 'surface' },
  'independent-components': { view: 'series' }, 'text-naive-bayes': { view: 'bars' }, 'recurrent-network': { view: 'matrix:state' }, 'loss-functions': { view: 'series:one', way: 'absolute', lines: ['loss', 'half the square'] },
  'diffusion-model': { tone: 'b' }, 'flow-matching': { view: 'flow' }, adaboost: { view: 'plane' }, 'random-forest': { set: 'moons' }, 'deep-q-network': { set: 'car' },
  lasso: { params: { strength: 0.6 } }, 'ridge-regression': { params: { strength: 0.5 } }, // the whole diamond, touched at its corner, where one weight is 0, and the whole circle
}

/* ── drawing ──────────────────────────────────────────────────────── */
const r1 = (v) => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.')
const at = ([x, y]) => `${r1(x)} ${r1(y)}`
const path = (points, shut = false) => points.length < 2 ? '' : `M${at(points[0])}L${points.slice(1).map(at).join(' ')}${shut ? 'z' : ''}`
const ink = (tone = 'quiet') => `var(--ml-${tone})`
const few = (list, most) => { const a = Array.from(list); if (a.length <= most) return a; return Array.from({ length: most }, (_, i) => a[Math.round((i * (a.length - 1)) / (most - 1))]) }
const line = (d, tone, { width = 1.8, dash, fade } = {}) => (d ? `<path class="l" d="${d}" fill="none" stroke="${ink(tone)}" stroke-width="${width}"${dash ? ' stroke-dasharray="3 3"' : ''}${fade ? ` opacity="${r1(fade)}"` : ''}/>` : '')
// many dots of one colour in one path: a line of length 0 with a round end is a dot
const dots = (points, tone, size = 4.6, fade) => (points.length ? `<path class="d" d="${points.map((p) => `M${at(p)}h0`).join('')}" stroke="${ink(tone)}" stroke-width="${size}"${fade ? ` opacity="${fade}"` : ''}/>` : '')
const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const toneOf = (c) => (c < 0 ? 'quiet' : TONES[c % 8])
const ends = (list) => { let a = Infinity, b = -Infinity; for (const v of list) if (Number.isFinite(v)) { if (v < a) a = v; if (v > b) b = v } return a < b ? [a, b] : [a - 1, a + 1] }
/** A box given by the model; `equal`: as long upwards as sideways, like a world with things in it. */
const even = ([x0, x1, y0, y1], equal) => { const g = equal ? Math.max((x1 - x0) / W, (y1 - y0) / H) : 0, x = (x0 + x1) / 2, y = (y0 + y1) / 2; return equal ? [[x - (g * W) / 2, x + (g * W) / 2], [y - (g * H) / 2, y + (g * H) / 2]] : [[x0, x1], [y0, y1]] }
/** From numbers to the picture, with air around them. */
const frameOf = ([x0, x1], [y0, y1], air = 8) => ({ x: (v) => air + ((v - x0) / (x1 - x0)) * (W - 2 * air), y: (v) => H - air - ((v - y0) / (y1 - y0)) * (H - 2 * air) })

/** The lines where a grid passes `level`, joined into long ones. Values at the middles of the cells, or on the nodes. Row 0 lowest. */
function contour(z, w, h, level, to) {
  const ways = new Map(), key = (p) => `${r1(p[0])} ${r1(p[1])}`
  const add = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { const k = key(p); if (!ways.has(k)) ways.set(k, []); ways.get(k).push(q) } }
  const mix = (p, q, a, b) => { const t = Math.min(0.98, Math.max(0.02, (level - a) / (b - a))); return to([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
  for (let r = 0; r < h - 1; r++) for (let c = 0; c < w - 1; c++) {
    const P = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]], V = P.map(([x, y]) => z[y * w + x]), cut = []
    for (let i = 0; i < 4; i++) { const a = V[i], b = V[(i + 1) % 4]; if (a > level !== b > level) cut.push(mix(P[i], P[(i + 1) % 4], a, b)) }
    if (cut.length >= 2) add(cut[0], cut[1])
    if (cut.length === 4) add(cut[2], cut[3])
  }
  const out = [], used = new Set(), mark = (a, b) => [a, b].sort().join('|')
  const walk = (start) => {
    const line = [start.split(' ').map(Number)]
    for (let now = start; ;) {
      const next = ways.get(now).find((q) => !used.has(mark(now, key(q))))
      if (!next) break
      used.add(mark(now, key(next))); line.push(next); now = key(next)
    }
    const wide = Math.max(...line.map((p) => p[0])) - Math.min(...line.map((p) => p[0])), high = Math.max(...line.map((p) => p[1])) - Math.min(...line.map((p) => p[1]))
    if (line.length > 3 && (key(line[0]) === key(line.at(-1)) || Math.hypot(wide, high) > 16)) out.push(line) // a short piece in a corner says nothing
  }
  for (const [k, list] of ways) if (list.length === 1) walk(k)
  for (const k of ways.keys()) walk(k)
  return out
}
/** The parts of a line that are inside the picture: a line may run on behind its edge. */
function inside(line) {
  const out = []
  let now = null
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], d = [b[0] - a[0], b[1] - a[1]]
    let t0 = 0, t1 = 1, on = true
    for (const [p, q] of [[-d[0], a[0]], [d[0], W - a[0]], [-d[1], a[1]], [d[1], H - a[1]]]) { if (!p) { if (q < 0) on = false } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p) }
    if (!on || t0 >= t1) { now = null; continue }
    const at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t]
    if (!now || t0 > 0) out.push(now = [at(t0)])
    now.push(at(t1)); if (t1 < 1) now = null
  }
  return out
}
const isInside = ([x, y]) => x >= 0 && x <= W && y >= 0 && y <= H
/** Fewer points on a line, none further than `off` from where it was. */
function thinned(line, off = 0.5) {
  if (line.length < 3) return line
  const [a, b] = [line[0], line.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy)
  let far = 0, k = 0
  for (let i = 1; i < line.length - 1; i++) { const d = l ? Math.abs((line[i][0] - a[0]) * dy - (line[i][1] - a[1]) * dx) / l : Math.hypot(line[i][0] - a[0], line[i][1] - a[1]); if (d > far) { far = d; k = i } }
  return far < off ? [a, b] : [...thinned(line.slice(0, k + 1), off).slice(0, -1), ...thinned(line.slice(k), off)]
}

/** A line through the middles between its points, the points pulling at it: no corners. */
function curve(p) {
  if (p.length < 4) return path(p)
  const shut = at(p[0]) === at(p.at(-1)), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  if (shut) { const q = p.slice(1); return `M${at(mid(q.at(-1), q[0]))}${q.map((a, i) => `Q${at(a)} ${at(mid(a, q[(i + 1) % q.length]))}`).join('')}z` }
  return `M${at(p[0])}${p.slice(1, -1).map((a, i) => `Q${at(a)} ${at(i === p.length - 3 ? p.at(-1) : mid(a, p[i + 2]))}`).join('')}`
}
/** The classes of a field come as whole cells, so their border goes in stairs: each cell takes a part of its neighbours. */
function softened(z, w, h) {
  const K = [1, 4, 6, 4, 1], lim = (v, n) => Math.min(n - 1, Math.max(0, v))
  for (let turn = 0; turn < 4; turn++) {
    const out = new Float32Array(z.length), flat = turn % 2
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { let sum = 0; for (let k = -2; k <= 2; k++) sum += K[k + 2] * (flat ? z[lim(r + k, h) * w + c] : z[r * w + lim(c + k, w)]); out[r * w + c] = sum / 16 }
    z = out
  }
  return z
}

const draw = {
  plane(v, { stairs, tone = 'quiet' } = {}) {
    const xs = Array.from(v.points?.x ?? []), ys = Array.from(v.points?.y ?? []), f = v.field
    const [bx, by] = f ? [[f.x0, f.x1], [f.y0, f.y1]] : v.box ? even(v.box, v.equal) : [ends(xs), ends(ys)], m = frameOf(bx, by, f || v.box ? 0 : 9)
    let out = ''
    if (f) {
      const to = ([c, r]) => [m.x(f.x0 + ((c + 0.5) / f.w) * (f.x1 - f.x0)), m.y(f.y0 + ((r + 0.5) / f.h) * (f.y1 - f.y0))]
      if (f.c) for (const k of new Set(f.c)) { const mine = Float32Array.from(f.c, (c) => +(c === k)); out += contour(stairs ? mine : softened(mine, f.w, f.h), f.w, f.h, 0.5, to).map((l) => line(stairs ? path(thinned(l, 0.7)) : curve(thinned(l, 0.35)), toneOf(k), { width: 1.8 })).join('') }
      else if (f.v ?? f.p) { const z = f.v ?? f.p, [a, b] = ends(z); for (let i = 1; i < 6; i++) out += contour(z, f.w, f.h, a + ((b - a) * i) / 6, to).map((l) => line((stairs ? path : curve)(thinned(l, 0.4)), 'quiet', { width: 1, fade: 0.55 })).join('') }
    }
    const ring = (g) => {
      const c = Math.cos(g.angle ?? 0), s = Math.sin(g.angle ?? 0), round = Array.from({ length: 97 }, (_, i) => { const t = (i / 48) * Math.PI, a = g.rx * Math.cos(t), b = g.ry * Math.sin(t); return [m.x(g.x + a * c - b * s), m.y(g.y + a * s + b * c)] })
      return round.every(isInside) ? oval(g) : inside(round).map((p) => line(curve(thinned(p, 0.2)), g.tone, { width: 1.5 })).join('')
    }
    const oval = (g) => `<ellipse class="l" cx="${r1(m.x(g.x))}" cy="${r1(m.y(g.y))}" rx="${r1(Math.abs(m.x(g.x + g.rx) - m.x(g.x)))}" ry="${r1(Math.abs(m.y(g.y + g.ry) - m.y(g.y)))}" transform="rotate(${r1((-(g.angle ?? 0) * 180) / Math.PI)} ${r1(m.x(g.x))} ${r1(m.y(g.y))})" fill="none" stroke="${ink(g.tone)}" stroke-width="1.5"/>`
    const groups = new Map(), order = few(Array.from({ length: xs.length }, (_, i) => i), 90)
    for (const i of order) { const t = v.points.c ? toneOf(v.points.c[i]) : tone; if (!groups.has(t)) groups.set(t, []); const p = [m.x(xs[i]), m.y(ys[i])]; if (isInside(p)) groups.get(t).push(p) }
    for (const [t, list] of groups) out += dots(list, t, xs.length > 60 ? 4 : 4.8)
    out += few(v.links ?? [], 40).map(([a, b, c, d, t]) => inside([[m.x(a), m.y(b)], [m.x(c), m.y(d)]]).map((l) => line(path(l), t ?? 'quiet', { width: 0.8, fade: 0.6 })).join('')).join('')
    out += (v.rings ?? []).slice(0, 12).map(ring).join('')
    // many pale lines (one for each sample) stay thin behind those that have a colour of their own
    const pale = (l) => l.tone === 'quiet', all = v.lines ?? [], crowd = all.filter(pale).length > 2
    const shown = [...all.filter(pale).slice(0, 8), ...all.filter((l) => !pale(l)).slice(0, 6)], first = crowd && shown.every(pale) ? shown.at(-1) : null
    out += shown.map((l) => inside(l.points.map(([x, y]) => [m.x(x), m.y(y)])).map((p) => line(path(thinned(p, 0.3)), l === first ? 'main' : l.tone ?? 'main', crowd && pale(l) && l !== first ? { width: 1, fade: 0.6 } : { width: l.dash ? 1.2 : 2.4, dash: l.dash })).join('')).join('')
    out += (v.marks ?? []).slice(0, 12).filter((k) => isInside([m.x(k.x), m.y(k.y)])).map((k) => `<circle class="k" cx="${r1(Math.min(W - 4.4, Math.max(4.4, m.x(k.x))))}" cy="${r1(Math.min(H - 4.4, Math.max(4.4, m.y(k.y))))}" r="4.4" fill="${ink(k.tone ?? 'main')}"/>`).join('')
    return out
  },
  surface(v) {
    const m = frameOf(v.x, v.y, 0), to = ([c, r]) => [m.x(v.x[0] + (c / (v.w - 1)) * (v.x[1] - v.x[0])), m.y(v.y[0] + (r / (v.h - 1)) * (v.y[1] - v.y[0]))], low = Math.min(...v.z), sorted = Float64Array.from(v.z).sort()
    let out = ''
    for (let i = 1; i <= 8; i++) { const q = low + (sorted[Math.floor(sorted.length * 0.93)] - low) * (i / 8) ** 2; out += contour(v.z, v.w, v.h, q, to).map((l) => line(curve(thinned(l, 0.4)), i < 3 ? 'f' : 'quiet', { width: 1.1, fade: 1 - i * 0.07 })).join('') }
    const all = [...(v.others ?? []).map((o, i) => [o.path, TONES[i + 1]]), [v.path, 'main']]
    for (const [p, t] of all) if (p?.length > 1) { const l = thinned(few(p, 400).map(([x, y]) => [m.x(x), m.y(y)]), 0.25); out += line(path(l), t, { width: 2.2 }) + `<circle class="k" cx="${r1(l.at(-1)[0])}" cy="${r1(l.at(-1)[1])}" r="3.8" fill="${ink(t)}"/>` }
    return out
  },
  flow(v) {
    const m = frameOf(v.x, v.y, 4), a = v.arrows
    let d = '', most = 0
    for (let i = 0; i < a.dx.length; i++) most = Math.max(most, Math.hypot(a.dx[i], a.dy[i]))
    for (let r = 0; r < a.h; r++) for (let c = 0; c < a.w; c++) {
      const i = r * a.w + c, l = Math.hypot(a.dx[i], a.dy[i]); if (!l) continue
      const x = m.x(v.x[0] + ((c + 0.5) / a.w) * (v.x[1] - v.x[0])), y = m.y(v.y[0] + ((r + 0.5) / a.h) * (v.y[1] - v.y[0])), s = (2.4 + 2.6 * Math.sqrt(l / most)) / l
      d += `M${r1(x - a.dx[i] * s)} ${r1(y + a.dy[i] * s)}l${r1(2 * a.dx[i] * s)} ${r1(-2 * a.dy[i] * s)}`
    }
    return `<path d="${d}" fill="none" stroke="${ink('quiet')}" stroke-width="1" opacity=".6"/>` + (v.paths ?? []).slice(0, 4).map((p) => line(path(thinned(few(p.points, 300).map(([x, y]) => [m.x(x), m.y(y)]), 0.25)), p.tone ?? 'main', { width: 2.2 })).join('')
  },
  tree(v) {
    const kids = new Map(), byId = new Map(v.nodes.map((n) => [n.id, n]))
    for (const n of v.nodes) if (byId.has(n.parent)) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n) }
    const root = v.nodes.find((n) => !byId.has(n.parent)), place = new Map()
    let leaf = 0, deep = 0
    const walk = (n, d) => { deep = Math.max(deep, d); const c = d < 5 ? kids.get(n.id) ?? [] : []; c.forEach((k) => walk(k, d + 1)); place.set(n.id, [c.length ? (place.get(c[0].id)[0] + place.get(c.at(-1).id)[0]) / 2 : leaf++, d]) }
    walk(root, 0)
    const X = (x) => (leaf < 2 ? W / 2 : 12 + (x / (leaf - 1)) * (W - 24)), Y = (d) => (deep ? 12 + (d / deep) * (H - 24) : H / 2)
    let links = '', out = ''
    for (const [id, [x, d]] of place) { const up = place.get(byId.get(id).parent); if (up) links += `M${r1(X(up[0]))} ${r1(Y(up[1]))}C${r1(X(up[0]))} ${r1((Y(up[1]) + Y(d)) / 2)} ${r1(X(x))} ${r1((Y(up[1]) + Y(d)) / 2)} ${r1(X(x))} ${r1(Y(d))}` }
    out += `<path class="l" d="${links}" fill="none" stroke="${ink('quiet')}" stroke-width="1.2" opacity=".7"/>`
    const top = Math.max(...v.nodes.map((n) => n.n ?? 1))
    for (const [id, [x, d]] of place) { const n = byId.get(id), best = n.share?.length ? n.share.indexOf(Math.max(...n.share)) : d % 2, isLeaf = !kids.has(id); out += `<circle class="k" cx="${r1(X(x))}" cy="${r1(Y(d))}" r="${r1(2.6 + 4.4 * Math.sqrt((n.n ?? 1) / top))}" fill="${isLeaf ? ink(toneOf(best)) : 'rgb(var(--surface-1-c))'}"${isLeaf ? '' : ` stroke="${ink(toneOf(best))}" stroke-width="1.8"`}/>` }
    return out
  },
  net(v) {
    const L = v.layers, X = (i) => (L.length < 2 ? W / 2 : 16 + (i / (L.length - 1)) * (W - 32)), shown = L.map((l) => Math.min(6, l.size)), Y = (i, k) => H / 2 + (k - (shown[i] - 1) / 2) * Math.min(16, 84 / Math.max(1, shown[i]))
    let out = ''
    for (const w of v.weights ?? []) {
      const most = Math.max(1e-9, ...Array.from(w.values, Math.abs)), plus = ['', ''], minus = ['', '']
      for (let a = 0; a < shown[w.from]; a++) for (let b = 0; b < shown[w.to]; b++) { const s = w.values[a * w.cols + b] / most, d = `M${r1(X(w.from))} ${r1(Y(w.from, a))}L${r1(X(w.to))} ${r1(Y(w.to, b))}`; (s > 0 ? plus : minus)[Math.abs(s) > 0.4 ? 1 : 0] += d }
      for (const [set, t] of [[plus, 'a'], [minus, 'b']]) set.forEach((d, i) => { if (d) out += `<path class="l" d="${d}" fill="none" stroke="${ink(t)}" stroke-width="${i ? 1.3 : 0.7}" opacity="${i ? 0.8 : 0.35}"/>` })
    }
    if (!v.weights?.length) for (let i = 1; i < L.length; i++) { let d = ''; for (let a = 0; a < shown[i - 1]; a++) for (let b = 0; b < shown[i]; b++) d += `M${r1(X(i - 1))} ${r1(Y(i - 1, a))}L${r1(X(i))} ${r1(Y(i, b))}`; out += `<path class="l" d="${d}" fill="none" stroke="${ink('quiet')}" stroke-width=".8" opacity=".5"/>` }
    L.forEach((l, i) => { out += `<path class="d" d="${Array.from({ length: shown[i] }, (_, k) => `M${r1(X(i))} ${r1(Y(i, k))}h0`).join('')}" stroke="${ink(i === 0 ? 'quiet' : i === L.length - 1 ? 'main' : 'g')}" stroke-width="8"/>` })
    return out
  },
  matrix(v) {
    const R = Math.min(12, v.rows), C = Math.min(18, v.cols), s = Math.min((W - 16) / C, (H - 12) / R), x0 = (W - s * C) / 2, y0 = (H - s * R) / 2, val = (r, c) => v.values[Math.floor((r * v.rows) / R) * v.cols + Math.floor((c * v.cols) / C)] || 0
    const all = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) all.push(val(r, c))
    const most = Math.max(1e-9, ...all.map(Math.abs)), steps = new Map()
    all.forEach((z, i) => { const q = Math.round((Math.abs(z) / most) * 5); if (!q) return; const k = `${v.tone === 'two-sided' && z < 0 ? 'b' : 'a'}${q}`; steps.set(k, `${steps.get(k) ?? ''}M${r1(x0 + (i % C) * s + 0.6)} ${r1(y0 + Math.floor(i / C) * s + 0.6)}h${r1(s - 1.2)}v${r1(s - 1.2)}h${r1(1.2 - s)}z`) })
    return `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(s * C)}" height="${r1(s * R)}" rx="2" fill="${ink('quiet')}" opacity=".12"/>` + [...steps].map(([k, d]) => `<path class="k" d="${d}" fill="${ink(k[0])}" opacity="${r1(0.1 + 0.18 * k[1])}"/>`).join('')
  },
  bars(v) {
    const items = few(v.items, 12), [a, b] = ends([0, ...items.map((i) => i.high ?? i.value)]), y = (z) => H - 10 - ((z - a) / (b - a)) * (H - 20), w = (W - 20) / items.length
    return items.map((it, i) => { const x = 10 + i * w + w * 0.16, t = Math.min(y(0), y(it.value)), h = Math.max(1.5, Math.abs(y(0) - y(it.value))); return `<rect class="k" x="${r1(x)}" y="${r1(t)}" width="${r1(w * 0.68)}" height="${r1(h)}" rx="${r1(Math.min(2.5, w * 0.2))}" fill="${ink(it.tone ?? 'a')}"/>${it.low !== undefined && it.high !== undefined ? line(`M${r1(x + w * 0.34)} ${r1(y(it.low))}V${r1(y(it.high))}`, 'quiet', { width: 1.4 }) : ''}` }).join('') + line(`M8 ${r1(y(0))}H152`, 'quiet', { width: 1, fade: 0.6 })
  },
  pictures(v) {
    const many = Math.min(v.count, v.w > 12 ? 3 : 8), cols = many > 3 ? Math.ceil(many / 2) : many, rows = Math.ceil(many / cols), gap = 7, s = Math.min((W - 16 - gap * (cols - 1)) / (cols * v.w), (H - 14 - gap * (rows - 1)) / (rows * v.h)), levels = ['', '', '', '']
    const x0 = (W - (cols * v.w * s + gap * (cols - 1))) / 2, y0 = (H - (rows * v.h * s + gap * (rows - 1))) / 2
    for (let p = 0; p < many; p++) for (let r = 0; r < v.h; r++) for (let c = 0; c < v.w; c++) { const g = Math.min(3, Math.floor(v.values[p * v.w * v.h + r * v.w + c] / 52) - 1); if (g >= 0) levels[g] += `M${r1(x0 + (p % cols) * (v.w * s + gap) + c * s)} ${r1(y0 + Math.floor(p / cols) * (v.h * s + gap) + r * s)}h${r1(s)}v${r1(s)}h${r1(-s)}z` }
    return levels.map((d, i) => (d ? `<path d="${d}" fill="rgb(var(--ink-1-c))" opacity="${[0.22, 0.45, 0.7, 0.95][i]}"/>` : '')).join('')
  },
  cells(v) {
    const s = Math.min((W - 12) / v.w, (H - 10) / v.h), x0 = (W - s * v.w) / 2, y0 = (H - s * v.h) / 2, box = (i, t, o = 1) => `<rect class="k" x="${r1(x0 + (i % v.w) * s + 0.7)}" y="${r1(y0 + Math.floor(i / v.w) * s + 0.7)}" width="${r1(s - 1.4)}" height="${r1(s - 1.4)}" rx="1.6" fill="${ink(t)}" opacity="${r1(o)}"/>`
    const [a, b] = ends((v.values ?? []).filter(Number.isFinite)), T = { wall: ['quiet', 0.75], goal: ['good', 1], trap: ['bad', 0.9], pit: ['bad', 0.9], start: ['main', 0.9] }
    let out = v.kinds.map((k, i) => (T[k] ? box(i, ...T[k]) : box(i, v.values ? 'a' : 'quiet', v.values ? 0.1 + 0.6 * ((v.values[i] - a) / (b - a) || 0) : 0.14))).join('')
    if (v.trail?.length) out += line(path(v.trail.map(([x, y]) => [x0 + (x + 0.5) * s, y0 + (y + 0.5) * s])), 'main', { width: 2.4 })
    return out
  },
  tokens(v) {
    const rows = v.rows.slice(0, 5), h = Math.min(18, (H - 16) / rows.length), y0 = (H - h * rows.length) / 2, mid = []
    let out = ''
    rows.forEach((row, r) => { const items = row.items.slice(0, 9), long = items.reduce((n, t) => n + Math.max(2, String(t.text).length) + 1.6, 0), k = Math.min(7, (W - 14) / long); let x = (W - long * k) / 2; mid[r] = []
      for (const t of items) { const w = Math.max(2, String(t.text).length) * k, y = y0 + r * h + h * 0.2; mid[r].push([x + w / 2, y + h * 0.3]); out += `<rect class="k" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h * 0.6)}" rx="${r1(h * 0.3)}" fill="${ink(t.tone ?? 'h')}" opacity="${r1(0.25 + 0.75 * Math.min(1, Math.abs(t.value ?? 0.5)))}"/>`; x += w + 1.6 * k } })
    const links = few([...(v.links ?? [])].sort((a, b) => b[4] - a[4]), 30).filter(([a, i, b, j]) => mid[a]?.[i] && mid[b]?.[j])
    return links.map(([a, i, b, j, s]) => line(path([mid[a][i], mid[b][j]]), 'main', { width: 0.5 + 2 * Math.min(1, s), fade: 0.35 })).join('') + out
  },
  series(v) {
    const xs = Array.from(v.x), lines = v.lines.slice(0, 5), all = lines.flatMap((l) => Array.from(l.y)).concat(Array.from(v.band?.low ?? []), Array.from(v.band?.high ?? [])), m = frameOf(ends(lines.flatMap((l) => Array.from(l.x ?? xs)).concat(xs)), ends(all), 8)
    let out = ''
    if (v.band) { const i = few(xs.map((_, k) => k).filter((k) => Number.isFinite(v.band.low[k])), 60); out += `<path d="${path([...i.map((k) => [m.x(xs[k]), m.y(v.band.high[k])]), ...i.toReversed().map((k) => [m.x(xs[k]), m.y(v.band.low[k])])], true)}" fill="${ink(v.band.tone ?? 'a')}" opacity=".2"/>` }
    for (const l of lines) { const x = Array.from(l.x ?? xs), p = Array.from(l.y, (y, i) => [m.x(x[i]), m.y(y)]).filter((q) => q.every(Number.isFinite)); out += l.dots ? dots(few(p, 60), l.tone ?? 'quiet', 3.6) : line(path(thinned(few(p, 160), 0.35)), l.tone ?? 'main', { width: l.dash ? 1.3 : 2, dash: l.dash }) }
    return out
  },
  graph(v) {
    const m = frameOf(ends(v.nodes.map((n) => n.x)), ends(v.nodes.map((n) => n.y)), 12), byId = new Map(v.nodes.map((n) => [n.id, n])), most = Math.max(1e-9, ...v.edges.map((e) => Math.abs(e[2] ?? 1)))
    return few(v.edges, 80).filter(([a, b]) => byId.has(a) && byId.has(b)).map(([a, b, w = 1, t]) => line(path([a, b].map((i) => [m.x(byId.get(i).x), m.y(byId.get(i).y)])), t ?? 'quiet', { width: 0.6 + 1.8 * (Math.abs(w) / most), fade: 0.65 })).join('') + few(v.nodes, 60).map((n, i) => `<circle class="k" cx="${r1(m.x(n.x))}" cy="${r1(m.y(n.y))}" r="${v.nodes.length > 20 ? 3 : 5}" fill="${ink(n.tone ?? toneOf(i))}"/>`).join('')
  },
  values(v) {
    const names = Object.keys(v[0]).slice(0, 2)
    return names.map((name, i) => draw.series({ x: v.map((_, k) => k), lines: [{ y: v.map((o) => o[name] ?? NaN), tone: i ? 'b' : 'main' }] })).join('')
  },
}

/* ── one model ────────────────────────────────────────────────────── */
async function drawingOf(slug, family) {
  const load = async (file) => (await import(pathToFileURL(`src/ml/models/${slug}/${file}`).href)).default
  const model = await load('model.js'), { stage = {} } = await load('page.js'), take = TAKE[slug] ?? {}
  let data = null
  const id = take.set ?? stage.set ?? stage.sets?.[0]
  if (model.worlds) { const { worldSet } = await import(pathToFileURL('src/ml/models/_worlds/worlds.js').href); data = worldSet(model.worlds.find((w) => w.id === id) ?? model.worlds[0]) } else if (id) data = await setOf(id).load()
  const run = runModel(model, { data, params: { ...stage.params, ...take.params }, way: take.way ?? stage.way ?? null, seed: 1, look: true, budget: { ms: 60000 } }), frames = []
  for await (const f of run) frames.push(f)
  const upTo = Math.max(1, Math.round(frames.length * (take.at ?? 1))), views = frames.slice(0, upTo).reduce((all, f) => mergeViews(all, f.views), {})
  const wish = [take.view, ...(stage.views ?? []).map((v) => v.id ?? v), ...Object.keys(views)].filter(Boolean), name = wish.find((n) => views[n] && draw[n.split(':')[0]]) ?? 'values'
  const svg = name === 'values' ? draw.values(frames.map((f) => f.values ?? {})) : draw[name.split(':')[0]](take.lines ? { ...views[name], lines: views[name].lines.filter((l) => take.lines.includes(l.label)) } : views[name], { stairs: family === 'trees', tone: take.tone })
  if (!svg || /NaN|undefined|Infinity/.test(svg)) throw new Error(`the view ${name} can't be drawn`)
  return [svg, name]
}

/* ── all of them, by family ───────────────────────────────────────── */
const asked = process.argv.slice(2), wanted = asked.filter((a) => !a.startsWith('-')), all = asked.includes('--all'), check = asked.includes('--check')
const wrong = []
if (!check) mkdirSync(OUT, { recursive: true })
for (const { id } of FAMILIES) {
  const mine = MODELS.filter((m) => m.family === id).map((m) => m.slug), file = `${OUT}/${id}.js`
  if (!mine.length) continue
  const old = existsSync(file) ? (await import(pathToFileURL(file).href)).default : {}, now = {}
  let changed = Object.keys(old).some((s) => !mine.includes(s))
  for (const slug of mine) {
    if (old[slug] && !all && !wanted.includes(slug)) { now[slug] = old[slug]; continue }
    if (check) { wrong.push(`${slug} has no drawing: node scripts/ml/pictures.mjs`); continue }
    try { const begin = performance.now(), [svg, view] = await drawingOf(slug, id); now[slug] = svg; changed = true; console.log(`${slug}: ${view}, ${(svg.length / 1024).toFixed(1)} kB, ${Math.round(performance.now() - begin)} ms`) } catch (e) { wrong.push(`${slug}: ${e.message}`); if (old[slug]) now[slug] = old[slug] }
  }
  if (changed && !check) writeFileSync(file, `// Made by scripts/ml/pictures.mjs from real runs. Not written by hand.\nexport default {\n${Object.entries(now).map(([s, svg]) => `  '${s}': '${svg}',`).join('\n')}\n}\n`)
}
for (const w of wrong) console.log(`! ${w}`)
process.exit(wrong.length ? 1 : 0)
