// tree: questions from the top down, and what the leaves say. The branches are as thick as the share of rows that take them.
import { num, plural } from '../fmt.js'
import { clamp, halo, ok, Pane, short, TAU } from '../paint.js'
import { toneOf } from '../theme.js'

const NONE = []
const childrenOf = (nodes) => { const by = new Map(nodes.map((n) => [n.id, []])); let root = null; for (const n of nodes) { const p = n.parent ?? null; if (p !== null && by.has(p)) by.get(p).push(n); else root ??= n } return { by, root } }
/** Leaves stand side by side, a parent in the middle over its children: { list: [{ node, x, y, kids }], wide, deep }, in leaves and levels. */
function grow(nodes) {
  const { by, root } = childrenOf(nodes), list = []
  let leaf = 0, deep = 0
  const put = (node, y, up) => {
    const at = { node, x: 0, y, up, kids: NONE }
    list.push(at); deep = Math.max(deep, y)
    const kids = y < 40 ? by.get(node.id) : NONE
    at.kids = kids.map((c) => put(c, y + 1, at))
    at.x = kids.length ? (at.kids[0].x + at.kids.at(-1).x) / 2 : leaf++ + 0.5
    return at
  }
  if (root) put(root, 0, null)
  return { list, wide: Math.max(1, leaf), deep }
}
const winner = (share) => { let m = 0; for (let i = 1; i < share.length; i++) if (share[i] > share[m]) m = i; return m }

