import { blocked, degree, groups, net, other } from './engine.js'

// Works like a careful person. Every lane has a range lo..hi of bridges it can
// still hold, and three kinds of reasoning narrow it:
//   1 counting   an island needs what its other lanes cannot give
//   2 grouping   no finished group may be left alone, and no group cut off
//   3 trying     assume one bridge more or fewer and run 1 and 2 into a wall
// `solve` never guesses, so a puzzle it finishes has exactly one solution.

// One deduction: { e, lo } or { e, hi } with a reason, { bad }, or null.
function counting(g, lo, hi) {
  for (let e = 0; e < lo.length; e++) if (lo[e]) for (const f of g.crosses[e]) {
    if (lo[f]) return { bad: 'cross' }
    if (hi[f]) return { e: f, hi: 0, why: 'cross' }
  }
  for (let i = 0; i < g.need.length; i++) {
    let low = 0, high = 0
    for (const e of g.around[i]) { low += lo[e]; high += hi[e] }
    const k = g.need[i]
    if (high < k) return { bad: 'few', at: i }
    if (low > k) return { bad: 'many', at: i }
    for (const e of g.around[i]) {
      if (k - (high - hi[e]) > lo[e]) return { e, lo: k - (high - hi[e]), why: 'count', at: i }
      if (k - (low - lo[e]) < hi[e]) return { e, hi: k - (low - lo[e]), why: 'full', at: i }
    }
  }
  return null
}

function grouping(g, lo, hi) {
  const reach = groups(g, (e) => hi[e] > 0)
  if (reach.some((x) => x !== reach[0])) return { bad: 'split' }
  const id = groups(g, (e) => lo[e] > 0)
  const left = g.need.map((k, i) => k - degree(g, lo, i))
  const missing = {}, size = {}
  id.forEach((x, i) => { missing[x] = (missing[x] || 0) + left[i]; size[x] = (size[x] || 0) + 1 })
  const all = g.need.length
  for (const x in size) if (!missing[x] && size[x] < all) return { bad: 'split' }
  for (let e = 0; e < lo.length; e++) {
    if (hi[e] <= lo[e]) continue
    // Would filling this lane finish its group while others are outside?
    const { a, b } = g.lanes[e], same = id[a] === id[b], add = hi[e] - lo[e]
    const rest = same ? missing[id[a]] : missing[id[a]] + missing[id[b]]
    if (rest === 2 * add && (same ? size[id[a]] : size[id[a]] + size[id[b]]) < all) return { e, hi: hi[e] - 1, why: 'seal' }
    if (!lo[e]) {
      const without = groups(g, (f) => hi[f] > 0 && f !== e)
      if (without.some((x) => x !== without[0])) return { e, lo: 1, why: 'link' }
    }
  }
  return null
}

const simple = (g, lo, hi, level) => counting(g, lo, hi) || (level > 1 ? grouping(g, lo, hi) : null)

function apply(step, lo, hi) {
  if (step.lo != null) lo[step.e] = step.lo
  else hi[step.e] = step.hi
}

// Follows 1 and 2 until nothing more is found; returns the contradiction, if any.
function settle(g, lo, hi, level) {
  for (let s; (s = simple(g, lo, hi, level));) {
    if (s.bad) return s
    apply(s, lo, hi)
    if (lo[s.e] > hi[s.e]) return { bad: 'cross' }
  }
  return null
}

function trying(g, lo, hi) {
  for (let e = 0; e < lo.length; e++) {
    if (lo[e] === hi[e]) continue
    const h = hi.slice(); h[e] = lo[e]
    const without = settle(g, lo.slice(), h, 2)
    if (without) return { e, lo: lo[e] + 1, why: 'try', wall: without }
    const l = lo.slice(); l[e] = lo[e] + 1
    if (settle(g, l, hi.slice(), 2)) return { e, hi: lo[e], why: 'trap' }
  }
  return null
}

export const nextStep = (g, lo, hi, level = 3) => simple(g, lo, hi, level) || (level > 2 ? trying(g, lo, hi) : null)

