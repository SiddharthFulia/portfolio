// The rules of Whack-a-Mole without picture or sound. Time only passes in
// pass(), so a pause stops everything, also those who are looking out.
//
//   const run = newRound(cfg, tell)      tell(what, detail) for every event:
//     'up' { i, one }, 'gone' { i, one }, 'level' n, 'wide', 'goal', 'over'
//   pass(run, ms)                        time goes on
//   strike(run, i)                       → { pts, one } for a hit, null for an empty hole
//
// Holes are numbered row by row, 0 to 8 and from level 6 on 0 to 24. The first
// nine are then the middle of the upper three rows (inWide).

export const DIFFICULTIES = {
  Easy:   { popDuration: 2000, popFreq: 1200, goldenRate: 0.20, gameLen: 90, goal: 60 },
  Medium: { popDuration: 1300, popFreq: 900,  goldenRate: 0.07, gameLen: 60, goal: 72 },
  Hard:   { popDuration: 1000, popFreq: 640,  goldenRate: 0.05, gameLen: 45, goal: 60 },
}

const TICK = 60       // who ducks and which level it is, is looked up this often
const DOWN = 260      // a hole is taken this long after a hit
const SEEN = 620      // nobody ducks sooner than this, unless Custom says so
const GOLD = 560      // the golden ones neither
export const WIDE_AT = 6

export const inWide = (i) => Math.floor(i / 3) * 5 + (i % 3) + 1

export const tuning = (level, cfg) => ({
  every: Math.max(200, cfg.popFreq - (level - 1) * 65),
  stays: Math.max(Math.min(cfg.popDuration, SEEN), cfg.popDuration - (level - 1) * 90),
  holes: level >= WIDE_AT ? 25 : 9,
})

const levelAt = (t) => Math.min(9, 1 + Math.floor(t / 8000))

// How many have to be hit. For Custom it is what a calm hand gets: fewer of those
// that duck soon, and never more than about one a second.
export function goalOf(cfg) {
  if (cfg.goal) return cfg.goal
  let sum = 0
  for (let t = 0; t < cfg.gameLen; t++) {
    const { every, stays } = tuning(levelAt(t * 1000), cfg)
    sum += Math.min(1050 / every, 1.1) * Math.max(0.01, Math.min(0.75, (stays - 480) / 700))
  }
  return Math.max(3, Math.floor(sum * 0.85))
}

export function newRound(cfg, tell = () => {}, any = Math.random) {
  const run = {
    cfg, tell, any,
    t: 0, end: cfg.gameLen * 1000, over: false, goal: goalOf(cfg), won: false,
    level: 1, holes: Array(25).fill(null), wide: false,
    score: 0, combo: 0, most: 0, hits: 0, misses: 0, gone: 0, seen: 0,
    ticked: 0, next: 0,
  }
  run.next = wait(run)
  return run
}

const wait = (run) => run.t + tuning(run.level, run.cfg).every * (0.6 + run.any() * 0.7)

function comeUp(run) {
  const { stays, holes } = tuning(run.level, run.cfg), free = []
  for (let i = 0; i < holes; i++) if (!run.holes[i]) free.push(i)
  if (free.length) {
    const i = free[Math.floor(run.any() * free.length)], golden = run.any() < run.cfg.goldenRate
    const one = { id: ++run.seen, golden, from: run.t, until: run.t + (golden ? Math.max(stays * 0.65, Math.min(stays, GOLD)) : stays), hit: false, hitAt: 0 }
    run.holes[i] = one
    run.tell('up', { i, one })
  }
  run.next = wait(run)
}

function look(run) {
  if (run.t >= run.end) { run.over = true; run.tell('over'); return }
  run.holes.forEach((one, i) => {
    if (!one) return
    if (one.hit ? run.t - one.hitAt > DOWN : run.t > one.until) {
      run.holes[i] = null
      if (!one.hit) { run.gone++; run.tell('gone', { i, one }) }
    }
  })
  const level = levelAt(run.t)
  if (level === run.level) return
  run.level = level
  if (!run.wide && level >= WIDE_AT) {
    const were = run.holes.slice(0, 9)
    run.holes.fill(null)
    were.forEach((one, i) => { run.holes[inWide(i)] = one })
    run.wide = true
    run.tell('wide')
  }
  run.next = wait(run) // a new level does not wait for the old pace
  run.tell('level', level)
}

export function pass(run, ms) {
  const to = run.t + ms
  while (!run.over) {
    const tick = run.ticked + TICK, at = Math.min(run.next, tick)
    if (at > to) break
    run.t = at
    if (at === tick) { run.ticked = tick; look(run) } else comeUp(run)
  }
  if (!run.over) run.t = to
}

export function strike(run, i) {
  const one = run.holes[i]
  if (!one || one.hit) { run.misses++; run.combo = 0; return null }
  const pts = (one.golden ? 300 : 100) + run.combo * 20
  run.score += pts
  run.hits++
  run.combo++
  run.most = Math.max(run.most, run.combo)
  one.hit = true
  one.hitAt = run.t
  if (!run.won && run.hits >= run.goal) { run.won = true; run.tell('goal') }
  return { pts, one }
}
