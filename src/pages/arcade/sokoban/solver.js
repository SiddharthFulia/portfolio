// A way to the solution from any position of a level: { steps: ['up', …] }, or
// { steps: null, lost } when none was found; `lost` is true when there is none at
// all and false when the search gave up. It runs in think.worker.js.
import { WAYS, move, solved, walkTo } from './engine.js'

export const MOST = 200000 // positions of the search by steps
const PUSHES = 30000       // and of the one by pushes
const WEIGHT = 3           // how much a push that is left counts against a step that was made
const NAMES = Object.keys(WAYS), NEVER = 1e6

export default function findWay(level, most = MOST) {
  if (solved(level)) return { steps: [] }
  const map = drawn(level), got = bySteps(map, most)
  return got.steps || got.lost ? got : byPushes(level, map)
}

// One ring of wall around the drawing saves every check of the edge.
function drawn({ grid, cols, rows, player, boxes }) {
  const w = cols + 2, at = (x, y) => (y + 1) * w + x + 1, wall = new Uint8Array(w * (rows + 2)).fill(1), place = new Uint8Array(wall.length)
  grid.forEach((row, y) => row.forEach((c, x) => { wall[at(x, y)] = c === '#' ? 1 : 0; place[at(x, y)] = c === '.' ? 1 : 0 }))
  return { w, wall, place, ways: NAMES.map((name) => WAYS[name][1] * w + WAYS[name][0]), man: at(...player), crates: boxes.map((b) => at(...b)).sort((a, b) => a - b) }
}

// Every step in turn, always in the same order: a shortest way, always the same one.
function bySteps({ place, wall, ways, man, crates }, most) {
  // A position: the worker, then the crates from the smallest number to the largest.
  const n = crates.length, text = (s) => String.fromCharCode(...s), first = [man, ...crates]
  const queue = [first], from = [-1], seen = new Set([text(first)])
  let q = 0
  for (; q < queue.length && q < most; q++) {
    const s = queue[q]
    let home = 0
    for (let i = 1; i <= n; i++) home += place[s[i]]
    if (home === n) {
      const steps = []
      for (let i = q; i > 0; i = from[i]) steps.unshift(NAMES[ways.indexOf(queue[i][0] - queue[from[i]][0])])
      return { steps }
    }
    for (const way of ways) {
      const to = s[0] + way
      if (wall[to]) continue
      let next
      const box = s.indexOf(to, 1)
      if (box < 0) { next = s.slice(); next[0] = to } else {
        const far = to + way
        if (wall[far] || s.indexOf(far, 1) >= 0) continue
        next = s.slice(); next[0] = to
        // Keep them in order: the pushed one moves up or down the row.
        let i = box
        while (i < n && next[i + 1] < far) { next[i] = next[i + 1]; i++ }
        while (i > 1 && next[i - 1] > far) { next[i] = next[i - 1]; i-- }
        next[i] = far
      }
      const k = text(next)
      if (seen.has(k)) continue
      seen.add(k); queue.push(next); from.push(q)
    }
  }
  return { steps: null, lost: q === queue.length }
}

