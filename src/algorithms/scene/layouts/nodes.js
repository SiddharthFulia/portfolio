// Things that hang together.
//   list   { cells, next: [1, 2, null], row: [line of each], at: { cur: 0 }, tone }
//   tree   { cells, kids: [[1, 2], [3, null]], root, notes: { 3: "h 2" }, at, tone }
//          without kids, cells is the usual list level by level: [8, 3, 10, null, 6]
//          kids that say their side ([null, 3]) make a binary tree, a lone [3] stands straight below
//   heap   { cells, at, tone }            children of i at 2i + 1 and 2i + 2
//   sets   { parent: [0, 0, 2], names, notes, at, tone }     disjoint sets as a forest
//   graph  { nodes: ["A", "B"], edges: [[0, 1, weight]], pos, notes, at, tone, paths: { good: [[0, 1]] } }
import { word } from '../words.js'
import { TAG, beside, between, clamp, laneCount, lanes, longest, most, tones, wide } from './parts.js'
import { place } from './graph.js'

const H = 40
// An end stands on the left when the arrow of the right neighbour comes in on its side.
const endsLeft = (next, i) => (next[i] ?? null) === null && next[i + 1] === i && next[i - 1] !== i
// How high an arrow goes that skips boxes, or leads back to its own. All go over the
// top, the names of the pointers stand below.
const rise = (places) => 14 + Math.abs(places) * 5
export const list = {
  plan(states, W) {
    const rowOf = (s, i) => s.row?.[i] ?? 0
    const longestRow = Math.max(1, most(states, (s) => { const n = {}; s.cells.forEach((_, i) => { n[rowOf(s, i)] = (n[rowOf(s, i)] ?? 0) + 1 }); return Math.max(0, ...Object.values(n)) }))
    const lines = 1 + most(states, (s) => Math.max(0, ...(s.row ?? [0])))
    const least = longest(states.flatMap((s) => s.cells)) * 8.4 + 14
    const pitch = clamp((W - 22) / longestRow, Math.max(34, least) + 20, 92)
    const gap = clamp(pitch * 0.38, 20, 34)
    const skips = (s, i) => { const j = s.next?.[i] ?? null; return j !== null && rowOf(s, i) === rowOf(s, j) && (j === i || Math.abs(j - i) > 1) ? 3 + rise(j - i) : 0 }
    const up = most(states, (s) => Math.max(0, ...s.cells.map((_, i) => skips(s, i))))
    const total = longestRow * pitch
    const lead = states.some((s) => s.next?.some((_, i) => endsLeft(s.next, i))) ? 16 : 2
    const w = Math.max(W, total + 2 + lead), step = H + up + laneCount(states) * TAG + 16
    return { w, pitch, node: pitch - gap, gap, up, left: Math.max(lead, (w - total) / 2), step, rowOf, h: lines * step }
  },
  draw(s, p) {
    const tone = tones(s.tone), out = [], seen = {}
    const spot = s.cells.map((_, i) => { const r = p.rowOf(s, i); seen[r] = (seen[r] ?? -1) + 1; return { x: p.left + seen[r] * p.pitch, y: p.up + r * p.step + 1, r, c: seen[r] } })
    const next = s.next ?? s.cells.map((_, i) => (i + 1 < s.cells.length ? i + 1 : null))
    next.forEach((j, i) => {
      const a = spot[i], my = a.y + H / 2
      if (j === null || j === undefined) { const x = endsLeft(next, i) ? a.x : a.x + p.node, by = endsLeft(next, i) ? -13 : 13; out.push({ k: `e${i}`, t: 'edge', faint: true, stop: true, v: [x, my, x + by, my, 0] }); return }
      const b = spot[j], both = next[j] === i ? 7 : 0, hot = tone(i) && tone(i) === tone(j) ? tone(i) : undefined
      let v
      if (a.r !== b.r) v = [...between({ x: a.x + p.node / 2, y: my }, { x: b.x + p.node / 2, y: b.y + H / 2 }, H / 2 + 5), 0]
      else if (b.c === a.c + 1) v = [a.x + p.node, my - both, b.x - 1, my - both, 0]
      else if (b.c === a.c - 1) v = [a.x, my + both, b.x + p.node + 1, my + both, 0]
      else v = [a.x + p.node * 0.64, a.y, b.x + p.node * 0.36, b.y - 1, ((b.c > a.c ? 1 : -1) * rise(b.c - a.c)) / 0.75]
      out.push({ k: `e${i}`, t: 'edge', arrow: true, tone: hot, v })
    })
    s.cells.forEach((c, i) => out.push({ k: `c${i}`, t: 'cell', round: 12, text: word(c), size: 15, tone: tone(i), v: [spot[i].x, spot[i].y, p.node, H] }))
    for (const [name, i, lane] of lanes(s.at)) if (spot[i]) out.push({ k: `at-${name}`, t: 'tag', text: name, lane, v: [spot[i].x + p.node / 2, spot[i].y + H + 3 + lane * TAG] })
    return out
  },
}

