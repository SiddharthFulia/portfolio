// tokens: words in rows, filled by how much they count, with lines between those that look at each other.
import { num } from '../fmt.js'
import { clamp, ok, Pane, short } from '../paint.js'
import { TONES } from '../theme.js'

const TURN = 0.4 // of a change: until then the old words leave, from then on the new ones come
const NONE = [], SIZES = [20, 18, 16, 15, 14, 13, 12, 11, 10]

// The widths are measured with the font of the page, before there is a canvas on it.
let ruler
function measure(text, px) {
  ruler ??= document.createElement('canvas').getContext('2d')
  const font = `500 ${px}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-sans') || 'sans-serif'}`
  if (ruler.font !== font) ruler.font = font
  return ruler.measureText(text).width
}
const shown = (t) => String(t.text ?? '').replace(/\n/g, '↵') || '␣'
/** Puts all words into lines: { high, list: [{ row, i, x, y, w, text }] }. */
function arrange(view, w, px, small, more = 0) {
  const pad = small ? 5 : 9, high = px + (small ? 9 : 17), gap = small ? 4 : 6, rows = view?.rows ?? NONE, linked = (view?.links?.length ?? 0) > 0, list = []
  // Single signs all get the same width: rows of them stand exactly below each other, and a sign that changes moves nothing.
  let even = 0
  if (rows.every((row) => (row.items ?? NONE).every((t) => String(t.text ?? '').length <= 2))) for (const row of rows) for (const t of row.items ?? NONE) even = Math.max(even, Math.ceil(measure(shown(t), px)))
  let y = 0
  rows.forEach((row, r) => {
    if (row.label && !small) { list.push({ row: r, i: -1, x: 1, y: y + 9, text: row.label }); y += 22 }
    let x = 0
    ;(row.items ?? NONE).forEach((t, i) => {
      const text = shown(t), wide = Math.min(w, (even || Math.ceil(measure(text, px))) + pad * 2)
      if (x > 0 && x + wide > w) { x = 0; y += high + gap }
      list.push({ row: r, i, x, y, w: wide, h: high, text })
      x += wide + gap
    })
    y += high + (r < rows.length - 1 ? (linked ? clamp(w * 0.1, 34, 78) + more : 16) : 0)
  })
  return { high: y, list, px }
}