// From push to push, nearest to the goal first. It finds a way through large rooms,
// not always a shortest one.
function byPushes(level, { wall, place, w, ways, man, crates }) {
  // far[k][c]: the pushes that bring a crate from c to place k when it is alone.
  const far = [...place.keys()].filter((c) => place[c]).map((goal) => {
    const away = new Array(wall.length).fill(NEVER), queue = [goal]
    away[goal] = 0
    for (const c of queue) for (const way of ways) if (!wall[c - way] && !wall[c - 2 * way] && away[c - way] === NEVER) { away[c - way] = away[c] + 1; queue.push(c - way) }
    return away
  })
  const dead = wall.map((_, c) => (far.every((away) => away[c] === NEVER) ? 1 : 0)), has = new Uint8Array(wall.length)

  // Crates that hold each other for good, one of them beside its place.
  const jammed = (list) => {
    let held = list, last
    do {
      last = held; has.fill(0)
      for (const c of held) has[c] = 1
      held = held.filter((c) => [1, w].every((a) => wall[c - a] || wall[c + a] || has[c - a] || has[c + a] || (dead[c - a] && dead[c + a])))
    } while (held.length < last.length)
    return held.some((c) => !place[c])
  }
  // The pushes that are left at least: every crate with a place of its own.
  const left = (list) => {
    const n = list.length, m = far.length
    if (n > m) return NEVER
    const u = new Array(n + 1).fill(0), v = new Array(m + 1).fill(0), mate = new Array(m + 1).fill(0), back = new Array(m + 1)
    for (let i = 1; i <= n; i++) {
      const least = new Array(m + 1).fill(Infinity), used = new Array(m + 1).fill(false)
      let j = 0
      mate[0] = i
      do {
        used[j] = true
        const r = mate[j]
        let next = 0, step = Infinity
        for (let k = 1; k <= m; k++) if (!used[k]) {
          const cost = far[k - 1][list[r - 1]] - u[r] - v[k]
          if (cost < least[k]) { least[k] = cost; back[k] = j }
          if (least[k] < step) { step = least[k]; next = k }
        }
        for (let k = 0; k <= m; k++) if (used[k]) { u[mate[k]] += step; v[k] -= step } else least[k] -= step
        j = next
      } while (mate[j])
      for (; j; j = back[j]) mate[j] = mate[back[j]]
    }
    return -v[0]
  }

  const steps = new Int32Array(wall.length), text = (s) => String.fromCharCode(...s)
  // How far the worker walks to each spot; the smallest number of them all names the region.
  const walk = (from, list) => {
    steps.fill(-1); has.fill(0)
    for (const c of list) has[c] = 1
    const queue = [from]
    let least = from
    steps[from] = 0
    for (const c of queue) for (const way of ways) { const to = c + way; if (wall[to] || has[to] || steps[to] >= 0) continue; steps[to] = steps[c] + 1; if (to < least) least = to; queue.push(to) }
    return least
  }

  const waiting = [], closed = new Set(), open = new Set()
  const add = (node, h) => { (waiting[node.moves + WEIGHT * h] ??= []).push(node) }
  const h0 = jammed(crates) ? NEVER : left(crates)
  if (h0 >= NEVER) return { steps: null, lost: true }
  add({ man, crates, moves: 0, last: null }, h0)
  let count = 0
  for (let f = 0; f < waiting.length; f++) {
    while (waiting[f]?.length) {
      const node = waiting[f].pop(), key = text([walk(node.man, node.crates), ...node.crates])
      if (closed.has(key)) continue
      closed.add(key)
      if (node.crates.every((c) => place[c])) return { steps: walked(level, node, ways, w) }
      if (++count > PUSHES) return { steps: null, lost: false }
      const reach = steps.slice()
      for (const c of node.crates) for (const way of ways) {
        const to = c + way
        if (reach[c - way] < 0 || wall[to] || dead[to] || node.crates.includes(to)) continue
        const next = node.crates.map((x) => (x === c ? to : x)).sort((a, b) => a - b), k = text([c, ...next])
        if (open.has(k)) continue
        open.add(k)
        if (jammed(next)) continue
        const h = left(next)
        if (h < NEVER) add({ man: c, crates: next, moves: node.moves + reach[c - way] + 1, last: node, push: [c, way] }, h)
      }
      if (waiting.length <= f) break
    }
    // A push can make the sum smaller: go back to where something waits.
    const low = waiting.findIndex((l) => l?.length)
    if (low < 0) break
    f = low - 1
  }
  return { steps: null, lost: true }
}

function walked(level, node, ways, w) {
  const pushes = [], steps = []
  for (; node.push; node = node.last) pushes.unshift(node.push)
  for (const [c, way] of pushes) {
    const behind = c - way
    for (const name of [...walkTo(level, [(behind % w) - 1, Math.floor(behind / w) - 1]), NAMES[ways.indexOf(way)]]) { steps.push(name); level = move(level, name).level }
  }
  return steps
}
