// bars: one line for each thing, as long as its value. Plain elements: the browser glides them.
import { label, num, plural } from '../fmt.js'

const TOP = 60, AIR = 4, RULE = 20
/** How wide the column of names may become: as in stage.css. */
const roomOf = (w) => Math.max(w * 0.42, Math.min(w - 170, w * 0.55))
/** About how high a name stands. Each number counts as four signs, so that the box stays as it is while the numbers change. */
const about = (q, room) => Math.ceil((label(q.label ?? '').replace(/[\d.,]+/g, '0000').length * 7.3) / room) * 16 + AIR
const make = (tag, cls, to) => { const e = document.createElement(tag); e.className = cls; to?.append(e); return e }

class Bars {
  constructor(box, env, host) { this.box = box; this.env = env; this.host = host; this.rows = []; this.lo = 0; this.hi = 0; this.hover = null; this.list = make('div', 'mls-bars', box); if (env.small) this.list.dataset.small = '' }
  size(w, h) { this.anew ||= w !== this.w; this.w = w; this.h = h; this.#crowd() }
  look() { this.anew = true; this.#crowd() } // also when the fonts have come
  draw() {}
  to(view) {
    const items = (view?.items ?? []).slice(0, TOP), { list, rows } = this
    this.items = items; this.full = view?.items ?? []
    if (rows.length !== items.length) this.anew = true
    while (rows.length > items.length) rows.pop().line.remove()
    while (rows.length < items.length) {
      const line = make('div', 'mls-bar', list), name = make('span', 'mls-bar-name', line), track = make('span', 'mls-bar-track', line)
      const r = { line, name, track, fill: make('i', 'mls-bar-fill', track), span: make('i', 'mls-bar-span', track), zero: make('i', 'mls-bar-zero', track), value: make('span', 'mls-bar-value', line) }
      line.dataset.i = rows.length
      rows.push(r)
    }
    // The scale only grows, so that a bar that gets longer is a value that gets greater.
    let lo = Math.min(this.lo, 0), hi = Math.max(this.hi, 0)
    if (this.keys !== items.length) { lo = hi = 0; this.keys = items.length }
    for (const q of items) for (const v of [q.value, q.low, q.high]) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v }
    if (Number.isFinite(view?.limit)) { if (view.limit >= 0) hi = Math.max(hi, view.limit); else lo = Math.min(lo, view.limit) }
    if (Number.isFinite(view?.line?.value)) { lo = Math.min(lo, view.line.value); hi = Math.max(hi, view.line.value) }
    if (!(hi > lo)) hi = lo + 1
    this.lo = lo; this.hi = hi
    const tiny = Math.max(-lo, hi) * 1e-9 // beside a bar of 50,000 a value of 3·10⁻¹¹ is only what the calculation rounds
    const at = (v) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100, zero = at(0)
    list.style.setProperty('--zero', `${zero}%`)
    items.forEach((q, i) => {
      const r = rows[i], v = Number.isFinite(q.value) ? q.value : 0, a = at(v), text = num(Math.abs(q.value) < tiny ? 0 : q.value)
      if (r.label !== q.label) { r.label = q.label; this.anew = true; r.name.textContent = r.name.title = label(q.label) }
      if (r.text !== text) r.value.textContent = r.text = text
      r.fill.style.setProperty('--tone', `var(--ml-${q.tone ?? (lo < 0 ? (v < 0 ? 'cool' : 'warm') : 'main')})`)
      r.fill.style.clipPath = v < 0 ? `inset(0 ${100 - zero}% 0 ${a}% round 4px 0 0 4px)` : `inset(0 ${100 - a}% 0 ${zero}% round 0 4px 4px 0)`
      const span = Number.isFinite(q.low) && Number.isFinite(q.high)
      r.span.hidden = !span
      if (span) { r.span.style.left = `${at(q.low)}%`; r.span.style.width = `${Math.max(0, at(q.high) - at(q.low))}%` }
    })
    if (Number.isFinite(view?.line?.value)) {
      this.rule ??= make('div', 'mls-bar-rule', list)
      this.rule.style.setProperty('--at', at(view.line.value) / 100); this.rule.dataset.label = `${view.line.label ?? ''} ${num(view.line.value)}`.trim()
    } else if (this.rule) { this.rule.remove(); this.rule = null }
    this.more ??= make('p', 'mls-more', this.box)
    this.more.hidden = this.full.length <= TOP; this.more.textContent = `and ${plural(this.full.length - TOP, 'more', 'more')} in the table`
    this.#crowd()
  }
  // Many bars in a low box stand closer together. A long name goes over several lines and its row is as high as it needs.
  #crowd() {
    const { h, rows, env } = this
    if (!h || !rows.length) return
    if (this.anew && !env.small) { for (const r of rows) r.need = r.name.offsetHeight + AIR; this.anew = !this.list.offsetHeight }
    const least = env.small ? 6 : 22, room = h - (this.rule ? RULE : 0)
    let line = Math.max(least, Math.min(34, Math.floor(room / rows.length)))
    if (!env.small) while (line > least && rows.reduce((sum, r) => sum + Math.max(line, r.need), 0) > room) line--
    if (line !== this.line) this.list.style.setProperty('--line', `${this.line = line}px`)
  }
  at(px, py) {
    const b = this.box.getBoundingClientRect(), y = b.top + py
    const i = this.rows.findIndex(({ line }) => { const r = line.getBoundingClientRect(); return y >= r.top && y < r.bottom })
    if (i < 0) return null
    const q = this.items[i], r = this.rows[i].track.getBoundingClientRect(), rows = [['Value', num(q.value, 4)]]
    if (Number.isFinite(q.low) && Number.isFinite(q.high)) rows.push(['From', num(q.low)], ['To', num(q.high)])
    return { key: { i }, x: Math.min(px, r.right - b.left), y: this.rows[i].line.getBoundingClientRect().top - b.top + 14, title: String(q.label ?? ''), rows }
  }
  point() { this.rows.forEach((r, i) => r.line.toggleAttribute('data-lit', this.hover?.i === i)) }
  end() { this.list.remove(); this.more?.remove() }
}

export default {
  name: 'Values',
  make: (box, env, host) => new Bars(box, env, host),
  own: true,       // as high as its lines
  high: (w, room, view, { small } = {}) => {
    const line = w < 420 ? 33 : 30, items = view?.items?.length ? view.items.slice(0, TOP) : [{}], names = roomOf(w)
    return items.reduce((sum, q) => sum + Math.max(line, small ? 0 : Math.min(4 * 16 + AIR, about(q, names))), 4) + (Number.isFinite(view?.line?.value) ? RULE : 0)
  },
  words: (view) => { const q = view?.items ?? []; return q.length ? `${plural(q.length, 'bar')}. ${q.slice(0, 12).map((b) => `${b.label ?? 'No name'}: ${num(b.value)}`).join('. ')}.` : 'No bars yet.' },
  table: (view) => { const q = view?.items ?? [], span = q.some((b) => Number.isFinite(b.low)); return { head: ['Name', 'Value', ...(span ? ['From', 'To'] : [])], count: q.length, row: (i) => [String(q[i].label ?? ''), num(q[i].value, 4), ...(span ? [num(q[i].low), num(q[i].high)] : [])] } },
}