// The usual list of a tree, level by level, as the children of each place.
export function kidsOf(cells) {
  const kids = cells.map(() => [])
  let at = 1
  for (let i = 0; i < cells.length && at < cells.length; i++) {
    if (cells[i] === null) continue
    for (let side = 0; side < 2; side++, at++) kids[i].push(at < cells.length && cells[at] !== null ? at : null)
  }
  return kids
}

// Where the nodes of trees stand, in columns and levels. A binary tree (null
// marks the empty side) takes one column per node in reading order, so left is
// always left of its parent; otherwise the leaves share the width.
function columns(kids, roots, split) {
  const spot = new Map()
  let col = 0
  const walk = (i, depth) => {
    if (spot.has(i)) return
    spot.set(i, { depth, col: 0 })
    const k = kids[i] ?? []
    if (split) {
      if (k[0] !== null && k[0] !== undefined) walk(k[0], depth + 1)
      spot.get(i).col = col++
      if (k[1] !== null && k[1] !== undefined) walk(k[1], depth + 1)
      return
    }
    const real = k.filter((j) => j !== null && j !== undefined && !spot.has(j))
    if (!real.length) { spot.get(i).col = col; col += 2; return }
    real.forEach((j) => walk(j, depth + 1))
    spot.get(i).col = (spot.get(real[0]).col + spot.get(real[real.length - 1]).col) / 2
  }
  for (const r of roots) { walk(r, 0); if (!split) col += 0.4; else col += 1 }
  return { spot, cols: Math.max(1, ...[...spot.values()].map((q) => q.col + 1)), depth: Math.max(0, ...[...spot.values()].map((q) => q.depth)) }
}

// The same for all steps, or a tree would jump from one way to the other.
const sided = (states) => {
  const sizes = new Set(states.flatMap((s) => (s.kids ?? kidsOf(s.cells)).map((k) => k?.length ?? 0)))
  return sizes.has(2) && !sizes.has(1) && Math.max(...sizes) === 2
}

