// What can be wrong with a step. For scripts/test-algorithms.mjs only.
import { LAYOUTS } from './layouts/index.js'
import { BAND_SIZE, TAG_SIZE } from './layouts/names.js'
import { kidsOf } from './layouts/nodes.js'
import { wide } from './layouts/parts.js'

export const TONES = ['now', 'pair', 'good', 'bad', 'kept', 'gone']
const COMMON = ['tone', 'at']
const KEYS = {
  row: ['cells', 'span', 'shift', 'ids'], grid: ['rows', 'top', 'left', 'arrows'], list: ['cells', 'next', 'row'], tree: ['cells', 'kids', 'root', 'notes'],
  heap: ['cells'], graph: ['nodes', 'edges', 'pos', 'notes', 'paths'], sets: ['parent', 'names', 'notes'], stack: ['cells'], queue: ['cells'], items: ['cells'],
  map: ['pairs'], set: ['cells'], intervals: ['bars', 'row'], line: ['from', 'to', 'points', 'span'], plane: ['points', 'lines', 'shape'],
}
const LOOKS = { row: ['bars', 'index'], grid: ['look'], graph: ['directed'] }

const whole = (i, n, past = 0) => Number.isInteger(i) && i >= -past && i < n + past
const pairs = (s) => (Array.isArray(s.pairs) ? s.pairs : Object.entries(s.pairs ?? {}))
const count = { row: (s) => s.cells?.length, list: (s) => s.cells?.length, tree: (s) => s.cells?.length, heap: (s) => s.cells?.length, stack: (s) => s.cells?.length, queue: (s) => s.cells?.length, items: (s) => s.cells?.length, graph: (s) => s.nodes?.length, sets: (s) => s.parent?.length, intervals: (s) => s.bars?.length, plane: (s) => s.points?.length }

export function checkViews(views) {
  const out = []
  for (const [name, v] of Object.entries(views)) {
    if (!LAYOUTS[v.type]) { out.push(`view ${name} has the unknown type "${v.type}"`); continue }
    if (!v.label || v.label.length > 48) out.push(`view ${name} needs a label of at most 48 letters`)
    for (const k of Object.keys(v)) if (!['type', 'label', ...(LOOKS[v.type] ?? [])].includes(k)) out.push(`view ${name}: "${k}" means nothing to a ${v.type}`)
  }
  return out
}