class Tokens extends Pane {
  constructor(box, env) { super(box, env); this.chips = NONE; this.leaving = NONE; this.links = NONE }
  to(view, k) {
    const old = new Map(this.chips.map((c) => [`${c.row} ${c.i}`, c])), links = new Map(this.links.map((l) => [l.key, l]))
    this.view = view ?? {}
    const px = this.px, before = this.chips, now = this.k ?? 1
    if (this.w) this.#arrange()
    // Words glide only when the text moves as a whole (a longer one leaves at the top). Whatever else changes its place fades out first and comes in afterwards:
    // on their way words would lie on each other.
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? 0, same = (c) => { const was = old.get(`${c.row} ${c.i}`); return was && was.text === c.text && px === this.px ? was : null }
    const pairs = this.chips.filter((c) => c.i >= 0).map((c) => [c, same(c)]).filter(([, was]) => was), whole = pairs.length * 2 > Math.max(before.length, this.chips.length)
    const dx = whole ? middle(pairs.map(([c, was]) => c.x - was.x)) : 0, dy = whole ? middle(pairs.map(([c, was]) => c.y - was.y)) : 0, stay = new Set()
    for (const c of this.chips) {
      const key = `${c.row} ${c.i}`, was = old.get(key), still = was && px === this.px && Math.abs(c.x - was.x) < 1 && Math.abs(c.y - was.y) < 1 && Math.abs((c.w ?? 0) - (was.w ?? 0)) < 1 // the same place: only the sign on it changes
      if (still || (same(c) && Math.abs(c.x - was.x - dx) < 1 && Math.abs(c.y - was.y - dy) < 1)) stay.add(was); else old.delete(key)
    }
    const quick = this.ms < 260 // a run that plays fast would never let a word come in fully
    this.leaving = quick ? NONE : before.filter((c) => !stay.has(c)).map((c) => ({ ...c, x: this.X(c, now), y: this.Y(c, now) }))
    for (const c of this.chips) {
      const t = this.view.rows[c.row].items?.[c.i], was = old.get(`${c.row} ${c.i}`)
      c.to = ok(t?.value) ? t.value : 0; c.from = was ? was.from + (was.to - was.from) * k : 0; c.tone = t?.tone; c.valued = ok(t?.value); c.born = !was && !quick && before.length > 0
      if (was) { c.x0 = was.x0 + (was.x - was.x0) * k; c.y0 = was.y0 + (was.y - was.y0) * k }
    }
    let most = 1e-9
    const all = (this.view.links ?? NONE).slice(0, 600)
    for (const l of all) most = Math.max(most, Math.abs(l[4] ?? 1))
    const spot = new Map(this.chips.map((c) => [`${c.row} ${c.i}`, c]))
    this.links = all.map((l) => { const key = `${l[0]} ${l[1]} ${l[2]} ${l[3]}`, was = links.get(key); links.delete(key); return { key, a: spot.get(`${l[0]} ${l[1]}`), b: spot.get(`${l[2]} ${l[3]}`), from: was ? was.from + (was.to - was.from) * k : 0, to: Math.abs(l[4] ?? 1) / most, v: l[4] } }).filter((l) => l.a && l.b)
  }
  #arrange() {
    // As large as the box allows; what is still too long is cut at its lower edge.
    let best = null
    for (const px of this.env.small ? [11, 9, 8] : SIZES) { best = arrange(this.view, this.w - 2, px, this.env.small); if (best.high <= this.h) break }
    const gaps = this.view.links?.length ? (this.view.rows?.length ?? 1) - 1 : 0, left = this.h - best.high, g = this.g
    if (gaps > 0 && left > 30) best = arrange(this.view, this.w - 2, best.px, this.env.small, Math.min(110, (left * 0.6) / gaps)) // longer lines are easier to follow
    // What is longer than the box keeps its end in sight: the newest words stand there, the oldest leave at the top.
    const down = best.high > this.h ? this.h - best.high - 1 : (this.h - best.high) / 2, over = Math.max(0, (this.w - 2 - Math.max(0, ...best.list.map((c) => (c.i < 0 ? 0 : c.x + c.w)))) / 2)
    this.px = best.px
    g.font = this.font(best.px, 500)
    const room = this.w - 20
    this.chips = best.list.map((c) => ({ ...c, x: c.x + 1 + over, y: c.y + down, x0: c.x + 1 + over, y0: c.y + down, text: c.i < 0 ? c.text : short(g, c.text, room, true) }))
  }
  fit() { if (this.view && this.w) { const v = this.view; this.chips = NONE; this.links = NONE; this.to(v, 1); this.leaving = NONE; for (const c of this.chips) { c.from = c.to; c.born = false } for (const l of this.links) l.from = l.to } }
  X(c, k) { return c.x0 + (c.x - c.x0) * k }
  Y(c, k) { return c.y0 + (c.y - c.y0) * k }
  draw(k) {
    this.k = k
    const g = this.clear(), { theme, hover } = this
    if (!this.w) return
    const mine = (l) => hover && ((l.a.row === hover.row && l.a.i === hover.i) || (l.b.row === hover.row && l.b.i === hover.i))
    for (const l of this.links) {
      const q = l.from + (l.to - l.from) * k, on = mine(l), a = l.a, b = l.b, down = b.y >= a.y
      if (q < 0.02) continue
      const x0 = this.X(a, k) + a.w / 2, x1 = this.X(b, k) + b.w / 2, y0 = this.Y(a, k) + (down ? a.h : 0), y1 = this.Y(b, k) + (down ? 0 : b.h), bend = a.row === b.row ? -26 : (y1 - y0) * 0.5
      g.strokeStyle = theme.css('main', hover && !on ? 0.05 : 0.1 + 0.75 * q); g.lineWidth = 0.75 + 3.25 * q; g.beginPath()
      if (a.row === b.row) { g.moveTo(x0, this.Y(a, k)); g.bezierCurveTo(x0, this.Y(a, k) + bend, x1, this.Y(b, k) + bend, x1, this.Y(b, k)) } else { g.moveTo(x0, y0); g.bezierCurveTo(x0, y0 + bend, x1, y1 - bend, x1, y1) }
      g.stroke()
    }
    const font = this.font(this.px, 500), strong = this.font(this.px, 650), name = this.font(12.5, 500)
    g.textBaseline = 'middle'
    if (k < TURN) for (const c of this.leaving) { // what goes, goes first
      g.globalAlpha = (1 - k / TURN) * (c.i < 0 ? +(c.y > 4) : clamp((c.y + c.h * 0.5) / (c.h * 0.5), 0, 1))
      if (c.i < 0) { g.font = name; g.textAlign = 'left'; g.fillStyle = theme.css('ink2'); g.fillText(c.text, c.x, c.y); continue }
      g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, Math.min(9, c.h * 0.32)); g.fillStyle = theme.css('ink1', 0.065); g.fill(); if (c.valued) { g.fillStyle = theme.css('main', 0.5 * clamp(c.to, 0, 1)); g.fill() }
      g.font = font; g.textAlign = 'center'; g.fillStyle = theme.css('ink1'); g.fillText(c.text, c.x + c.w / 2, c.y + c.h / 2 + 0.5)
    }
    g.globalAlpha = 1
    for (const c of this.chips) {
      const gone = clamp(-this.Y(c, k) / (c.i < 0 ? 4 : c.h * 0.5), 0, 1)
      if (gone === 1) continue
      g.globalAlpha = 1 - gone
      if (c.born) { const come = clamp((k - TURN) / (1 - TURN), 0, 1); if (!come) { g.globalAlpha = 1; continue } g.globalAlpha *= come }
      if (c.i < 0) { const y = this.Y(c, k); g.font = name; g.textAlign = 'left'; g.fillStyle = theme.css('ground', 0.85); g.fillRect(c.x - 3, y - 9, this.wide(c.text, name) + 6, 18); g.fillStyle = theme.css('ink2'); g.fillText(c.text, c.x, y); g.globalAlpha = 1; continue }
      const x = this.X(c, k), y = this.Y(c, k), q = clamp(c.from + (c.to - c.from) * k, 0, 1), tone = c.tone && c.tone !== 'quiet' ? c.tone : null, round = Math.min(9, c.h * 0.32)
      g.beginPath(); g.roundRect(x, y, c.w, c.h, round); g.fillStyle = theme.css('ground'); g.fill(); g.fillStyle = theme.css('ink1', 0.065); g.fill()
      if (c.valued) { g.fillStyle = theme.css('main', 0.5 * q); g.fill() }
      if (tone) {
        g.fillStyle = theme.css(tone, 0.2); g.fill(); g.strokeStyle = theme.css(tone); g.lineWidth = 1.5; g.beginPath(); g.roundRect(x + 0.75, y + 0.75, c.w - 1.5, c.h - 1.5, round); g.stroke()
        if (TONES.includes(tone)) { g.lineWidth = 3; g.beginPath(); const u = (TONES.indexOf(tone) % 4) + 1, s = Math.min(8, (c.w - 12) / u); for (let i = 0; i < u; i++) { const m = x + c.w / 2 + (i - (u - 1) / 2) * s; g.moveTo(m - s * 0.28, y + c.h - 4); g.lineTo(m + s * 0.28, y + c.h - 4) } g.stroke() } // as many strokes as the number of its tone
      }
      if (hover && hover.row === c.row && hover.i === c.i) { g.strokeStyle = theme.css('ink1'); g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, c.w, c.h, round); g.stroke() }
      g.font = tone ? strong : font; g.textAlign = 'center'; g.fillStyle = theme.css(c.tone === 'quiet' ? 'ink2' : 'ink1'); g.fillText(c.text, x + c.w / 2, y + c.h / 2 + 0.5)
      g.globalAlpha = 1
    }
  }
  at(px, py) {
    const c = this.chips.find((q) => q.i >= 0 && q.y >= 0 && px >= q.x - 3 && px <= q.x + q.w + 3 && py >= q.y - 4 && py <= q.y + q.h + 4)
    if (!c) return null
    const t = this.view.rows[c.row].items[c.i], rows = [], name = (q) => this.view.rows[q.row].items[q.i].text
    if (ok(t.value)) rows.push(['Value', num(t.value)])
    for (const l of this.links.filter((q) => q.a === c || q.b === c).sort((a, b) => b.to - a.to).slice(0, 4)) rows.push([name(l.a === c ? l.b : l.a), num(l.v ?? 1)])
    return { key: { row: c.row, i: c.i }, x: c.x + c.w / 2, y: c.y + c.h / 2, title: String(t.text ?? ''), rows }
  }
}

