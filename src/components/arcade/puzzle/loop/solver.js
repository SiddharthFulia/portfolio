import { across, CROSS, LINE } from './grid.js'

// One solver for every loop puzzle. A rule is a few edges and the ways they may
// be filled in: { edges: [ids], ok: [bit masks of which are lines], ... }.
// Points give "none or two", clues give their own, and one more rule spans the
// board: never close a loop before everything is satisfied.
//
// It reasons the way a person does. Either a rule leaves one choice, or a choice
// is ruled out by following it a few steps until something breaks. How many
// steps that takes is what makes a puzzle hard.
const bits = (m) => { let k = 0; while (m) { m &= m - 1; k++ } return k }

export function makeModel(g, clues) {
  const dots = g.out.map((out, v) => {
    const edges = out.filter((e) => e >= 0)
    return { dot: v, edges, ok: Array.from({ length: 1 << edges.length }, (_, m) => m).filter((m) => bits(m) === 0 || bits(m) === 2) }
  })
  const rules = [...clues, ...dots]
  const touching = Array.from({ length: g.size }, () => [])
  rules.forEach((rule, i) => rule.edges.forEach((e) => touching[e].push(i)))
  return { g, rules, clues, touching }
}

const read = (rule, marks) => {
  let on = 0, off = 0
  rule.edges.forEach((e, i) => { if (marks[e] === LINE) on |= 1 << i; else if (marks[e] === CROSS) off |= 1 << i })
  return [on, off]
}
// Can the rule still be met? Is it met by the lines there are now?
export const canMeet = (rule, marks) => { const [on, off] = read(rule, marks); return rule.ok.some((m) => (m & on) === on && !(m & off)) }
export const isMet = (rule, marks) => rule.ok.includes(read(rule, marks)[0])

// The edges a rule leaves no choice about, as [[edge, mark], ...], or null if it is broken.
function forced(rule, marks) {
  const [on, off] = read(rule, marks)
  let all = ~0, any = 0, left = 0
  for (const m of rule.ok) if ((m & on) === on && !(m & off)) { all &= m; any |= m; left++ }
  if (!left) return null
  const found = []
  rule.edges.forEach((e, i) => {
    const b = 1 << i
    if ((on | off) & b) return
    if (all & b) found.push([e, LINE])
    else if (!(any & b)) found.push([e, CROSS])
  })
  return found
}

// Follows the rules from `marks`, or from one guess on top of them, until nothing
// more is certain. `log` says why each new edge is there: its rule and the edges
// that rule rested on. `broken` is the rule that failed; a loop that closed too
// early counts as a rule with `ring: true`. `done` means the puzzle is finished.
export function follow({ g, rules, touching }, marks, guess) {
  const now = marks.slice(), log = new Map(), queue = [], waiting = new Uint8Array(rules.length)
  const end = Array.from({ length: g.points }, (_, v) => v) // the far end of the path that ends here
  let broken = null, done = false, lines = 0

  const wake = (i) => { if (!waiting[i]) { waiting[i] = 1; queue.push(i) } }
  const ring = (v) => { // the path that starts at v
    const edges = []
    for (let came = -1; ;) {
      const e = g.out[v].find((x) => x >= 0 && x !== came && now[x] === LINE)
      if (e === undefined || edges.includes(e)) return { ring: true, edges }
      edges.push(e)
      v = across(g, e, v)
      came = e
    }
  }
  const finishes = (path) => path.edges.length === lines && rules.every((r) => isMet(r, now))
  const join = (e) => { // true when this line closed a loop
    const [u, v] = g.ends[e], a = end[u], b = end[v]
    lines++
    end[a] = b
    end[b] = a
    return a === v
  }
  const closeOff = (a) => { // the two ends of a path are side by side: may they meet?
    const link = g.out[a].find((x) => x >= 0 && !now[x] && across(g, x, a) === end[a])
    if (link === undefined || end[a] === a) return
    const path = ring(a)
    now[link] = LINE
    const good = finishes(path)
    now[link] = 0
    if (!good) set(link, CROSS, path)
  }
  const set = (e, mark, rule) => {
    if (now[e]) return
    now[e] = mark
    log.set(e, { mark, rule, on: rule ? rule.edges.filter((x) => x !== e && now[x]) : [] })
    touching[e].forEach(wake)
    if (mark !== LINE) return
    const a = end[g.ends[e][0]]
    if (join(e)) { const path = ring(g.ends[e][0]); if (finishes(path)) done = true; else broken = path } else closeOff(a)
  }

  // Lines that were there already.
  let closed = -1
  g.ends.forEach((_, e) => { if (now[e] === LINE && join(e)) closed = g.ends[e][0] })
  if (closed >= 0) { const path = ring(closed); if (finishes(path)) done = true; else broken = path }
  else if (guess) set(guess[0], guess[1], null)
  else { rules.forEach((_, i) => wake(i)); end.forEach((b, a) => { if (b > a) closeOff(a) }) }
  while (queue.length && !broken && !done) {
    const i = queue.shift(), next = forced(rules[i], now)
    waiting[i] = 0
    if (!next) broken = rules[i]
    else for (const [e, mark] of next) if (!broken && !done) set(e, mark, rules[i])
  }
  return { marks: now, log, broken, done }
}

// Only the steps the contradiction really needed.
function steps({ log, broken }) {
  const used = new Set(), todo = [...broken.edges]
  while (todo.length) {
    const e = todo.pop()
    if (used.has(e) || !log.has(e)) continue
    used.add(e)
    todo.push(...log.get(e).on)
  }
  return used.size - 1
}

const other = (mark) => (mark === LINE ? CROSS : LINE)
function* guesses(model, marks) {
  for (let e = 0; e < model.g.size; e++) if (!marks[e]) for (const mark of [CROSS, LINE]) {
    const end = follow(model, marks, [e, mark])
    if (end.broken) yield { moves: [[e, other(mark)]], look: steps(end), broken: end.broken }
  }
}

// The easiest next move from here: { moves, rule } when a rule settles it, or
// { moves, look, broken } when the other choice breaks after `look` steps.
export function nextStep(model, marks) {
  let best = null
  const keep = (step, cost) => { if (!best || cost < best.cost) best = { ...step, cost } }
  for (const rule of model.rules) {
    const moves = forced(rule, marks)
    if (moves?.length) keep({ moves, rule, look: 0 }, (moves.some(([, m]) => m === LINE) ? 0 : 2) + (rule.dot === undefined ? 0 : 1))
  }
  if (best) return best
  const { log } = follow(model, marks)
  for (const [e, { mark, rule }] of log) return { moves: [[e, mark]], rule, look: 0 }
  for (const step of guesses(model, marks)) keep(step, step.look * 2 + (step.moves[0][1] === LINE ? 0 : 1))
  return best
}

// Fills in all that can be proven when looking at most `depth` steps ahead. Every
// step is certain, so `done` also proves there is no second solution.
export function solve(model, depth, marks = new Array(model.g.size).fill(0)) {
  let looks = 0
  for (;;) {
    const at = follow(model, marks)
    marks = at.marks
    if (at.done || at.broken || depth < 1) return { ...at, looks }
    const before = marks
    for (const { moves: [[e, mark]], look } of guesses(model, before)) if (look <= depth && !marks[e]) { if (marks === before) marks = marks.slice(); marks[e] = mark; looks++ }
    if (marks === before) return { ...at, looks }
  }
}