export function checkState(type, s) {
  const out = [], bad = (text) => out.push(text)
  for (const k of Object.keys(s)) if (!COMMON.includes(k) && !KEYS[type].includes(k)) bad(`"${k}" means nothing to a ${type}`)
  const n = count[type]?.(s)
  if (count[type] && n === undefined) return [...out, `a ${type} needs ${KEYS[type][0]}`]
  const main = s[KEYS[type][0]]
  if (!Array.isArray(main) && !['line', 'map'].includes(type) && !(type === 'row' && typeof main === 'string')) return [...out, `${KEYS[type][0]} is no list`]
  for (const [tone, ids] of Object.entries(s.tone ?? {})) {
    if (!TONES.includes(tone)) bad(`unknown tone "${tone}"`)
    if (!Array.isArray(ids)) { bad(`tone ${tone} needs a list`); continue }
    for (const id of ids) {
      if (type === 'grid') { if (!Array.isArray(id) || !whole(id[0], s.rows.length) || !whole(id[1], s.rows[id[0]].length)) bad(`tone ${tone} points at [${id}], outside the grid`) }
      else if (type === 'map') { if (!pairs(s).some(([k]) => String(k) === String(id))) bad(`tone ${tone} names the key ${id}, which the map does not have`) }
      else if (type === 'set') { if (!s.cells.some((k) => String(k) === String(id))) bad(`tone ${tone} names ${id}, which is not in the set`) }
      else if (type === 'line') { if (!(s.points ?? []).includes(id)) bad(`tone ${tone} names the point ${id}, which is not there`) }
      else if (!whole(id, n)) bad(`tone ${tone} points at ${id}, there are ${n}`)
    }
  }
  for (const [name, i] of Object.entries(s.at ?? {})) {
    if (i === null || i === undefined) continue
    if (type === 'intervals' || type === 'line') { if (typeof i !== 'number' || !Number.isFinite(i) || (type === 'line' && (i < s.from || i > s.to))) bad(`${name} stands at ${i}, off the scale`) }
    else if (['grid', 'map', 'set', 'stack', 'queue', 'items', 'plane'].includes(type)) bad(`a ${type} has no pointers, use tone`)
    else if (!whole(i, n, type === 'row' ? 1 : 0)) bad(`${name} points at ${i}, there are ${n}`)
  }
  if (type === 'row') {
    for (const [name, [a, b]] of Object.entries(s.span ?? {})) if (b >= a && (!whole(a, n) || !whole(b, n))) bad(`span ${name} is ${a} to ${b}, there are ${n}`)
    for (const [name, [,,, reach]] of Object.entries(s.span ?? {})) if (reach && !(reach[0] <= reach[1])) bad(`span ${name} reaches from ${reach[0]} to ${reach[1]}`)
    if (s.ids && (s.ids.length !== n || new Set(s.ids).size !== n)) bad('ids must be as many as cells and all different')
  }
  if (type === 'grid') for (const k of ['top', 'left']) if (s[k] !== undefined && !Array.isArray(s[k])) bad(`${k} has to be the list of names, one for each ${k === 'top' ? 'column' : 'row'}, and it is ${JSON.stringify(s[k])}`)
  if (type === 'grid') for (const pair of s.arrows ?? []) for (const [r, c] of pair) if (!whole(r, s.rows.length) || !whole(c, s.rows[r].length)) bad(`an arrow touches [${r}, ${c}], outside the grid`)
  if (type === 'list') for (const j of s.next ?? []) if (j !== null && !whole(j, n)) bad(`next leads to ${j}, there are ${n}`)
  if (type === 'tree') {
    const kids = s.kids ?? kidsOf(s.cells), seen = new Set()
    const walk = (i) => { if (i === null || i === undefined) return; if (!whole(i, n)) return bad(`the tree leads to ${i}, there are ${n}`); if (seen.has(i)) return bad(`${i} hangs in the tree twice`); seen.add(i); (kids[i] ?? []).forEach(walk) }
    ;[s.root ?? (n ? 0 : null)].flat().forEach(walk)
    for (const id of Object.values(s.tone ?? {}).flat()) if (whole(id, n) && !seen.has(id)) bad(`a tone points at ${id}, which hangs nowhere in the tree`)
  }
  if (type === 'graph') {
    for (const [a, b] of s.edges) if (!whole(a, n) || !whole(b, n)) bad(`an edge goes from ${a} to ${b}, there are ${n}`)
    for (const [tone, list] of Object.entries(s.paths ?? {})) for (const [a, b] of list) if (!TONES.includes(tone) || !s.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) bad(`path ${tone} uses ${a}-${b}, which is no edge`)
    if (s.pos && s.pos.length !== n) bad('pos needs a place for each node')
  }
  if (type === 'sets') s.parent.forEach((_, i) => { let at = i, steps = 0; while (whole(at, n) && s.parent[at] !== at && steps <= n) { at = s.parent[at]; steps++ } if (!whole(at, n) || steps > n) bad(`the parents of ${i} lead to no top`) })
  if (type === 'intervals') for (const [a, b] of s.bars) if (!(a <= b)) bad(`the bar ${a} to ${b} ends before it starts`)
  if (type === 'plane' && s.shape && !Array.isArray(s.shape)) {
    if (!Array.isArray(s.shape.of)) return [...out, 'shape needs its corners: [0, 1, 2] or { of: [0, 1, 2], tone: "bad" }']
    if (s.shape.tone && !TONES.includes(s.shape.tone)) bad(`unknown tone "${s.shape.tone}" of the shape`)
  }
  if (type === 'plane') for (const i of [...(s.shape?.of ?? s.shape ?? []), ...(s.lines ?? []).flatMap(([a, b]) => [a, b])]) if (!whole(i, n)) bad(`a line uses point ${i}, there are ${n}`)
  return out
}

// The names of a step with the room they take: [text, left, right, line]
const nameOf = ({ t, text, v }) => {
  if (t === 'band') return [text, v[0] + v[4], v[0] + v[4] + wide(text, BAND_SIZE), v[1] + v[5]]
  const half = wide(text, TAG_SIZE) / 2
  return [text, v[0] + v[2] - half, v[0] + v[2] + half, v[1]]
}

/** Draws every step at a width: nothing may be NaN, outside its place or on top of another.
    `rows`: the states of all rows in the picture. `typed`: only drawn when
    a visitor types this input, so a line may touch the name of a point. With `random` input, numbers on crossing
    edges may meet now and then. */