// Returns { answer, used: [steps of each kind] }, or null if it gets stuck.
export function solve(puzzle, level = 3) {
  const g = net(puzzle), lo = g.lanes.map(() => 0), hi = g.lanes.map(() => 2), used = [0, 0, 0]
  for (let s; (s = nextStep(g, lo, hi, level));) {
    if (s.bad) return null
    used[{ seal: 1, link: 1, try: 2, trap: 2 }[s.why] ?? 0]++
    apply(s, lo, hi)
    if (lo[s.e] > hi[s.e]) return null
  }
  return lo.every((v, e) => v === hi[e]) ? { answer: lo, used } : null
}

// How many solutions there are, up to `most`. Used to check the solver.
export function countSolutions(puzzle, most = 2) {
  const g = net(puzzle)
  const go = (lo, hi) => {
    if (settle(g, lo, hi, 2)) return 0
    const e = lo.findIndex((v, f) => v < hi[f])
    if (e < 0) return 1
    let total = 0
    for (let v = lo[e]; v <= hi[e] && total < most; v++) {
      const l = lo.slice(), h = hi.slice(); l[e] = h[e] = v
      total += go(l, h)
    }
    return Math.min(total, most)
  }
  return go(g.lanes.map(() => 0), g.lanes.map(() => 2))
}

const SIDE = (g, e, i) => { const l = g.lanes[e], fwd = l.a === i; return l.across ? (fwd ? 'to the right' : 'to the left') : fwd ? 'downwards' : 'upwards' }

// The next bridge that must be there, given what is built (which must be right
// so far), and one sentence saying why.
export function hint(puzzle, marks) {
  const g = net(puzzle), lo = marks.slice(), hi = marks.map(() => 2), ruledOut = {}
  for (let s; (s = nextStep(g, lo, hi));) {
    if (s.bad) return null
    if (s.lo == null) { if (s.why === 'seal' || s.why === 'trap') ruledOut[s.e] = s.why; apply(s, lo, hi); continue }
    return { e: s.e, to: s.lo, at: s.at, why: explain(g, marks, s, ruledOut) }
  }
  return null
}

function explain(g, marks, s, ruledOut) {
  const more = marks[s.e] ? 'a second bridge' : s.lo === 2 ? 'two bridges' : 'a bridge'
  if (s.why === 'link') return 'Without a bridge here, the islands would fall into two separate groups.'
  if (s.why === 'try') {
    const lack = `Without ${more} here, `
    if (s.wall.bad !== 'few') return `${lack}some islands would end up cut off from the rest.`
    const { need } = g, i = s.wall.at
    return `${lack}${i === g.lanes[s.e].a || i === g.lanes[s.e].b ? 'this' : 'a nearby'} ${need[i]} could not get enough bridges.`
  }
  const i = s.at, k = g.need[i], room = (j) => g.need[j] - degree(g, marks, j)
  const takes = (e) => (blocked(g, marks, e) ? 0 : Math.min(2 - marks[e], room(other(g.lanes[e], i))))
  const open = g.around[i].filter((e) => takes(e) > 0)
  const shut = open.find((e) => e !== s.e && ruledOut[e])
  if (shut != null) {
    const reason = ruledOut[shut] === 'seal' ? 'would cut a group off from the rest' : 'would leave another island stuck'
    return `Going ${SIDE(g, shut, i)} from this ${k} ${reason}, so it needs ${more} ${SIDE(g, s.e, i)}.`
  }
  if (open.length === 1) return `This ${k} has only one way left to go, ${SIDE(g, s.e, i)}.`
  const rest = open.reduce((sum, e) => (e === s.e ? sum : sum + takes(e)), 0)
  return `This ${k} still needs ${room(i)} and its other neighbours can take only ${rest}, so it needs ${more} ${SIDE(g, s.e, i)}.`
}

export const wrongBridges = ({ answer }, marks) => marks.flatMap((v, e) => (v > answer[e] ? [e] : []))

// What Hint does: it names a bridge that can't be right and takes it away when
// asked again (`named`), else it builds the next one.
export function advise(puzzle, marks, named) {
  const [bad] = wrongBridges(puzzle, marks), put = (at, to) => marks.map((v, e) => (e === at ? to : v))
  if (bad != null && named?.includes(bad)) return { next: put(bad, puzzle.answer[bad]), why: 'Took away the bridge that could not be right.' }
  if (bad != null) return { wrong: [bad], next: marks, why: 'The marked bridge cannot be right. Ask again to take it away.' }
  const h = hint(puzzle, marks)
  return h && { e: h.e, at: h.at, next: put(h.e, h.to), why: h.why }
}
