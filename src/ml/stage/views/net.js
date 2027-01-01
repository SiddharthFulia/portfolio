// net: the layers of a network, what each unit says now, and the connections between them.
import { label, num, plural } from '../fmt.js'
import { Blend, clamp, halo, inTwo, ok, Pane, short, TAU } from '../paint.js'

const NONE = [], STRONG = 6, MOST = 14, SHOWN = 32

class Net extends Pane {
  constructor(box, env) { super(box, env); this.layers = NONE; this.joins = NONE }
  to(view, k) {
    const v = this.view = view ?? {}, was = this.layers, joined = this.joins
    this.layers = (v.layers ?? NONE).slice(0, 12).map((l, i) => {
      const act = was[i]?.act ?? new Blend(), list = l.act ?? NONE
      act.set(list, k)
      let most = 0
      for (const q of list) if (Math.abs(q) > most) most = Math.abs(q)
      const before = was[i] ? was[i].m0 + (was[i].m1 - was[i].m0) * k : most
      return { size: Math.max(0, l.size ?? list.length), label: l.label ?? '', act, m0: before || most, m1: most || before, shape: l.shape, signed: !!was[i]?.signed || Array.from(list).some((q) => q < 0) }
    })
    // Backward the numbers are slopes and not weights: another scale, so each pass has a greatest value of its own.
    const turned = v.pass === 'backward' !== (this.passed === 'backward')
    this.passed = v.pass
    this.joins = (v.weights ?? NONE).map((w, i) => {
      const old = joined[i], n = (w.rows ?? 0) * (w.cols ?? 0), values = old?.values ?? new Blend()
      values.set(w.values ?? NONE, turned ? 1 : k, n)
      if (turned) values.from.set(values.to)
      return { from: w.from, to: w.to, rows: w.rows ?? 0, cols: w.cols ?? 0, values, bins: old && old.bins.length === n ? old.bins : new Int8Array(n) }
    })
    let most = 0
    for (const j of this.joins) for (let i = 0; i < j.values.n; i++) { const q = Math.abs(j.values.to[i]); if (ok(q) && q > most) most = q }
    this.w0 = turned || !this.w1 ? most : this.w0 + (this.w1 - this.w0) * k; this.w1 = most
    this.fit() // the layers are new ones each time and need their places
  }
  // The names stand in one line. Where they don't fit: in two lines, then every second one a step lower, then both.
  fit() {
    const { w, h, layers, env } = this
    if (!w || !layers.length) return
    const key = `${w} ${h} ${layers.map((l) => l.label + l.size).join('|')}`, last = env.small ? 0 : h < 170 || !layers.some((l) => /\s/.test(l.label)) ? 2 : 3
    let way = key === this.key ? this.way : 0
    while (this.#place(way), way < last && layers.some((l) => l.label && l.name.some((s) => !s || (s.endsWith('…') && !l.label.endsWith('…'))))) way++
    this.key = key; this.way = way
  }
  #place(way) {
    const { w, h, layers, env } = this, n = layers.length, small = env.small, g = this.g, two = way % 2 === 1, steps = way > 1
    const foot = small ? 4 : [42, 57, 57, 87][way], top = small ? 4 : 10, high = Math.max(20, h - foot - top), fits = clamp(Math.floor(high / (small ? 9 : 21)), 3, MOST), tall = Math.max(...layers.map((l) => Math.min(fits, l.size || 1)))
    const r = this.r = clamp(Math.min(high / tall / 2.7, w / n / 5.5), 2.5, 13), side = small ? r + 3 : Math.max(r + 8, Math.min(64, w * 0.11))
    this.font1 = this.font(12.5, 600); this.font2 = this.font(12)
    const out = layers.at(-1), said = !small && Math.min(out.size, fits) <= 10 && out.size <= 10 && high / Math.max(1, out.size) > 15, right = said ? Math.max(side, r + 50) : side, room = n > 1 ? (w - side - right) / (n - 1) : w
    layers.forEach((l, i) => {
      l.seen = Math.min(l.size, SHOWN, l.size > fits ? fits - 1 : fits); l.x = n > 1 ? side + i * room : w / 2
      const gap = l.gap = Math.min(high / Math.max(1, l.seen + (l.size > l.seen ? 1 : 0)), r * 3.9); l.top = top + high / 2 - ((l.seen + (l.size > l.seen ? 1 : 0) - 1) * gap) / 2
      const wide = Math.min(room, i === 0 || i === n - 1 ? (side + room / 2 < 60 ? room : Math.min(room, side * 2 + 26)) : room) - 6
      const far = steps ? Math.min(room * 2 - 8, (i ? (i === n - 1 ? right : w) : side) + room - 4) : wide // the next name in the same line is two layers away
      g.font = this.font1; l.name = two ? inTwo(g, l.label, far) : [short(g, l.label, far)]; l.foot = steps && i % 2 === 0 ? (two ? 50 : 35) : 20; g.font = this.font2; const all = l.size.toLocaleString('en-US'); l.count = l.size > l.seen ? `${l.seen} of ${all}` : plural(l.size, 'unit'); if (this.wide(l.count, this.font2) > wide) l.count = all // the number alone is never cut
      l.values = said && l === out
    })
  }
  Y(l, i) { return l.top + i * l.gap }
  draw(k) {
    this.k = k
    const g = this.clear(), { theme, layers, r, view } = this
    if (!this.w || !layers.length || !r) return
    const most = (this.w0 + (this.w1 - this.w0) * k) || 1, o = this.hover
    g.lineCap = 'butt'
    for (const j of this.joins) this.#join(g, j, k, most, o)
    if (!this.joins.length) { g.strokeStyle = theme.css('ink1', 0.1); g.lineWidth = 1; g.beginPath(); for (let i = 1; i < layers.length; i++) { const a = layers[i - 1], b = layers[i]; for (let p = 0; p < a.seen; p++) for (let q = 0; q < b.seen; q++) { g.moveTo(a.x + r, this.Y(a, p)); g.lineTo(b.x - r, this.Y(b, q)) } } g.stroke() }
    if (view.pass && k < 1) this.#pulse(g, k)
    layers.forEach((l, i) => {
      const scale = (l.m0 + (l.m1 - l.m0) * k) || 1
      for (let u = 0; u < l.seen; u++) {
        const y = this.Y(l, u), q = u < l.act.n ? l.act.at(u, k) / scale : NaN
        g.beginPath(); g.arc(l.x, y, r, 0, TAU); g.fillStyle = theme.css('ground'); g.fill()
        if (ok(q)) { g.fillStyle = theme.css(q < 0 ? 'cool' : 'warm', clamp(Math.abs(q), 0, 1) * 0.94); g.fill() }
        g.strokeStyle = theme.css('ink1', 0.5); g.lineWidth = 1.25; g.stroke()
        if (ok(q) && q < 0 && r > 5) { g.strokeStyle = theme.css('ink1', 0.9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(l.x - r * 0.42, y); g.lineTo(l.x + r * 0.42, y); g.stroke() } // a minus, so that the sign is not told by colour alone
        if (l.values && ok(l.act.to[u])) { g.font = this.font2; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = theme.css('ink1'); g.fillText(l.said?.[u] ?? (l.said = Array.from(l.act.to, (v) => num(v, 2)))[u], l.x + r + 6, y) }
      }
      if (l.size > l.seen) { g.fillStyle = theme.css('ink2'); g.beginPath(); for (let d = -1; d < 2; d++) g.arc(l.x, this.Y(l, l.seen) + d * 5, 1.6, 0, TAU), g.closePath(); g.fill() }
      if (this.env.small) return
      const on = view.lit === i
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = this.font1; g.fillStyle = theme.css(on ? 'ink1' : 'ink2')
      l.name.forEach((line, j) => { const wide = this.wide(line, this.font1) / 2; g.fillText(line, clamp(l.x, wide + 1, this.w - wide - 1), this.h - l.foot - (l.name.length - 1 - j) * 15) })
      g.font = this.font2; g.fillStyle = theme.css('ink2'); g.fillText(l.count, clamp(l.x, this.wide(l.count, this.font2) / 2 + 1, this.w - this.wide(l.count, this.font2) / 2 - 1), this.h - 4)
      if (on) { g.strokeStyle = theme.css('main', 0.85); g.lineWidth = 1.75; g.beginPath(); g.roundRect(l.x - r - 6, l.top - r - 6, r * 2 + 12, (l.seen + (l.size > l.seen ? 1 : 0) - 1) * l.gap + r * 2 + 12, r + 6); g.stroke() }
    })
    if (o) halo(this, (q) => q.arc(layers[o.l].x, this.Y(layers[o.l], o.u), r + 1.5, 0, TAU))
  }
  // The connections in a few strengths for each sign, so that a thousand of them are a dozen strokes.
  #join(g, j, k, most, o) {
    const a = this.layers[j.from], b = this.layers[j.to], { theme, r } = this
    if (!a || !b) return
    const rows = Math.min(j.rows, a.seen), cols = Math.min(j.cols, b.seen), { bins } = j
    for (let p = 0; p < rows; p++) for (let q = 0; q < cols; q++) { const i = p * j.cols + q, v = j.values.at(i, k) / most, s = Math.min(STRONG, Math.ceil(Math.sqrt(Math.abs(v)) * STRONG)); bins[i] = !ok(v) || s < 1 ? 0 : v < 0 ? -s : s }
    const near = o && (o.l === j.from || o.l === j.to)
    for (let s = -STRONG; s <= STRONG; s++) {
      if (!s) continue
      const q0 = Math.abs(s) / STRONG
      for (let pass = near ? 0 : 1; pass < 2; pass++) {
        let any = false
        for (let p = 0; p < rows; p++) for (let q = 0; q < cols; q++) {
          if (bins[p * j.cols + q] !== s) continue
          const mine = near && ((o.l === j.from && o.u === p) || (o.l === j.to && o.u === q))
          if (near && mine !== (pass === 1)) continue
          if (!any) { any = true; g.beginPath() }
          const y0 = this.Y(a, p), y1 = this.Y(b, q), m = (b.x - a.x) * 0.45
          g.moveTo(a.x + r, y0); g.bezierCurveTo(a.x + m, y0, b.x - m, y1, b.x - r, y1)
        }
        if (any) { g.strokeStyle = theme.css(s < 0 ? 'cool' : 'warm', (near && !pass ? 0.12 : 1) * (0.07 + 0.72 * q0 * q0)); g.lineWidth = 0.6 + 2.6 * q0 * q0; g.stroke() }
      }
    }
  }
  // Light runs along the strong connections, the way the numbers go.
  #pulse(g, k) {
    const { theme, r, layers, view } = this, back = view.pass === 'backward', run = (back ? 1 - k : k) * (layers.length - 1)
    g.fillStyle = theme.css('main'); g.globalAlpha = Math.min(1, 4 * Math.min(k, 1 - k)); g.beginPath()
    for (const j of this.joins) {
      const a = layers[j.from], b = layers[j.to], t = run - j.from
      if (!a || !b || t <= 0 || t >= 1) continue
      let left = 40
      for (let s = STRONG; s > 1 && left > 0; s--) for (let p = 0; p < Math.min(j.rows, a.seen); p++) for (let q = 0; q < Math.min(j.cols, b.seen) && left > 0; q++) {
        if (Math.abs(j.bins[p * j.cols + q]) !== s) continue
        left--
        const y0 = this.Y(a, p), y1 = this.Y(b, q), m = (b.x - a.x) * 0.45, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t, x = c0 * (a.x + r) + c1 * (a.x + m) + c2 * (b.x - m) + c3 * (b.x - r), y = (c0 + c1) * y0 + (c2 + c3) * y1
        g.moveTo(x + 2.5, y); g.arc(x, y, 2.5, 0, TAU)
      }
    }
    g.fill(); g.globalAlpha = 1
  }
  at(px, py, reach) {
    let best = (reach + this.r) ** 2, hit = null
    this.layers.forEach((l, i) => { for (let u = 0; u < l.seen; u++) { const d = (l.x - px) ** 2 + (this.Y(l, u) - py) ** 2; if (d < best) { best = d; hit = { l: i, u } } } })
    if (!hit) return null
    const l = this.layers[hit.l], rows = [], back = this.view.pass === 'backward'
    if (hit.u < l.act.n) rows.push([back ? 'Slope' : 'Value', num(l.act.to[hit.u], 4)])
    const into = this.joins.find((j) => j.to === hit.l && hit.u < j.cols)
    if (into) { let m = 0; for (let p = 0; p < into.rows; p++) if (Math.abs(into.values.to[p * into.cols + hit.u]) > Math.abs(into.values.to[m * into.cols + hit.u])) m = p; rows.push([back ? 'Steepest slope into it' : 'Strongest weight into it', num(into.values.to[m * into.cols + hit.u])], ['from unit', String(m + 1)]) }
    return { key: hit, x: l.x, y: this.Y(l, hit.u), title: `${l.label || `Layer ${hit.l + 1}`}, unit ${hit.u + 1}`, rows }
  }
}

