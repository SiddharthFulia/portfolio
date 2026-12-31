// Things that come and go: stack, queue, items, map and set.
//   stack, queue   { cells, tone, at }      the last cell is the top, the first is the front
//   items          { cells, tone }          a plain list, in the order in which things were found
//   map            { pairs: [[key, value]], tone: { now: [key] } }
//   set            { cells, tone: { now: [value] } }
import { word } from '../words.js'
import { TAG, most, tones } from './parts.js'

const H = 38, GAP = 4, PAD = 6
const widthOf = (text, close = false) => (close ? Math.max(30, String(text).length * 8.4 + 11) : Math.max(38, String(text).length * 8.4 + 18))

// A queue moves on: what left at the front must not look as if every value changed.
function runs(states) {
  let first = 0, old = []
  return states.map((s) => {
    const now = s.cells.map((c) => JSON.stringify(c))
    let k = 0
    while (k < old.length && !old.slice(k).every((c, i) => c === now[i])) k++
    first += k
    old = now
    return first
  })
}

const tube = (open) => ({
  plan(states, W) {
    const long = (close) => most(states, (s) => s.cells.reduce((x, c) => x + widthOf(word(c), close) + GAP, 0))
    const close = long(false) + 2 * PAD > W, inside = long(close) // cells with less room beside the text, before all of it gets smaller
    const w = Math.max(W, inside + 2 * PAD)
    const start = open ? new Map(runs(states).map((x, i) => [states[i], x])) : null
    return { w, close, box: Math.min(w, Math.max(190, inside + 2 * PAD + 26)), start, h: H + 2 * PAD + TAG * (open ? 2 : 1) + 6 }
  },
  draw(s, p) {
    const tone = tones(s.tone), first = p.start?.get(s) ?? 0
    const out = [{ k: 'tube', t: 'tube', open, v: [0.75, 0.75, p.box - 1.5, H + 2 * PAD] }]
    let x = PAD + 1
    const middle = []
    s.cells.forEach((c, i) => {
      const w = widthOf(word(c), p.close)
      out.push({ k: `c${first + i}`, t: 'cell', text: word(c), size: 14, tone: tone(i), v: [x, PAD + 1, w, H] })
      middle.push(x + w / 2)
      x += w + GAP
    })
    const n = s.cells.length, foot = H + 2 * PAD + 2
    if (!n) out.push({ k: 'none', t: 'text', text: 'empty', size: 13, start: true, v: [PAD + 10, H / 2 + PAD + 5] })
    else if (!open) out.push({ k: 'top', t: 'tag', text: 'top', v: [middle[n - 1], foot] })
    else out.push({ k: 'front', t: 'tag', text: 'front', v: [middle[0], foot] }, { k: 'back', t: 'tag', text: 'back', v: [middle[n - 1], foot + (n === 1 ? TAG : 0)] })
    return out
  },
})
export const stack = tube(false)
export const queue = tube(true)

const chip = ([k, v]) => widthOf(word(k)) + (v === undefined ? 0 : widthOf(word(v)) - 8)
const chips = (read, none = 'empty', byPlace = false) => ({
  plan(states, W) {
    let lines = 1, widest = 0, some = false
    const over = new Set()
    for (const s of states) {
      if (some) over.add(s)
      some ||= read(s).length > 0
      let x = 0, n = 1
      for (const one of read(s)) { const w = chip(one); widest = Math.max(widest, w); if (x && x + w > W) { x = 0; n++ } x += w + 8 }
      lines = Math.max(lines, n)
    }
    return { over, w: Math.max(W, widest), lines, W, h: lines * (H + 8) - 2 }
  },
  draw(s, p) {
    const tone = tones(s.tone), out = []
    let x = 0, y = 1
    for (const [i, [k, v]] of read(s).entries()) {
      const kw = widthOf(word(k)), w = chip([k, v]), id = byPlace ? i : word(k)
      if (x && x + w > p.W) { x = 0; y += H + 8 }
      out.push({ k: `k${id}`, t: v === undefined ? 'cell' : 'pair', text: word(k), value: v === undefined ? undefined : word(v), split: kw, size: 14, tone: tone(id), v: [x + 1, y, w - 2, H] })
      x += w + 8
    }
    if (!out.length) out.push({ k: 'none', t: 'text', text: none === 'none yet' && p.over.has(s) ? 'none' : none, size: 13, start: true, v: [2, H / 2 + 6] })
    return out
  },
})
export const map = chips((s) => (Array.isArray(s.pairs) ? s.pairs : Object.entries(s.pairs ?? {})))
export const set = chips((s) => s.cells.map((c) => [c]))
export const items = chips((s) => s.cells.map((c) => [c]), 'none yet', true)