const LEVEL = 58
const treeState = (s, split) => {
  const kids = s.kids ?? kidsOf(s.cells)
  const roots = s.root === undefined ? (s.cells.length ? [0] : []) : [s.root].flat().filter((r) => r !== null)
  return { kids, ...columns(kids, roots, split) }
}
export const tree = {
  plan(states, W) {
    const split = sided(states), shape = new Map(states.map((s) => [s, treeState(s, split)]))
    const cols = most(states, (s) => shape.get(s).cols), depth = most(states, (s) => shape.get(s).depth)
    const letters = longest(states.flatMap((s) => s.cells))
    // Neighbours in the columns stand on different levels, so a column may be narrower than a circle.
    const size = letters > 2 ? 12.5 : 14, least = Math.max(14, wide('0', size) * letters / 2 + 1)
    const r = clamp(Math.min(((W - 8) / cols) * 0.94, (W - 4 - 3 * (cols - 1)) / (cols + 1)), least, Math.max(least, letters > 2 ? 22 : 20))
    const col = clamp((W - 2 * r - 4) / Math.max(1, cols - 1), r + 3, 46)
    const w = Math.max(W, (cols - 1) * col + 2 * r + 4)
    const notes = states.some((s) => s.notes)
    // The name above a child must not lie on the note of a parent straight above it.
    const meets = (s) => { const { kids, spot } = shape.get(s), named = new Set(Object.values(s.at ?? {})); return kids.some((k, i) => s.notes[i] !== undefined && k?.some((j) => named.has(j) && spot.get(j)?.col === spot.get(i)?.col)) }
    const level = states.some((s) => s.notes && s.at && meets(s)) ? LEVEL + 20 : LEVEL
    // Room for the names above the roots, two of them on each other if need be.
    const above = states.some((s) => s.at) ? 20 + TAG * most(states, (s) => Math.max(0, ...lanes(s.at).filter(([, i]) => shape.get(s).spot.get(i)?.depth === 0).map(([, , lane]) => lane))) : 0
    return { w, r, col, level, split, shape, size, top: r + 3 + above, h: depth * level + 2 * r + 8 + (notes ? 16 : 0) + above }
  },
  draw(s, p) {
    const { kids, spot, cols } = p.shape.get(s) ?? treeState(s, p.split)
    const tone = tones(s.tone), out = []
    const left = (p.w - (cols - 1) * p.col) / 2
    const xy = (i) => ({ x: left + spot.get(i).col * p.col, y: p.top + spot.get(i).depth * p.level })
    for (const [i] of spot) for (const j of kids[i] ?? []) if (j !== null && j !== undefined && spot.has(j) && spot.get(j).depth > spot.get(i).depth) out.push({ k: `e${j}`, t: 'edge', tone: tone(i) && tone(i) === tone(j) ? tone(j) : undefined, v: [...between(xy(i), xy(j), p.r), 0] })
    for (const [i] of spot) {
      const { x, y } = xy(i)
      out.push({ k: `n${i}`, t: 'node', text: word(s.cells[i]), size: p.size, tone: tone(i), v: [x, y, p.r] })
      if (s.notes?.[i] === undefined) continue
      // A child straight below has its line there, so the note stands beside it.
      const text = word(s.notes[i]), room = wide(text, 11.5) + 5, straight = (kids[i] ?? []).some((j) => spot.has(j) && Math.abs(xy(j).x - x) < 4)
      const side = !straight ? 0 : x + room <= p.w ? 1 : x >= room ? -1 : 0
      out.push({ k: `o${i}`, t: 'text', text, size: 11.5, strong: true, halo: true, start: side > 0, end: side < 0, v: [x + 5 * side, y + p.r + 13] })
    }
    for (const [name, i, lane] of lanes(s.at)) if (spot.has(i)) out.push({ k: `at-${name}`, t: 'tag', text: name, down: true, lane, v: [xy(i).x, xy(i).y - p.r - 3 - lane * TAG] })
    return out
  },
}

