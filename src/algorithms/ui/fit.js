// How a drawing stands on the screen, so that its sentence and its buttons are on it too.
// A drawing that is too high is drawn a little smaller, or its views stand in two columns, or
// (where the page is wide enough) its words and buttons stand beside it. What needs the least
// of that wins. A phone held sideways always has the words beside the drawing.
import { LAYOUTS, NARROW, rowsOf } from '../scene/layouts/index.js'
import { wide as letters } from '../scene/layouts/parts.js'
import { word } from '../scene/words.js'

export const SMALLEST = 0.82 // letters get no smaller than this
const SCALES = [1, 0.94, 0.88, SMALLEST], LARGE = [1.5, 1.25], LITTLE = [0.77, 0.72], GAP = 16 // larger only where a whole pane is there for it, and smaller only where it would have to be scrolled otherwise
const EVEN = [0.5, 0.58, 0.42, 0.66, 0.34], WIDE = [0.66, 0.58, 0.5, 0.42, 0.34]
const LAST = [0.54, 0.46, 0.72, 0.28] // only for what fits no other way
const FINE = Array.from({ length: 23 }, (_, i) => 0.5 + (i % 2 ? 0.02 : -0.02) * Math.ceil(i / 2) + 0.01) // the last try, at the smallest letters: some miss by a few pixels

// The sizes that library.css gives to what stands around the drawing.
const CLOSE = { label: 19, letter: 7.3, under: 10 }, OPEN = { label: 23, letter: 7.8, under: 26 }
const WORDS = 282, SHARE = 0.41
const PLACES = {
  wide: { pad: 20, edge: 20, look: OPEN, size: 17, line: 25.5, bar: 64 },
  narrow: { pad: 12, edge: 12, look: { ...OPEN, under: 22 }, size: 17, line: 25.5, bar: 68 },
  tight: { pad: 8, edge: 12, look: { label: 21, letter: 7.3, under: 16 }, size: 16, line: 22.5, bar: 60 }, // a phone that is low as well
  close: { pad: 10, edge: 16, look: { label: 21, letter: 7.3, under: 20 }, size: 16, line: 22.5 }, // a pane that is low (desk.css)
}
const BAR = 74, FLATTER = 62 // the buttons of a stage that fills a pane, with all their air
const LOW = 700, FLAT = 560, LEAST = 160 // no drawing can be laid out in less

