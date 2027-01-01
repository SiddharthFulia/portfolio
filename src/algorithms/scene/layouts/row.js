// An array or a string: { cells, at: { i: 3 }, tone, span: { window: [2, 5] }, shift, ids }
// Among bars a frame can have a height of its own: span: { poster: [1, 4, 'now', [0, 3]] } reaches from 0 to 3.
import { word } from '../words.js'
import { TAG, clamp, fitting, laneCount, lanes, longest, most, tones } from './parts.js'

const GAP = 4
const list = (cells) => (typeof cells === 'string' ? [...cells] : cells ?? [])

// Which cell is which from step to step: when the same values only changed places,
// each one is followed to its new place, so a swap is seen as a swap.
export function follow(states) {
  let ids = [], cells = [], next = 0
  return states.map((s) => {
    const now = list(s.cells)
    if (s.ids) { ids = s.ids; cells = now; return ids }
    if (now.length !== ids.length) {
      ids = now.map((_, i) => ids[i] ?? `n${next++}`)
    } else {
      const moved = now.map((_, i) => i).filter((i) => now[i] !== cells[i])
      const free = new Set(moved)
      const from = moved.map((i) => {
        const j = [...free].filter((q) => cells[q] === now[i]).sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0]
        free.delete(j)
        return j
      })
      if (moved.length && from.every((j) => j !== undefined)) {
        const old = ids
        ids = [...ids]
        moved.forEach((i, n) => { ids[i] = old[from[n]] })
      }
    }
    cells = now
    return ids
  })
}

// Frames around cells stand one level apart, but names that never come in the same step share a level.
function levels(states) {
  const level = new Map(), steps = states.map((s) => Object.entries(s.span ?? {}).filter(([, [a, b]]) => b >= a).map(([name]) => name))
  for (const name of new Set(states.flatMap((s) => Object.keys(s.span ?? {})))) {
    const taken = new Set(steps.filter((x) => x.includes(name)).flat().map((x) => level.get(x)))
    let n = 0
    while (taken.has(n)) n++
    level.set(name, n)
  }
  return level
}

const slotsOf = (states) => Math.max(1, most(states, (s) => Math.max(list(s.cells).length + (s.shift ?? 0), ...Object.values(s.at ?? {}).map((i) => (i ?? -1) + 1))))
const shifted = (states) => states.some((s) => s.shift !== undefined)

/** In a picture that is too wide: may this row stay where it can be read, while the longer ones are pushed sideways?
    Not if it is moved along another one or is the one below that, and not if it has almost as many places as a
    row that is too wide: numbers and their sums stand place under place. `room` is the number of places that fit. */
function stands(states, own, room) {
  const n = slotsOf(states), still = own.filter((x) => !shifted(x))
  if (n > room || shifted(states) || (still.length < own.length && n === Math.max(...still.map(slotsOf)))) return false
  return own.every((x) => slotsOf(x) <= room || slotsOf(x) - n > 2)
}

export const row = {
  plan(states, W, { bars = false, index = true } = {}, rows = states) {
    const all = states.map((s) => list(s.cells))
    const ends = rows.flatMap((s) => Object.values(s.at ?? {}).filter((i) => i !== null && i !== undefined))
    const before = ends.includes(-1) ? 1 : 0
    const slots = before + slotsOf(rows)
    const letters = most(rows, (s) => longest(list(s.cells)))
    const room = (W - (slots - 1) * GAP) / slots, usual = Math.max(28, letters * 8 + 10)
    const crowd = most(rows, (s) => Object.values(s.at ?? {}).filter((i) => i !== null && i !== undefined).length) > 2 // three names need the room
    const least = !crowd && room >= Math.max(24, letters * 8 + 8) ? Math.min(room, usual) : usual // a little narrower where the whole row then fits, else it scrolls
    const w = clamp(room, least, Math.max(least, 50))
    const h = bars ? 128 : clamp(w, 36, 48)
    const total = slots * w + (slots - 1) * GAP
    const spans = levels(states)
    const top = (spans.size ? Math.max(...spans.values()) + 1 : 0) * 20 + (index && !bars ? 17 : 0) + (bars ? 18 : 0)
    const ids = new Map(follow(states).map((x, i) => [states[i], x]))
    const full = Math.max(W, total), stays = total > W + 2 && !!rows.own && stands(states, rows.own, Math.floor((W + GAP) / (w + GAP)) - before), w0 = stays ? W : full
    return {
      w: w0, full, cell: w, tall: h, top, spans, ids, bars, index, before,
      left: (stays ? 0 : (w0 - total) / 2) + before * (w + GAP),
      high: bars ? Math.max(1, ...all.flat().filter((x) => typeof x === 'number')) : 0,
      size: fitting(clamp(w * 0.4, 13, 16), letters, w),
      h: top + h + (bars && index ? 18 : 0) + laneCount(states) * TAG + 8,
    }
  },
  draw(s, p) {
    const cells = list(s.cells), tone = tones(s.tone), ids = p.ids.get(s) ?? cells.map((_, i) => `n${i}`)
    const shift = s.shift ?? 0
    const x = (i) => p.left + (i + shift) * (p.cell + GAP)
    const out = [], above = [], high = (value) => (value / p.high) * (p.tall - 4)
    Array.from(p.spans).forEach(([name, n], i) => {
      const [a, b, look, reach] = s.span?.[name] ?? []
      if (a === undefined || b < a) return
      if (reach && p.bars) { out.push({ k: `n-${name}`, t: 'band', text: name, frame: 'name', v: [x(a) - 4, n * 20, x(b) - x(a) + p.cell + 8, 20] }); return }
      out.push({ k: `s-${name}`, t: 'band', text: name, tone: look ?? ['now', 'pair', 'kept'][i % 3], v: [x(a) - 4, n * 20, x(b) - x(a) + p.cell + 8, p.top + p.tall + 4 - n * 20] })
    })
    cells.forEach((value, i) => {
      if (p.bars) {
        const h = Math.max(3, high(value))
        out.push({ k: ids[i], t: 'cell', round: h < 20 ? 3 : 8, tone: tone(i), v: [x(i), p.top + p.tall - h, p.cell, h] })
        above.push({ k: `v${ids[i]}`, t: 'text', text: word(value), size: 13, strong: true, v: [x(i) + p.cell / 2, p.top + p.tall - h - 7] })
      } else out.push({ k: ids[i], t: 'cell', text: word(value), size: p.size, tone: tone(i), v: [x(i), p.top, p.cell, p.tall] })
    })
    if (p.bars) for (const [name, [a, b, look, reach]] of Object.entries(s.span ?? {})) {
      if (reach && b >= a) out.push({ k: `f-${name}`, t: 'band', tone: look ?? 'now', frame: 'size', v: [x(a), p.top + p.tall - high(reach[1]), x(b) - x(a) + p.cell, Math.max(2, high(reach[1]) - high(reach[0]))] })
    }
    out.push(...above)
    if (p.index) cells.forEach((_, i) => out.push({ k: `x${i}`, t: 'text', text: i, size: 11, v: [x(i) + p.cell / 2, p.bars ? p.top + p.tall + 14 : p.top - 5] }))
    const foot = p.top + p.tall + (p.bars && p.index ? 18 : 0) + 3
    for (const [name, i, lane] of lanes(s.at)) out.push({ k: `at-${name}`, t: 'tag', text: name, lane, v: [x(i) + p.cell / 2, foot + lane * TAG] })
    return out
  },
}
