// Plays Angry Slings without a picture: node scripts/test-slings.mjs
// Every tower must stand by itself, every level can be won on each difficulty,
// no round goes on for ever, and points are paid as the rules say. Then a person
// whose aim is a little off plays every level: 25 times, or as often as you say
// (node scripts/test-slings.mjs 100, some minutes).
import * as rules from '../src/pages/arcade/angry-slings/rules.js'
import { dice, play } from './human-slinger.mjs'

const { DIFFICULTIES, LEVELS, SLING_X, left, newLevel, shoot, special, step, whole } = rules

let bad = 0
const ok = (what, good, more = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`) }
const quiet = () => {}
const pull = (a, p) => [-Math.cos(a) * p, Math.sin(a) * p]

// Untouched, a tower stands and no jar breaks.
for (const [i, level] of LEVELS.entries()) {
  const s = newLevel(i, DIFFICULTIES.Hard)
  for (let n = 0; n < 900; n++) step(s, quiet)
  ok(`${level.name} stands by itself`, whole(s) === level.jars.length && s.blocks.every((b, k) => Math.hypot(b.x - level.blocks[k].x, b.y - level.blocks[k].y) < 3))
}

for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const won = LEVELS.map(() => 0), tries = 120
  let steps = 0, longest = 0, odd = 0
  // A level nobody has won by chance yet is tried on.
  for (const i of LEVELS.keys()) for (let g = 0; g < tries || (!won[i] && g < 2000); g++) {
    const any = dice(97 + g * 7919 + i * 131), s = newLevel(i, cfg), had = left(s)
    let n = 0, earned = 0
    const tell = (what, a) => { if (what === 'jar') earned += 500; if (what === 'cleared') earned += a }
    while (!s.over && n++ < 20000) {
      if (s.ready && !s.flying && any() < 0.05) shoot(s, ...pull(any() * 1.1, 45 + any() * 35))
      if (s.flying && any() < 0.012) special(s)
      step(s, tell)
      if (![...s.blocks, ...s.jars].every((o) => Number.isFinite(o.x + o.y))) { odd++; break }
    }
    steps += n; longest = Math.max(longest, n)
    if (s.over === 'cleared') won[i]++
    if (!s.over || s.score < earned || s.thrown + left(s) !== had || (s.over === 'cleared') !== (whole(s) === 0)) odd++
  }
  ok(`${mode}: all rounds end as they should`, !odd, `${steps} steps, the longest ${Math.round(longest / 60)} s`)
  ok(`${mode}: every level can be won`, won.every(Boolean), `with random throws ${won.map((n) => Math.round((n / tries) * 100)).join(', ')} of 100`)
}

{ // a stone thrown flat goes to the right, a short pull is no throw, and a stone has one special move
  const s = newLevel(0, DIFFICULTIES.Medium)
  ok('a pull below 15 is no throw', !shoot(s, -10, 0) && s.thrown === 0)
  shoot(s, -80, 0); step(s, quiet)
  ok('it flies away from the pull', s.flying.x > SLING_X - 80 && s.flying.vx > 0)
  ok('a pebble has no special move', !special(s))
  const f = newLevel(3, DIFFICULTIES.Medium); shoot(f, -80, 20); step(f, quiet)
  const was = f.flying.vx
  ok('a flint gets faster once', special(f) && f.flying.vx > was && !special(f))
}
const ROUNDS = Number(process.argv[2]) || 25, LEAST = { Easy: 65, Medium: 20, Hard: 1 }, MIDDLE = { Easy: 80, Medium: 30, Hard: 10 }
console.log(`\nwon by a person, of 100 (${ROUNDS} rounds each)\nlevel   ${LEVELS.map((_, i) => String(i + 1).padStart(5)).join('')}  middle`)
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const won = LEVELS.map((_, i) => Math.round((100 * Array.from({ length: ROUNDS }, (_, g) => play(rules, i, cfg, dice(97 + g * 7919 + i * 131))).filter((r) => r.won).length) / ROUNDS)), middle = Math.round(won.reduce((a, b) => a + b) / won.length)
  console.log(`${mode.padEnd(8)}${won.map((n) => String(n).padStart(5)).join('')}${String(middle).padStart(8)}`)
  ok(`${mode}: a shaky aim is good enough on every level`, middle >= MIDDLE[mode] && won.every((n) => n >= LEAST[mode]))
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