// The height of a text that wraps, a little more rather than less.
const THIN = /[ijltfrI.,:;'’()|!1 ]/, FAT = /[mwMW]/, CAPITAL = /[A-Z]/
const long = (text) => [...text].reduce((sum, c) => sum + (THIN.test(c) ? 0.37 : FAT.test(c) ? 0.92 : CAPITAL.test(c) ? 0.68 : 0.59), 0)
function linesOf(text, wide, size) {
  let x = 0, n = 1
  for (const w of text.split(' ')) { const l = long(w) * size; if (x && x + l > wide) { n++; x = 0 } x += l + 0.34 * size }
  return n
}
const wrap = (widths, wide, gap) => { let x = 0, n = 1; for (const w of widths) { if (x && x + w > wide) { n++; x = 0 } x += w + gap } return n }

// What has words or numbers between its parts needs room for them, and its column gets as much as the other one can spare.
function least({ view, states }) {
  if (view.type === 'graph' || view.type === 'plane') return 190
  if (view.type === 'intervals') {
    const shared = states.some((s) => s.row && new Set(s.row.slice(0, s.bars.length)).size < s.bars.length) // several bars in one row: their times need room
    return Math.max(shared ? 190 : 0, ...states.map((s) => Math.max(0, ...s.bars.map((bar) => (bar[2] ? (word(bar[2]).length > 2 ? 200 : 160) : 0)))))
  }
  return view.type === 'tree' && states.some((s) => Object.values(s.notes ?? {}).some((x) => word(x).length > 4)) ? 260 : 0
}
// Is there room for the number between two points of a map?
const clear = (states, { at, r }) => states.every((s) => s.edges.every(([a, b, number]) => number === undefined || a === b || !at[a] || !at[b] || Math.hypot(at[a].x - at[b].x, at[a].y - at[b].y) - 2 * r > 14))
// And for the names above the columns of a table?
const apart = (states, { size, gap, head }) => states.every(({ top = [] }) => top.every((name, i) => !i || (letters(word(name), head) + letters(word(top[i - 1]), head)) / 2 + 2 <= size + gap))

function measure(parts) {
  const rows = rowsOf(parts), known = new Map(), needs = parts.map(least), all = parts.map((_, i) => i)
  const size = (i, w, k, { label, letter, under }) => {
    const key = `${i} ${w} ${k} ${label}`
    if (!known.has(key)) {
      const { view, states } = parts[i], plan = LAYOUTS[view.type].plan(states, w / k, view, view.type === 'row' ? rows : undefined)
      known.set(key, { high: plan.h * k + Math.ceil((view.label.length * letter) / w) * label + under, fits: (plan.full ?? plan.w) * k <= w + 1 && w >= needs[i] && (view.type !== 'graph' || clear(states, plan)) && (view.type !== 'grid' || apart(states, plan)) })
    }
    return known.get(key)
  }
  const high = (list, w, k, look) => list.reduce((sum, i) => sum + size(i, w, k, look).high, 0)
  // One above the other. On wide screens two small views may share a line.
  const one = (w, k, look, pairs) => {
    if (!pairs || w < 504) return high(all, w, k, look)
    let sum = 0
    for (let i = 0; i < parts.length; i++) {
      const two = NARROW.has(parts[i].view.type) && parts[i + 1] && NARROW.has(parts[i + 1].view.type), half = (w - 24) / 2
      sum += two ? Math.max(size(i, half, k, look).high, size(++i, half, k, look).high) : size(i, w, k, look).high
    }
    return sum
  }
  // The first view stays on the left. Neighbours stay together, if that is possible.
  const splits = all.slice(1).map((n) => all.slice(0, n))
  if (parts.length === 3) splits.push([0, 2])
  const open = (list) => list.some((i) => needs[i])
  const two = (w, k, look, shares, room) => {
    for (const left of splits) {
      const right = all.filter((i) => !left.includes(i)), here = open(left), there = open(right)
      const ok = (list, wide) => list.every((i) => size(i, wide, k, look).fits) && high(list, wide, k, look) <= room + 1
      const share = (shares ?? (here === there ? EVEN : WIDE)).map((x) => (there && !here ? 1 - x : x)).find((x) => ok(left, (w - GAP) * x) && ok(right, (w - GAP) * (1 - x)))
      if (share) return { share, left }
    }
    return null
  }
  // Where nothing fits: what has to be scrolled the least.
  const flattest = (w, k, look) => {
    let best = { high: one(w, k, look), left: null }
    for (const left of splits) for (const share of [...EVEN, ...LAST]) {
      const right = all.filter((i) => !left.includes(i)), a = (w - GAP) * share, b = (w - GAP) * (1 - share)
      if (!left.every((i) => size(i, a, k, look).fits) || !right.every((i) => size(i, b, k, look).fits)) continue
      const tall = Math.max(high(left, a, k, look), high(right, b, k, look))
      if (tall < best.high - 24) best = { high: tall, share, left }
    }
    return best
  }
  return { one, two, flattest, fits: (w, k, look) => all.every((i) => size(i, w, k, look).fits) }
}

const ROUNDS = [[null, SCALES], [LAST, SCALES], [FINE, [SMALLEST]]]

/** A phone held sideways: { scale, share, left }, `left` are the places of the views in the left column, null for one above the other. */
export function beside(parts, wide, height) {
  const { one, two } = measure(parts), width = Math.max(wide, LEAST)
  for (const room of [height - 20, height + 4]) { // at last without the edges above and below the drawing
    const single = SCALES.find((k) => one(width, k, CLOSE) <= room)
    if (single) return { scale: single, left: null }
    if (parts.length > 1) for (const [shares, scales] of ROUNDS) for (const scale of scales) {
      const found = two(width, scale, CLOSE, shares, room)
      if (found) return { scale, ...found }
    }
  }
  return { scale: SMALLEST, left: null, none: true }
}

const LETTERS = new Map([[1, 0], [0.94, 1], [0.88, 3], [SMALLEST, 8], [0.77, 20], [0.72, 24]]) // what smaller letters cost against the other ways

/** Everywhere else. `wide` is the width of the stage, `high` the height of the screen, `bar` what
    the navigation covers of it, `say` the longest sentence, `chips` the letters of each value,
    `tones` of each colour's meaning. `fill`: the stage is a pane of its own, `high` its height, and
    its buttons lie under everything.
    { side: words and buttons beside the drawing, sheet: they stay at the lower edge while a
    drawing that is too high passes, tight: less air, low: the meaning of the colours below the buttons,
    or with `fill` not there at all, scale, share, left } */
export function arrange(parts, { wide, high, bar, narrow, say, chips, tones, fill }) {
  const { one, two, flattest, fits } = measure(parts), close = fill && high < FLAT, tight = close || (narrow && high < LOW), foot = close ? FLATTER : fill ? BAR : 0, place = PLACES[close ? 'close' : tight ? 'tight' : narrow ? 'narrow' : 'wide'], { pad, look } = place, across = Math.max(wide - 2 * place.edge, LEAST)
  const text = pad + linesOf(say, across, place.size) * place.line + 8, values = !chips.length ? 0 : close ? 9 + wrap(chips.map((n) => Math.max(56, n * 8.5 + 26)), across, 6) * 33 - 6 : 14 + wrap(chips.map((n) => Math.max(64, n * 9 + 30)), across, 8) * 42 - 8
  const legend = tones.length ? (close ? 5 : 13) + wrap(tones.map((n) => n * 7.7 + 21), across, 18) * (close ? 25 : 28) : 0, free = high - bar - 2 * pad - text - (foot || place.bar) + look.under - 8 // the last view has nothing under it
  // What is there besides, and what it costs to go without.
  const over = narrow
    ? [[free - values, 0], [Math.min(free, free + bar - values + 12), 2], [free + bar, 10.5], [free + bar + pad + 6, 11.5]].map(([room, cost]) => ({ room, cost, low: true }))
    : [{ room: free - values - legend, cost: 0, low: false }, ...(fill ? [{ room: free - values, cost: 9, low: true }] : [{ room: free - values, cost: 1, low: true }, { room: free, cost: 5, low: true }])]
  const slim = wide - Math.max(WORDS, wide * SHARE) - 25, side = !narrow && wide >= 600 && { room: high - bar - 28 - foot, cost: 4, side: true }
  const tries = fill ? LARGE.map((k) => ({ ...over[0], k, width: across, look, cost: -k })) : []
  for (const k of fill ? [...SCALES, ...LITTLE] : SCALES) {
    const small = LETTERS.get(k)
    for (const w of [...over, ...(side ? [side] : [])]) {
      const at = { ...w, k, width: w.side ? slim : across, look: w.side ? CLOSE : look }
      tries.push({ ...at, cost: w.cost + small })
      if (parts.length > 1) ROUNDS.forEach(([shares, scales], n) => scales.includes(k) && tries.push({ ...at, shares, columns: true, cost: w.cost + small + (narrow ? 9 : w.side ? 3 : 4) + 2 * n }))
    }
  }
  for (const t of tries.sort((a, b) => a.cost - b.cost)) {
    const found = t.columns ? two(t.width, t.k, t.look, t.shares, t.room) : ((!t.side && t.k <= 1) || fits(t.width, t.k, t.look)) && one(t.width, t.k, t.look, !t.side) <= t.room && { left: null }
    if (found) return { side: !!t.side, sheet: false, tight, low: !!t.low, scale: t.k, ...found }
  }
  if (fill) {
    const { high: tall, ...found } = flattest(across, LITTLE[0], look)
    return { side: false, sheet: false, tight, low: true, scale: LITTLE[0], ...found, none: true, over: Math.round(tall - over.at(-1).room) }
  }
  return { side: !!side, sheet: !side, tight, low: true, scale: SMALLEST, left: null, none: true }
}