class Tree extends Pane {
  constructor(box, env) { super(box, env); this.list = NONE; this.spot = new Map() }
  to(view, k) {
    this.view = view ?? {}
    const nodes = this.view.nodes ?? NONE, old = this.spot
    if (nodes !== this.nodes) { this.nodes = nodes; const t = grow(nodes); this.list = t.list; this.wideAll = t.wide; this.deep = t.deep; this.all = Math.max(1, ...nodes.map((n) => n.n ?? 0)) }
    if (this.w) this.#lay()
    const spot = new Map()
    for (const a of this.list) { // new ones grow out of their parent
      const was = old.get(a.node.id), from = was ?? old.get(a.up?.node.id)
      a.born = !was && old.size > 0
      const fx = from ? from.fx + (from.tx - from.fx) * k : a.tx, fy = from ? from.fy + (from.ty - from.fy) * k : a.ty
      a.fx = fx; a.fy = fy
      spot.set(a.node.id, a)
    }
    this.spot = spot; this.lit = new Set(this.view.lit ?? NONE); this.path = new Set(this.view.path ?? NONE)
  }
  #lay() {
    const { w, h, list, env } = this, small = env.small, levels = this.deep + 1, step = h / levels, unit = w / this.wideAll
    const rows = Array.from({ length: levels }, () => [])
    for (const a of list) { a.tx = a.x * unit; a.ty = (a.y + 0.5) * step; rows[a.y].push(a) }
    const px = this.px = 12.5, f1 = this.f1 = this.font(px, 600), f2 = this.f2 = this.font(12), g = this.g
    for (const row of rows) { // how much room each one has beside its neighbours decides how much it says
      row.sort((a, b) => a.tx - b.tx)
      let free = w
      row.forEach((a, i) => { if (i) free = Math.min(free, a.tx - row[i - 1].tx) })
      for (const a of row) {
        const { node } = a, high = Math.min(50, step - 16), parts = String(node.split ?? '').match(/^(.+?)\s*([<>≤≥=].*)$/), kind = small || free < 46 || high < 22 ? 'dot' : free < 84 || high < 34 ? (parts && high >= 42 ? 'pair' : 'chip') : 'card'
        a.kind = kind
        if (kind === 'dot') { a.cw = a.ch = clamp(3 + 9 * Math.sqrt((node.n ?? 1) / this.all), 3.5, Math.max(4, Math.min(11, free * 0.42, step * 0.3))) * 2; continue }
        const text = String(node.split ?? node.label ?? ''), say = node.n !== undefined ? `${num(node.n)} ${node.n === 1 ? 'row' : 'rows'}` : ok(node.value) ? num(node.value) : ''
        const most = Math.min(free - 6, 168)
        let one = kind === 'chip' ? node.split ?? (ok(node.value) ? num(node.value, 2) : node.label ?? '') : text, two = kind === 'card' ? (node.split && ok(node.value) ? `${say} · ${num(node.value, 2)}` : say) : ''
        if (parts && (kind === 'pair' || (kind === 'card' && this.wide(text, f1) > most - 10))) [, one, two] = parts // a long question takes both lines
        g.font = f1; a.text = short(g, String(one), most - 10); g.font = f2; a.more = short(g, two, most - 10)
        a.cw = clamp(Math.max(this.wide(a.text, f1), this.wide(a.more, f2)) + 20, kind === 'card' ? 62 : 34, most); a.ch = kind === 'chip' ? Math.min(30, high) : high
        a.tx = clamp(a.tx, a.cw / 2 + 1, w - a.cw / 2 - 1)
      }
    }
  }
  fit() { if (this.w && this.view) { this.#lay(); for (const a of this.list) { a.fx = a.tx; a.fy = a.ty; a.born = false } } }
  X(a, k) { return a.fx + (a.tx - a.fx) * k }
  Y(a, k) { return a.fy + (a.ty - a.fy) * k }
  draw(k) {
    this.k = k
    const g = this.clear(), { theme, list, path, all } = this
    if (!this.w || !list.length) return
    g.lineCap = 'round'
    for (let pass = 0; pass < 2; pass++) for (const a of list) { // the way of one row comes on top
      if (!a.up) continue
      const on = path.has(a.node.id) && path.has(a.up.node.id)
      if (on !== (pass === 1)) continue
      const x0 = this.X(a.up, k), y0 = this.Y(a.up, k) + a.up.ch / 2, x1 = this.X(a, k), y1 = this.Y(a, k) - a.ch / 2, m = (y1 - y0) * 0.55
      g.globalAlpha = a.born ? k : 1; g.strokeStyle = on ? theme.css('main') : theme.css('ink2', 0.42); g.lineWidth = (on ? 1.5 : 0) + clamp(7 * Math.sqrt((a.node.n ?? all * 0.05) / all), 1, 7) * (on ? 0.8 : 1)
      g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x0, y0 + m, x1, y1 - m, x1, y1); g.stroke()
    }
    for (const a of list) this.#node(g, a, k)
    g.globalAlpha = 1
  }
  #node(g, a, k) {
    const { theme } = this, { node } = a, x = this.X(a, k), y = this.Y(a, k), top = node.share?.length ? winner(node.share) : -1, tone = node.tone ?? (top >= 0 ? toneOf(top) : 'main'), leaf = !a.kids.length
    g.globalAlpha = a.born ? Math.min(1, k * 1.6) : 1
    const shape = (q, by = 0) => { if (a.kind === 'dot') q.arc(x, y, a.cw / 2 + by, 0, TAU); else q.roundRect(x - a.cw / 2 - by, y - a.ch / 2 - by, a.cw + by * 2, a.ch + by * 2, Math.min(10, a.ch / 3) + by) }
    g.beginPath(); shape(g); g.fillStyle = theme.css('ground'); g.fill()
    if (a.kind === 'dot') { g.fillStyle = theme.css(tone, leaf ? 1 : 0.55); g.fill() } else {
      g.fillStyle = theme.css(leaf ? tone : 'ink1', leaf ? 0.2 : 0.06); g.fill(); g.strokeStyle = leaf ? theme.css(tone, 0.9) : theme.css('ink1', 0.2); g.lineWidth = leaf ? 1.5 : 1; g.stroke()
      const bar = node.share?.length > 1, two = !!a.more, mid = y - (bar ? 3 : 0)
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = theme.css('ink1'); g.font = this.f1; g.fillText(a.text, x, two ? mid - 7.5 : mid)
      if (two) { g.fillStyle = theme.css('ink2'); g.font = this.f2; g.fillText(a.more, x, mid + 8) }
      if (bar) this.#share(g, node.share, x - a.cw / 2 + 7, y + a.ch / 2 - 7, a.cw - 14)
    }
    if (this.lit.has(node.id)) halo(this, (q) => shape(q, 3))
    if (this.hover?.id === node.id) { g.strokeStyle = theme.css('ink1'); g.lineWidth = 1.5; g.beginPath(); shape(g, 1); g.stroke() }
  }
  // How mixed the rows of a node are: one line in the tones of the classes.
  #share(g, share, x, y, w) {
    let sum = 0
    for (const s of share) sum += s > 0 ? s : 0
    if (!(sum > 0)) return
    for (let i = 0; i < share.length; i++) { const q = (Math.max(0, share[i]) / sum) * w; if (q > 0.4) { g.fillStyle = this.theme.css(toneOf(i)); g.fillRect(x, y, Math.max(0.6, q - 1), 3) } x += q }
  }
  at(px, py, reach) {
    let best = null, near = 1e9
    for (const a of this.list) { const dx = Math.max(0, Math.abs(a.tx - px) - a.cw / 2), dy = Math.max(0, Math.abs(a.ty - py) - a.ch / 2), d = dx * dx + dy * dy; if (d < near) { near = d; best = a } }
    if (!best || near > (reach * 0.6) ** 2) return null
    const { node } = best, rows = []
    if (node.n !== undefined) rows.push(['Rows', num(node.n)])
    if (ok(node.value)) rows.push(['Value', num(node.value, 4)])
    if (node.share) { let sum = 0; for (const s of node.share) sum += s > 0 ? s : 0; node.share.forEach((s, i) => { if (i < 6 && ok(s)) rows.push([this.env.names?.classes?.[i] ?? `Class ${i + 1}`, `${Math.round((s / (sum || 1)) * 100)} %`]) }) }
    return { key: { id: node.id }, x: best.tx, y: best.ty, title: String(node.split ?? node.label ?? 'Node'), rows }
  }
}