// Place → column, from left to right, in a heap with n places.
function heapColumns(n) {
  const col = []
  let next = 0
  const walk = (i) => { if (i >= n) return; walk(2 * i + 1); col[i] = next++; walk(2 * i + 2) }
  walk(0)
  return col
}
export const heap = {
  plan(states, W) {
    const n = Math.max(1, most(states, (s) => s.cells.length)), levels = Math.floor(Math.log2(n)) + 1, last = 2 ** (levels - 1)
    const letters = longest(states.flatMap((s) => s.cells))
    const slot = clamp(W / last, letters * 8 + 10, 74), r = clamp(slot / 2 - 2, Math.max(13, letters * 4 + 4), 20)
    const w = Math.max(W, last * slot), size = letters > 2 ? 12.5 : 14
    const all = { size, ids: new Map(followHeap(states).map((x, i) => [states[i], x])), h: (levels - 1) * 54 + 2 * r + 22 + laneCount(states) * TAG }
    if (last * slot > W) {
      // Too wide for a phone. Places side by side in the columns stand on different levels, so a column may be
      // half as wide as a circle, and the lowest level needs no room for places that are not there.
      const small = clamp((W - n - 3) / (n + 1), Math.max(13, wide('0', size) * letters / 2 + 2), r), col = clamp((W - 2 * small - 4) / Math.max(1, n - 1), small + 1, 46), need = (n - 1) * col + 2 * small + 4
      if (need < w) return { ...all, w: Math.max(W, need), r: small, col, cols: heapColumns(n), left: (Math.max(W, need) - (n - 1) * col) / 2 }
    }
    return { ...all, w, r, tree: last * slot, left: (w - last * slot) / 2 }
  },
  draw(s, p) {
    const tone = tones(s.tone), out = [], ids = p.ids.get(s) ?? s.cells.map((_, i) => i)
    const xy = (i) => { const level = Math.floor(Math.log2(i + 1)), at = i + 1 - 2 ** level; return { x: p.left + (p.cols ? p.cols[i] * p.col : ((at + 0.5) / 2 ** level) * p.tree), y: p.r + 3 + level * 54 } }
    s.cells.forEach((_, i) => { if (i) { const q = (i - 1) >> 1; out.push({ k: `e${i}`, t: 'edge', tone: tone(i) && tone(i) === tone(q) ? tone(i) : undefined, v: [...between(xy(q), xy(i), p.r), 0] }) } })
    s.cells.forEach((c, i) => {
      out.push({ k: `n${ids[i]}`, t: 'node', text: word(c), size: p.size, tone: tone(i), v: [xy(i).x, xy(i).y, p.r] })
      out.push({ k: `x${i}`, t: 'text', text: i, size: 11, v: [xy(i).x, xy(i).y + p.r + 13] })
    })
    if (!s.cells.length) out.push({ k: 'none', t: 'text', text: 'empty', size: 13, v: [p.w / 2, p.r + 8] })
    for (const [name, i, lane] of lanes(s.at)) if (i < s.cells.length) out.push({ k: `at-${name}`, t: 'tag', text: name, lane, v: [xy(i).x, xy(i).y + p.r + 16 + lane * TAG] })
    return out
  },
}
// Two values that changed places are followed, as in a row.
function followHeap(states) {
  let ids = [], cells = [], next = 0
  return states.map((s) => {
    const now = s.cells
    const grown = now.map((_, i) => ids[i] ?? `h${next++}`)
    const moved = now.map((_, i) => i).filter((i) => i < cells.length && now[i] !== cells[i])
    if (moved.length === 2 && now[moved[0]] === cells[moved[1]] && now[moved[1]] === cells[moved[0]]) [grown[moved[0]], grown[moved[1]]] = [grown[moved[1]], grown[moved[0]]]
    ids = grown; cells = now
    return ids
  })
}

const R = 17, SLOT = 2 * R + 10, DEEP = 56
export const sets = {
  plan(states, W) {
    const notes = states.some((s) => s.notes)
    const p = { W, note: notes ? 16 : 0, tag: laneCount(states) ? TAG : 0 }
    const sizes = states.map((s) => forest(s, p))
    return { ...p, w: Math.max(W, ...sizes.map((q) => q.w)), h: Math.max(...sizes.map((q) => q.h)) }
  },
  draw(s, p) {
    const tone = tones(s.tone), { groups, xy, depth } = forest(s, p), out = []
    for (const g of groups) {
      out.push({ k: `g${g.root}`, t: 'band', soft: true, hue: g.root % 8, v: [g.x, g.y, g.w, g.h] })
      if (s.notes?.[g.root] !== undefined) out.push({ k: `o${g.root}`, t: 'text', text: word(s.notes[g.root]), size: 12, strong: true, v: [g.x + g.w / 2, g.y + 16] })
    }
    s.parent.forEach((q, i) => {
      if (q === i) return
      out.push({ k: `e${i}`, t: 'edge', arrow: true, tone: tone(i) && tone(i) === tone(q) ? tone(i) : undefined, v: [...between(xy[i], xy[q], R, R + 2), depth[i] <= depth[q] ? 20 : 0] })
    })
    const rootOf = (i) => { let n = 0; while (s.parent[i] !== i && n++ < 99) i = s.parent[i]; return i }
    s.parent.forEach((_, i) => out.push({ k: `n${i}`, t: 'node', text: word(s.names?.[i] ?? i), size: 14, tone: tone(i), hue: rootOf(i) % 8, v: [xy[i].x, xy[i].y, R] }))
    for (const [name, i, lane] of lanes(s.at)) out.push({ k: `at-${name}`, t: 'tag', text: name, down: true, lane, v: [xy[i].x, xy[i].y - R - 2 - lane * TAG] })
    return out
  },
}
function forest(s, p) {
  const n = s.parent.length, kids = Array.from({ length: n }, () => []), roots = []
  s.parent.forEach((q, i) => (q === i ? roots.push(i) : kids[q].push(i)))
  const xy = [], depth = [], groups = []
  let x = 0, y = 0, line = 0, w = 0
  for (const root of roots) {
    let col = 0, deep = 0
    const members = []
    const walk = (i, d) => {
      depth[i] = d; deep = Math.max(deep, d); members.push(i)
      if (!kids[i].length) { xy[i] = { x: col++ * SLOT, y: d * DEEP }; return }
      kids[i].forEach((j) => walk(j, d + 1))
      xy[i] = { x: (xy[kids[i][0]].x + xy[kids[i][kids[i].length - 1]].x) / 2, y: d * DEEP }
    }
    walk(root, 0)
    const g = { root, w: Math.max(col * SLOT + 8, p.note ? String(s.notes?.[root] ?? '').length * 7.6 + 20 : 0), h: deep * DEEP + 2 * R + 18 + p.note + p.tag }
    if (x && x + g.w > p.W) { x = 0; y += line + 10; line = 0 }
    g.x = x + 1; g.y = y + 1
    const inset = (g.w - col * SLOT) / 2 + SLOT / 2
    for (const i of members) xy[i] = { x: g.x + inset + xy[i].x, y: g.y + 9 + R + p.note + p.tag + xy[i].y }
    groups.push(g)
    x += g.w + 10; line = Math.max(line, g.h); w = Math.max(w, x - 8)
  }
  return { groups, xy, depth, w, h: y + line + 3 }
}

