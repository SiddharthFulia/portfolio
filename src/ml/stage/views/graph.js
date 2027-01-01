// graph: things and the connections between them, at the places the frame gives. A chain of states, neighbours, a calculation step by step.
import { num, plural } from '../fmt.js'
import { clamp, halo, head, ok, Pane, rangeOf, short, TAU } from '../paint.js'
import { markFor, SHAPES, shapeOfTone } from '../marks.jsx'

const NONE = [], LINE = 16

class Graph extends Pane {
  constructor(box, env) { super(box, env); this.list = NONE; this.by = new Map(); this.edges = NONE; this.r0 = [0, 1, 0, 1]; this.r1 = null }
  to(view, k) {
    const v = this.view = view ?? {}, old = this.by, nodes = v.nodes ?? NONE
    this.by = new Map()
    let values = nodes.length > 0
    for (const n of nodes) if (!(n.value >= 0)) { values = false; break }
    const [lo, hi] = values ? rangeOf(nodes.map((n) => n.value)) : [0, 0], sized = values && hi > lo && !nodes.some((n) => String(n.label ?? '').includes('\n'))
    this.list = nodes.map((n) => {
      const was = old.get(n.id), x = ok(n.x) ? n.x : 0, y = ok(n.y) ? n.y : 0, size = sized ? 0.62 + 0.85 * Math.sqrt((n.value - lo) / (hi - lo)) : 1
      const a = { node: n, fx: was ? was.fx + (was.tx - was.fx) * k : x, fy: was ? was.fy + (was.ty - was.fy) * k : y, tx: x, ty: y, s0: was ? was.s0 + (was.s1 - was.s0) * k : size, s1: size, born: !was && old.size > 0, lines: null, side: null }
      this.by.set(n.id, a)
      return a
    })
    let most = 1e-9
    for (const e of v.edges ?? NONE) if (ok(e[2]) && Math.abs(e[2]) > most) most = Math.abs(e[2])
    this.edges = (v.edges ?? NONE).slice(0, 4000).map((e) => ({ a: this.by.get(e[0]), b: this.by.get(e[1]), q: ok(e[2]) ? Math.abs(e[2]) / most : 0.5, v: e[2], tone: e[3] ?? null })).filter((e) => e.a && e.b)
    this.lit = new Set(v.lit ?? NONE)
    // The range stays as long as everything lies in it and fills a good part of it.
    const [x0, x1] = rangeOf(this.list.map((a) => a.tx)), [y0, y1] = rangeOf(this.list.map((a) => a.ty)), r = this.r1, now = r && this.r0.map((q, i) => q + (r[i] - q) * k)
    if (this.list.length) {
      const fits = r && x0 >= r[0] && x1 <= r[1] && y0 >= r[2] && y1 <= r[3] && x1 - x0 > (r[1] - r[0]) * 0.72 && y1 - y0 > (r[3] - r[2]) * 0.6, air = r ? 0.06 : 0, dx = (x1 - x0) * air, dy = (y1 - y0) * air
      this.r1 = fits ? r : [x0 - dx, x1 + dx, y0 - dy, y1 + dy]; this.r0 = now ?? this.r1
    }
    if (this.w) this.#lay()
  }
  #lay() {
    const { w, h, list, env } = this, small = env.small, n = list.length
    if (!n) return
    const r = this.r = clamp(Math.sqrt((w * h) / n) * 0.13, 3, small ? 7 : 15), px = this.px = 12.5, font = this.f = this.font(px, 500), strong = this.fs = this.font(px, 650)
    const text = !small && list.some((a) => a.node.label), lines = text ? Math.max(...list.map((a) => String(a.node.label ?? '').split('\n').length)) : 0
    this.l = r * 1.6 + (text ? 26 : 4); this.rt = this.l; this.tp = r * 1.6 + 5; this.bt = r * 1.6 + 5 + (text ? lines * LINE : 0)
    if (!text) return
    // Names: the lit ones first, then the large ones. Who finds no free place keeps silent.
    const taken = list.map((a) => { const s = r * a.s1 + 2, x = this.X(a, 1), y = this.Y(a, 1); return [x - s, y - s, x + s, y + s] }), order = [...list.keys()].sort((i, j) => this.lit.has(list[j].node.id) - this.lit.has(list[i].node.id) || list[j].s1 - list[i].s1 || i - j), g = this.g
    for (const i of order) {
      const a = list[i], lit = this.lit.has(a.node.id), label = String(a.node.label ?? '')
      a.lines = null
      if (!label) continue
      g.font = lit ? strong : font
      const ls = label.split('\n').slice(0, 3).map((t) => short(g, t, 170)), wide = Math.max(...ls.map((t) => this.wide(t, g.font))) + 8, x = this.X(a, 1), y = this.Y(a, 1), s = r * a.s1 + 4
      const clash = (b) => {
        let sum = 0
        for (let j = 0; j < taken.length; j++) {
          const t = taken[j]
          if (b[0] >= t[2] || b[2] <= t[0] || b[1] >= t[3] || b[3] <= t[1]) continue
          if (!lit) return 1
          sum += (Math.min(b[2], t[2]) - Math.max(b[0], t[0])) * (Math.min(b[3], t[3]) - Math.max(b[1], t[1])) * (j < n ? 1 : 4)
        }
        return sum
      }
      // Below, above, beside, then in the corners; with all lines, then only with the name. A lit node always speaks: where it covers least, on a name last of all.
      let put = null, least = Infinity
      for (const count of ls.length > 1 ? [ls.length, 1] : [1]) {
        const wid = count === ls.length ? wide : this.wide(ls[0], g.font) + 8, hi = count * LINE + 2, side = s + wid / 2, up = s + hi / 2, slant = s * 0.6
        for (const [cx, cy] of [[0, up], [0, -up], [side, 0], [-side, 0], [slant + wid / 2, slant + hi / 2], [slant + wid / 2, -slant - hi / 2], [-slant - wid / 2, slant + hi / 2], [-slant - wid / 2, -slant - hi / 2]]) {
          const mx = lit ? clamp(x + cx, wid / 2, w - wid / 2) : x + cx, my = lit ? clamp(y + cy, hi / 2, h - hi / 2) : y + cy, b = [mx - wid / 2, my - hi / 2, mx + wid / 2, my + hi / 2]
          if (b[0] < 0 || b[1] < 0 || b[2] > w || b[3] > h) continue
          const bad = clash(b)
          if (bad < least) { least = bad; put = { side: [mx - x, my - y], b, wide: wid, high: hi, lines: ls.slice(0, count) } }
          if (!bad) break
        }
        if (!least) break
      }
      if (put && (!least || lit)) { taken.push(put.b); a.lines = put.lines; a.side = put.side; a.wide = put.wide; a.high = put.high; a.strong = lit }
    }
  }
  fit() { if (this.w && this.view) this.#lay() }
  X(a, k) { const q = a.fx + (a.tx - a.fx) * k, lo = this.r0[0] + (this.r1[0] - this.r0[0]) * k, hi = this.r0[1] + (this.r1[1] - this.r0[1]) * k; return hi > lo ? this.l + ((q - lo) / (hi - lo)) * (this.w - this.l - this.rt) : this.w / 2 }
  Y(a, k) { const q = a.fy + (a.ty - a.fy) * k, lo = this.r0[2] + (this.r1[2] - this.r0[2]) * k, hi = this.r0[3] + (this.r1[3] - this.r0[3]) * k, room = this.h - this.tp - this.bt; return hi > lo ? this.tp + room - ((q - lo) / (hi - lo)) * room : this.tp + room / 2 }
  draw(k) {
    this.k = k
    const g = this.clear(), { theme, list, edges, r, hover, lit, view } = this
    if (!this.w || !list.length || !r) return
    for (const a of list) { a.x = this.X(a, k); a.y = this.Y(a, k); a.r = r * (a.s0 + (a.s1 - a.s0) * k) }
    const crowd = clamp(220 / Math.max(1, edges.length), 0.35, 1), arrows = view.directed
    g.lineCap = 'round'
    for (const e of edges) {
      const on = (hover && (e.a.node.id === hover.id || e.b.node.id === hover.id)) || (lit.size > 0 && lit.has(e.a.node.id) && lit.has(e.b.node.id))
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, n = Math.hypot(dx, dy), color = on ? theme.css(e.tone ?? 'main', 0.95) : e.tone ? theme.css(e.tone, 0.25 + 0.6 * e.q) : theme.css('ink2', (0.16 + 0.44 * e.q) * crowd)
      g.strokeStyle = color; g.lineWidth = (0.75 + 2.25 * e.q) * (on ? 1.3 : 1)
      if (e.a === e.b) { // a state that stays: a loop beside it
        g.beginPath(); g.arc(e.a.x + e.a.r * 0.9, e.a.y - e.a.r * 0.9, e.a.r * 0.85, 0, TAU); g.stroke(); continue
      }
      if (n < 1) continue
      const ux = dx / n, uy = dy / n, x0 = e.a.x + ux * (e.a.r + 1), y0 = e.a.y + uy * (e.a.r + 1), x1 = e.b.x - ux * (e.b.r + (arrows ? 3 : 1)), y1 = e.b.y - uy * (e.b.r + (arrows ? 3 : 1))
      if (n <= e.a.r + e.b.r) continue
      g.beginPath(); g.moveTo(x0, y0)
      if (arrows) { const bend = Math.min(18, n * 0.1), mx = (x0 + x1) / 2 - uy * bend, my = (y0 + y1) / 2 + ux * bend, t = Math.atan2(y1 - my, x1 - mx), s = 5 + g.lineWidth; g.quadraticCurveTo(mx, my, x1 - Math.cos(t) * s * 0.7, y1 - Math.sin(t) * s * 0.7); g.stroke(); g.beginPath(); g.fillStyle = color; head(g, x1, y1, t, s); g.fill() } else { g.lineTo(x1, y1); g.stroke() }
    }
    for (const a of list) {
      const tone = a.node.tone ?? 'a', m = markFor(theme, { color: tone, shape: SHAPES[shapeOfTone(tone)] ? shapeOfTone(tone) : 0, r, dpr: this.dpr, rim: 1.75 }), q = m.half * (a.r / r)
      g.globalAlpha = a.born ? k : 1; g.drawImage(m.img, a.x - q, a.y - q, q * 2, q * 2); g.globalAlpha = 1
      if (lit.has(a.node.id)) halo(this, (c) => c.arc(a.x, a.y, a.r + 4.5, 0, TAU))
      if (hover?.id === a.node.id) { g.strokeStyle = theme.css('ink1'); g.lineWidth = 1.5; g.beginPath(); g.arc(a.x, a.y, a.r + 4, 0, TAU); g.stroke() }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const a of list) {
      if (!a.lines) continue
      const x = a.x + a.side[0], y = a.y + a.side[1], top = y - a.high / 2
      g.fillStyle = theme.css('ground', 0.78); g.beginPath(); g.roundRect(x - a.wide / 2, top, a.wide, a.high, 6); g.fill()
      g.font = a.strong ? this.fs : this.f
      for (let i = 0; i < a.lines.length; i++) { g.fillStyle = theme.css(i ? 'ink2' : 'ink1'); g.fillText(a.lines[i], x, top + LINE * (i + 0.5) + 1.5) }
    }
  }
  at(px, py, reach) {
    let best = reach * reach, hit = null
    for (const a of this.list) { const d = ((a.x ?? 0) - px) ** 2 + ((a.y ?? 0) - py) ** 2; if (d < best) { best = d; hit = a } }
    if (!hit) return null
    const { node } = hit, mine = this.edges.filter((e) => e.a === hit || e.b === hit), [title, ...rest] = String(node.label ?? node.id).split('\n'), rows = rest.map((t) => ['', t])
    if (node.value !== undefined) rows.push(['Value', typeof node.value === 'number' ? num(node.value, 4) : String(node.value)])
    rows.push(['Connections', String(mine.length)])
    for (const e of mine.filter((q) => ok(q.v)).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3)) rows.push([`${e.a === hit ? 'to' : 'from'} ${String((e.a === hit ? e.b : e.a).node.label ?? (e.a === hit ? e.b : e.a).node.id).split('\n')[0]}`, num(e.v)])
    return { key: { id: node.id }, x: hit.x, y: hit.y, title, rows }
  }
}

export default {
  name: 'Graph',
  make: (box, env) => new Graph(box, env),
  high: (w, room) => clamp(w * (w < 480 ? 0.95 : 0.66), 220, room),
  words(view) {
    const nodes = view?.nodes ?? NONE, edges = view?.edges ?? NONE, name = (id) => String(nodes.find((n) => n.id === id)?.label ?? id).replace('\n', ', ')
    return nodes.length ? `${plural(nodes.length, 'node')} and ${plural(edges.length, 'connection')}.${view.lit?.length ? ` At work: ${view.lit.slice(0, 6).map(name).join('; ')}.` : ''}` : 'No graph yet.'
  },
  table(view) {
    const nodes = view?.nodes ?? NONE, count = new Map()
    for (const e of view?.edges ?? NONE) for (const id of [e[0], e[1]]) count.set(id, (count.get(id) ?? 0) + 1)
    return { head: ['Node', 'Value', 'Across', 'Up', 'Connections'], count: nodes.length, row: (i) => { const n = nodes[i]; return [String(n.label ?? n.id).replace('\n', ', '), typeof n.value === 'number' ? num(n.value, 4) : String(n.value ?? ''), num(n.x), num(n.y), String(count.get(n.id) ?? 0)] } }
  },
}