export default {
  name: 'Network',
  make: (box, env) => new Net(box, env),
  high: (w, room, view) => { const most = Math.max(1, ...(view?.layers ?? NONE).map((l) => Math.min(MOST, l.size ?? 1))); return clamp(most * 30 + 56, 190, Math.min(Math.max(room, 300), w * 1.05)) },
  legend: (view) => (view?.weights?.length || view?.layers?.some((l) => l.act) ? [{ tone: 'warm', line: true, text: 'Above 0' }, { tone: 'cool', line: true, text: 'Below 0' }] : []),
  words(view) {
    const l = view?.layers ?? NONE
    if (!l.length) return 'No network yet.'
    const out = l.at(-1).act
    return `A network of ${l.length} layers: ${l.map((q) => `${q.label || 'layer'} with ${plural(q.size ?? 0, 'unit')}`).join(', ')}.${view.pass ? ` The numbers run ${view.pass}.` : ''}${out?.length && out.length <= 10 ? ` It says ${Array.from(out, (v) => num(v)).join(', ')}.` : ''}`
  },
  table(view) { const all = (view?.layers ?? NONE).flatMap((l, i) => Array.from(l.act ?? NONE, (v, u) => [l.label || `Layer ${i + 1}`, String(u + 1), num(v, 4)])); return { head: ['Layer', 'Unit', view?.pass === 'backward' ? 'Slope' : 'Value'], count: all.length, row: (i) => all[i] } },
}