export function checkDrawing(view, states, W, { rows, random = false, typed = random } = {}) {
  const layout = LAYOUTS[view.type], out = new Set()
  const plan = layout.plan(states, W, view, rows)
  if (!Number.isFinite(plan.w) || !Number.isFinite(plan.h)) out.add(`its size is no number (${plan.w} by ${plan.h}). Is there an input with nothing in it?`)
  else if (!(plan.w >= W && plan.h > 0 && plan.h < 720)) out.add(`it is ${Math.round(plan.w)} by ${Math.round(plan.h)} large, at a width of ${W}`)
  if (plan.w > 2.6 * W && W < 400) out.add(`it is ${(plan.w / W).toFixed(1)} times as wide as a phone`)
  for (const s of states) {
    const shapes = layout.draw(s, plan), keys = new Set()
    for (const q of shapes) {
      if (keys.has(q.k)) out.add(`two shapes are called ${q.k}`)
      keys.add(q.k)
      if (q.v.some((x) => !Number.isFinite(x))) { out.add(`${q.t} ${q.k} has no place`); continue }
      const [x, y, w = 0, h = 0] = q.v
      const box = q.t === 'cell' || q.t === 'pair' || q.t === 'band' ? [x, y, x + w, y + h] : q.t === 'node' ? [x - w, y - w, x + w, y + w] : [x, y, x, y]
      if (box[0] < -8 || box[1] < -4 || box[2] > plan.w + 8 || box[3] > plan.h + 4) out.add(`${q.t} ${q.k} is outside its picture (${box.map(Math.round)}) of ${Math.round(plan.w)} by ${Math.round(plan.h)}`)
    }
    const names = shapes.filter((q) => q.t === 'tag' || (q.t === 'band' && q.text)).map(nameOf)
    names.forEach(([text, left, right, line], i) => {
      if (left < -1 || right > plan.w + 1) out.add(`the name ${text} does not fit into the picture`)
      const other = names.slice(i + 1).find((b) => Math.abs(b[3] - line) < 13 && Math.min(right, b[2]) - Math.max(left, b[1]) > 0)
      if (other) out.add(`the names ${text} and ${other[0]} lie on each other`)
    })
    for (const q of shapes) if (q.t === 'tag' && !q.lane && Math.abs(q.v[3]) > 14) out.add(`the name ${q.text} stands too far from its place, there are too many names side by side`)
    for (const q of shapes) {
      const room = q.t === 'cell' ? q.v[2] : q.t === 'node' ? 2 * q.v[2] : q.t === 'pair' ? q.split : null
      if (q.text && room !== null && wide(q.text, q.size) > room - 1) out.add(`the text “${q.text}” is wider than its ${q.t === 'node' ? 'circle' : 'cell'}`)
      if (q.t === 'pair' && wide(q.value, q.size) > q.v[2] - q.split - 1) out.add(`the text “${q.value}” is wider than its cell`)
    }
    if (view.type === 'grid') {
      const heads = shapes.filter((q) => /^t\d/.test(q.k) && q.text)
      heads.slice(1).forEach((b, i) => { const a = heads[i]; if (b.v[0] - a.v[0] < (wide(a.text, a.size) + wide(b.text, b.size)) / 2 + 2) out.add(`the names ${a.text} and ${b.text} above the columns run into each other, 6 letters fit`) })
    }
    if (view.type === 'plane' && !typed) for (const q of shapes) if (q.t === 'text') {
      const half = wide(q.text, q.size) / 2, x = q.v[0] + (q.start ? half : q.end ? -half : 0), y = q.v[1] - q.size * 0.36
      const cut = shapes.some(({ t, v }) => t === 'edge' && Array.from({ length: 101 }, (_, i) => i / 100).some((k) => Math.abs(v[0] + (v[2] - v[0]) * k - x) < half - 1.5 && Math.abs(v[1] + (v[3] - v[1]) * k - y) < q.size * 0.36 - 1.5))
      if (cut) out.add(`a line runs through the name ${q.text}`)
    }
    const nodes = shapes.filter((q) => q.t === 'node' && q.v[2] > 8)
    nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => { if (Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1]) < a.v[2] + b.v[2] - 1) out.add(`nodes ${a.k} and ${b.k} touch`) }))
    const pills = random ? [] : shapes.filter((q) => q.t === 'pill')
    pills.forEach((a, i) => {
      if (nodes.some((b) => Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1]) < b.v[2] + 4)) out.add(`the number ${a.text} of an edge lies on a node`)
      for (const q of shapes) if (q.halo && Math.abs(q.v[1] - 4 - a.v[1]) < 12 && Math.abs(q.v[0] + (q.start ? 1 : q.end ? -1 : 0) * wide(q.text, q.size) / 2 - a.v[0]) < wide(q.text, q.size) / 2 + 8) out.add(`the note ${q.text} lies on the number ${a.text} of an edge`)
      if (pills.slice(i + 1).some((b) => Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1]) < 15)) out.add(`the number ${a.text} of an edge lies on another number`)
    })
  }
  return [...out]
}