export default {
  name: 'Tree',
  make: (box, env) => new Tree(box, env),
  high: (w, room, view) => { const { deep } = grow(view?.nodes ?? NONE); return clamp((deep + 1) * 74, 200, Math.max(room, 420)) },
  legend(view, names) { const n = Math.max(0, ...(view?.nodes ?? NONE).map((q) => q.share?.length ?? 0)); return n > 1 ? Array.from({ length: Math.min(8, n) }, (_, i) => ({ i, text: names?.classes?.[i] ?? `Class ${i + 1}` })) : [] },
  words(view) {
    const nodes = view?.nodes ?? NONE, { by, root } = childrenOf(nodes)
    if (!root) return 'No tree yet.'
    const leaves = nodes.filter((n) => !by.get(n.id).length), { deep } = grow(nodes)
    return `A tree with ${plural(nodes.length, 'node')}, ${leaves.length === 1 ? 'one leaf' : `${leaves.length} leaves`} and ${plural(deep, 'level')} of questions.${root.split ? ` The first question: ${root.split}.` : ''}`
  },
  table(view, names) {
    const nodes = view?.nodes ?? NONE, most = Math.min(6, Math.max(0, ...nodes.map((n) => n.share?.length ?? 0))), values = nodes.some((n) => ok(n.value)), place = new Map(nodes.map((n, i) => [n.id, i + 1]))
    return { head: ['Node', 'Under', 'Question or answer', 'Rows', ...(values ? ['Value'] : []), ...Array.from({ length: most }, (_, i) => names?.classes?.[i] ?? `Class ${i + 1}`)], count: nodes.length, row: (i) => { const n = nodes[i]; return [String(i + 1), String(place.get(n.parent) ?? ''), String(n.split ?? n.label ?? ''), num(n.n), ...(values ? [num(n.value, 4)] : []), ...Array.from({ length: most }, (_, j) => num(n.share?.[j]))] } }
  },
}