export default {
  name: 'Words',
  raw: true, // words are shown as they are, 10000 stays 10000
  make: (box, env) => new Tokens(box, env),
  high: (w, room, view) => Math.max(60, Math.ceil(arrange(view, w - 2, w < 420 ? 14 : 15, false).high) + 4),
  words(view) {
    const rows = view?.rows ?? NONE, links = [...(view?.links ?? NONE)].sort((a, b) => (b[4] ?? 1) - (a[4] ?? 1)).slice(0, 3), text = (r, i) => rows[r]?.items?.[i]?.text ?? ''
    return rows.length ? `${rows.map((r, i) => `${r.label || `Row ${i + 1}`}: ${(r.items ?? NONE).slice(0, 40).map((t) => t.text).join(' ')}`).join('. ')}.${links.length ? ` Strongest links: ${links.map((l) => `${text(l[0], l[1])} to ${text(l[2], l[3])}`).join(', ')}.` : ''}` : 'No words yet.'
  },
  table(view) { const all = (view?.rows ?? NONE).flatMap((r, i) => (r.items ?? NONE).map((t, j) => [`${r.label || `Row ${i + 1}`}, ${j + 1}`, String(t.text ?? ''), ok(t.value) ? num(t.value) : ''])); return { head: ['Place', 'Word', 'Value'], count: all.length, row: (i) => all[i] } },
}
