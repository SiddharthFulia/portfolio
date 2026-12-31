// Can somebody who has never played win a race in Marigold Mile? A simulated beginner
// (human-player.mjs) sees everything 250 ms late, needs a moment to choose a lane, presses one
// key after the other, a little too early or too late, and overlooks a row now and then.
// Easy: at least 80 of 100 won, Medium 30 to 70, Hard some.
//
//   node scripts/test-marigold-mile.mjs [races per level, 100] [seats, 2]
//
// With more seats the others are computer players of the same level, and winning is being first.
import { BEGINNER, FAIR, player } from './human-player.mjs'

const DIR = new URL('../src/components/play/shared/', import.meta.url)
const { default: R, FREE, HIGH, JUMP, LEFT, LOW, RIGHT, SLIDE, WALL, courseOf } = await import(new URL('games/marigold-mile.js', DIR))
const { Track } = await import(new URL('track.js', DIR))
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** Asked 60 times a second, answers with an input. `n` counts those. */
function beginner(seat, me) {
  let row = -1, plan = null, press = 0, until = 0, free = 0
  return (s, n) => {
    const seen = me.see(() => ({ ...s.runners[seat] })), { rows } = courseOf(s.seed)
    if (n < until) return { b: press }
    if (press) { press = 0; return { b: 0 } }
    if (!seen || seen.time) return { b: 0 }
    const next = rows[seen.at]
    if (!next) return { b: 0 }
    // They know how fast they are and that they see late, only not exactly.
    const time = (next.d - seen.d) / Math.max(4, seen.v) - me.late / 60
    if (row !== seen.at) {
      if (time > 1.5) return { b: 0 }
      row = seen.at
      plan = { at: n + 12 + me.any() * 16, lane: seen.lane, off: me.off(0.07), done: 0 }
      if (me.slips()) { plan.done = 1; return { b: 0 } }
      const worth = (l) => (next.lanes[l] === WALL ? 9 : next.lanes[l] === FREE ? 0 : 1) + Math.abs(l - seen.lane) * 0.7 + (me.any() + me.any() - 1) * 0.6
      plan.lane = [0, 1, 2].map((l) => [worth(l), l]).sort((a, b) => a[0] - b[0])[0][1]
    }
    if (n < plan.at || n < free) return { b: 0 }
    const tap = (b) => { press = b; until = n + 4; free = n + BEGINNER.gap; return { b } }
    const lane = s.runners[seat].lane // their own hand they know at once
    if (lane !== plan.lane && !plan.done) return tap(plan.lane > lane ? RIGHT : LEFT)
    const what = next.lanes[lane]
    if (plan.done || what === FREE || what === WALL) return { b: 0 }
    if (time > (what === LOW || what === HIGH ? 0.28 : 0.13) + plan.off) return { b: 0 }
    plan.done = 1
    return tap(what === HIGH ? SLIDE : JUMP)
  }
}

export function race(level, seats, seed) {
  const s = R.create({ seats, seed: seed * 7919, options: {} }), who = seed % seats, any = dice(seed * 127 + 11)
  const minds = Array.from({ length: seats }, (_, i) => ({ level, rand: seed * 131 + i })), tracks = minds.map(() => new Track(R.input.neutral)), ask = beginner(who, player(any, BEGINNER))
  let n = 0, end = null, k = 0
  while (!(end = R.over(s))) {
    n++
    if (n * 60 >= (k + 1) * 128) tracks[who].push(n, { ...ask(s, ++k), seen: 0 })
    if (n % 8 === 0) minds.forEach((mind, i) => { if (i !== who) tracks[i].push(n, { ...R.bot(s, i, mind), seen: 0 }) })
    R.step(s, tracks.map((t) => t.take(n)))
  }
  const me = s.runners[who], best = Math.min(...s.runners.filter((_, i) => i !== who).map((r) => r.time || Infinity))
  return { won: end.places[who].place === 1, seconds: me.time / 1000, hits: me.hits, gap: (best - me.time) / 1000, theirs: s.runners.filter((_, i) => i !== who).map((r) => r.hits) }
}

const [rounds = 100, seats = 2] = process.argv.slice(2).map(Number)
let wrong = 0
Object.entries(FAIR).forEach(([mode, [least, most]], i) => {
  const all = Array.from({ length: rounds }, (_, k) => race(i + 1, seats, k + 1)), of = Math.round((all.filter((r) => r.won).length / rounds) * 100)
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length, good = of >= least && of <= most
  wrong += !good
  console.log(`${good ? 'ok  ' : 'FAIL'} ${seats} seats, ${mode}: a beginner wins ${of} of 100 (${least} to ${most}), runs ${mean(all.map((r) => r.seconds)).toFixed(1)} s with ${mean(all.map((r) => r.hits)).toFixed(1)} mistakes, the others make ${mean(all.flatMap((r) => r.theirs)).toFixed(1)}; the race is decided by ${mean(all.map((r) => Math.abs(r.gap))).toFixed(1)} s`)
})
process.exitCode = wrong ? 1 : 0
