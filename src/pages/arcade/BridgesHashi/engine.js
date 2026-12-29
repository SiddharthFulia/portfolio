// Bridges (Hashi): the rules. A puzzle is { n, isles: [[r, c, number]], answer }
// and the player's marks are one digit, 0 to 2, for each lane. A lane joins two
// islands that see each other along a row or column.

const nets = new WeakMap()

// Lanes, the lanes at each island, and the lanes each lane would cross.
export function net(puzzle) {
  if (nets.has(puzzle)) return nets.get(puzzle)
  const { n, isles } = puzzle
  const at = Array(n * n).fill(-1)
  isles.forEach(([r, c], i) => { at[r * n + c] = i })
  const lanes = []
  isles.forEach(([r, c], a) => {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      let y = r + dr, x = c + dc
      while (y < n && x < n && at[y * n + x] < 0) { y += dr; x += dc }
      if (y < n && x < n) lanes.push({ a, b: at[y * n + x], across: dc === 1, r1: r, c1: c, r2: y, c2: x })
    }
  })
  const around = isles.map((_, i) => lanes.flatMap((l, e) => (l.a === i || l.b === i ? [e] : [])))
  const crosses = lanes.map((l) => lanes.flatMap((m, f) => {
    if (l.across === m.across) return []
    const [h, v] = l.across ? [l, m] : [m, l]
    return h.c1 < v.c1 && v.c1 < h.c2 && v.r1 < h.r1 && h.r1 < v.r2 ? [f] : []
  }))
  const made = { n, lanes, around, crosses, need: isles.map((i) => i[2]) }
  nets.set(puzzle, made)
  return made
}

export const other = (lane, i) => (lane.a === i ? lane.b : lane.a)
export const degree = (g, marks, i) => g.around[i].reduce((s, e) => s + marks[e], 0)
export const blocked = (g, marks, e) => g.crosses[e].some((f) => marks[f] > 0)

// A group number for every island, joined through the lanes `open` accepts.
export function groups(g, open) {
  const id = g.need.map((_, i) => i)
  const root = (i) => { while (id[i] !== i) i = id[i] = id[id[i]]; return i }
  g.lanes.forEach((l, e) => { if (open(e)) id[root(l.a)] = root(l.b) })
  return id.map((_, i) => root(i))
}

// Islands whose whole group is complete while others are still outside it:
// nothing can ever reach them again.
export function cutOff(g, marks) {
  const id = groups(g, (e) => marks[e] > 0)
  if (id.every((x) => x === id[0])) return []
  const busy = new Set(id.filter((_, i) => degree(g, marks, i) !== g.need[i]))
  return id.flatMap((x, i) => (busy.has(x) ? [] : [i]))
}

export const start = (puzzle) => net(puzzle).lanes.map(() => 0)

export function solved(puzzle, marks) {
  const g = net(puzzle)
  if (marks.length !== g.lanes.length) throw new Error('marks do not fit this puzzle')
  if (g.need.some((k, i) => degree(g, marks, i) !== k)) return false
  if (marks.some((v, e) => v > 0 && blocked(g, marks, e))) return false
  return groups(g, (e) => marks[e] > 0).every((x, _, id) => x === id[0])
}

// None, one, two, none again.
export const cycle = (marks, e) => marks.map((v, f) => (f === e ? (v + 1) % 3 : v))

// The lane that leaves island i in a direction, or -1.
export const laneTo = (g, i, dr, dc) => g.around[i].find((e) => {
  const l = g.lanes[e], fwd = l.a === i
  return dr ? !l.across && fwd === dr > 0 : l.across && fwd === dc > 0
}) ?? -1

// The island an arrow key goes to: along a lane if there is one, else the
// nearest one that way.
export function nextIsle(puzzle, i, dr, dc) {
  const g = net(puzzle), e = laneTo(g, i, dr, dc)
  if (e >= 0) return other(g.lanes[e], i)
  const [r, c] = puzzle.isles[i]
  let best = i, least = Infinity
  puzzle.isles.forEach(([y, x], j) => {
    const ahead = (y - r) * dr + (x - c) * dc, aside = Math.abs((y - r) * dc) + Math.abs((x - c) * dr)
    if (ahead > 0 && ahead + aside * 2 < least) { least = ahead + aside * 2; best = j }
  })
  return best
}