export const graph = {
  plan(states, W, { directed = false } = {}) {
    const big = states.reduce((a, s) => (s.nodes.length > a.nodes.length || s.edges.length > a.edges.length ? s : a), states[0])
    const letters = longest(states.flatMap((s) => s.nodes)), r = clamp(letters * 4.4 + 9, 17, 24)
    const notes = states.some((s) => s.notes), above = states.some((s) => s.at || s.edges.some(([a, b]) => a === b)) ? 20 : 0, H = clamp(W * 0.52, 210, 320), side = r + 8 + (notes ? 14 : 0)
    if (!big.nodes.length) return { w: W, r, at: [], directed, h: 2 * side }
    const spots = big.pos ?? place(big.nodes.length, big.edges, W / H)
    const xs = spots.map((q) => q[0]), ys = spots.map((q) => q[1])
    const [x, y] = [Math.min(...xs), Math.min(...ys)], dx = Math.max(...xs) - x || 1, dy = Math.max(...ys) - y || 1
    // Near its own proportions: a graph stretched to the width of the page looks torn.
    const kx = (W - 2 * side) / dx, ky = (H - r - side - 6) / dy, k = Math.min(kx, ky, 170 / Math.max(0.01, nearest(spots)))
    const [ax, ay] = [Math.min(kx, k * 1.35), Math.min(ky, k * 1.35)]
    const at = spots.map((q) => ({ x: W / 2 + (q[0] - x - dx / 2) * ax, y: r + 4 + above + (q[1] - y) * ay }))
    apart(at, 2 * r + 8 + (notes ? 12 : 0), r + 3, W - r - 3)
    const up = Math.max(r + 4 + above - Math.min(...at.map((q) => q.y)), ...states.flatMap((s) => lanes(s.at).map(([, i, lane]) => r + 24 + lane * TAG - at[i].y)))
    for (const q of at) q.y += up
    const p = { w: W, r, at, directed, loops: loopsOf(states, at, W, r), h: Math.max(...at.map((q) => q.y)) + side }
    if (!notes) return p
    const words = at.map(({ x, y }, i) => ({ x, y, r, half: wide(states.reduce((a, s) => { const b = word(s.notes?.[i] ?? ''); return b.length > a.length ? b : a }, ''), 12.5) / 2 }))
    const order = states.some((s) => s.at) ? ['below', 'right', 'left'] : undefined // pointers stand above
    return { ...p, noted: beside(words, graph.draw({ nodes: big.nodes, edges: big.edges }, p), { w: W, order }) }
  },
  draw(s, p) {
    const tone = tones(s.tone), edgeTone = tones(s.paths), out = []
    const has = new Set(s.edges.map(([a, b]) => `${a},${b}`))
    const labels = [], drawn = new Map()
    for (const [a, b, w] of s.edges) {
      const look = edgeTone(`${a},${b}`) ?? (p.directed ? undefined : edgeTone(`${b},${a}`))
      const pair = p.directed || a < b ? `${a}-${b}` : `${b}-${a}`, copy = drawn.get(pair) ?? 0
      drawn.set(pair, copy + 1)
      const { x, y } = p.at[a], loop = a === b
      // Several edges between the same two: there and back each on its side, the others left and right in turn.
      const apart = p.directed ? copy * 28 : Math.ceil(copy / 2) * ((copy % 2 === 1) === (a < b) ? 28 : -28)
      const bend = loop ? 30 + copy * 12 : (p.directed && has.has(`${b},${a}`) ? 18 : 0) + apart
      const v = loop ? [-0.72, 0.72].flatMap((t) => [x + Math.cos(p.loops[a] + t) * p.r, y + Math.sin(p.loops[a] + t) * p.r]) : between(p.at[a], p.at[b], p.r, p.r + (p.directed ? 2 : 0))
      const k = `${a}-${b}${copy ? `-${copy}` : ''}`
      out.push({ k: `e${k}`, t: 'edge', arrow: p.directed, tone: look, v: [...v, bend] })
      if (w !== undefined) {
        // Where two edges cross in the middle, the second number moves along its own.
        const dx = v[2] - v[0], dy = v[3] - v[1], d = Math.hypot(dx, dy) || 1
        const spot = (t) => [v[0] + dx * t + (dy / d) * bend * 3 * t * (1 - t), v[1] + dy * t - (dx / d) * bend * 3 * t * (1 - t)]
        const free = ([X, Y]) => Math.min(20, ...labels.map((q) => Math.hypot(q.v[0] - X, q.v[1] - Y)), ...p.at.map((q) => Math.hypot(q.x - X, q.y - Y) - p.r + 10))
        const best = [0.5, 0.4, 0.6, 0.32, 0.68, 0.26, 0.74].map(spot).reduce((a, b) => (free(b) > free(a) ? b : a))
        labels.push({ k: `w${k}`, t: 'pill', text: word(w), size: 13, tone: look, v: best })
      }
    }
    out.push(...labels)
    s.nodes.forEach((name, i) => {
      const { x, y } = p.at[i]
      out.push({ k: `n${i}`, t: 'node', text: word(name), size: 14, tone: tone(i), v: [x, y, p.r] })
      if (s.notes?.[i] === undefined) return
      const { dx, dy, start, end } = p.noted[i]
      out.push({ k: `o${i}`, t: 'text', text: word(s.notes[i]), size: 12.5, strong: true, halo: true, start, end, v: [x + dx, y + dy] })
    })
    for (const [name, i, lane] of lanes(s.at)) out.push({ k: `at-${name}`, t: 'tag', text: name, down: true, lane, v: [p.at[i].x, p.at[i].y - p.r - 2 - lane * TAG] })
    return out
  },
}
// An edge from a node to itself stands at the corner of the node that is farthest from its other edges. Above it there
// are the pointers. It is the same corner in every step.
function loopsOf(states, at, W, r) {
  const ways = at.map(() => [])
  for (const s of states) for (const [a, b] of s.edges) if (a !== b) for (const [i, k] of [[a, b], [b, a]]) ways[i].push(Math.atan2(at[k].y - at[i].y, at[k].x - at[i].x))
  const free = (i, t) => (at[i].x + Math.cos(t) * (r + 24) > W || at[i].x + Math.cos(t) * (r + 24) < 0 ? -1 : Math.min(Math.PI, ...ways[i].map((w) => Math.abs(Math.atan2(Math.sin(w - t), Math.cos(w - t))))))
  return at.map((_, i) => [-1, -3, 1, 3].map((n) => (n * Math.PI) / 4).reduce((a, b) => (free(i, b) > free(i, a) + 0.01 ? b : a)))
}
// On a narrow page nodes can come too near to each other: push those apart.
function apart(at, least, left, right) {
  for (let round = 0; round < 60; round++) {
    let calm = true
    at.forEach((a, i) => at.slice(i + 1).forEach((b) => {
      const dx = b.x - a.x || 0.01, dy = b.y - a.y || 0.01, d = Math.hypot(dx, dy)
      if (d >= least) return
      const push = (least - d) / 2 / d
      a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push
      calm = false
    }))
    for (const q of at) q.x = clamp(q.x, left, right)
    if (calm) return
  }
}
const nearest = (spots) => { let d = Infinity; spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => { d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1])) })); return d }
