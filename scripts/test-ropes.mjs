// Plays Rope Cutter without a picture: node scripts/test-ropes.mjs
// Every level can be won on each difficulty, no round goes on for ever once all
// twines are cut, and points are paid as the rules say. Then a person who cuts a
// little too early or too late plays every level: no level may hang on one exact
// moment.
import * as rules from '../src/pages/arcade/rope-cutter/rules.js'
import { dice, findPlan, play } from './human-cutter.mjs'

const { BULB_R, DIFFICULTIES, DROP_R, H, LEVELS, W, cut, holds, newLevel, pop, snip, step } = rules

let bad = 0
const ok = (what, good, more = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`) }
const quiet = () => {}

for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const won = LEVELS.map(() => 0), most = LEVELS.map(() => 0), tries = 400
  let steps = 0, odd = 0
  for (const i of LEVELS.keys()) for (let g = 0; g < tries || (!won[i] && g < 6000); g++) {
    const any = dice(97 + g * 7919 + i * 131), s = newLevel(i, cfg), patience = 0.004 + any() * 0.03
    let n = 0, earned = 0
    const tell = (what, a) => { if (what === 'drop') earned += 500; if (what === 'caught') earned += 1000 + a * 500 }
    while (!s.over && n++ < 6000) {
      if (!s.caught && (any() < patience || n > 900)) {
        const twines = s.twines.map((_, r) => r).filter((r) => holds(s, r)), bubbles = s.bubbles.filter((b) => b.whole), pick = Math.floor(any() * (twines.length + bubbles.length))
        if (pick < twines.length) { const mine = s.links.filter((l) => l.twine === twines[pick]); snip(mine[Math.floor(any() * mine.length)], tell) } else if (bubbles.length) { const b = bubbles[pick - twines.length]; if (b.holds || any() < 0.2) pop(s, b.x, b.y, tell) }
      }
      step(s, tell)
      if (!s.points.every((p) => Number.isFinite(p.x + p.y))) { odd++; break }
    }
    steps += n
    if (s.over === 'grown') { won[i]++; most[i] = Math.max(most[i], s.got) }
    if (!s.over || s.score !== earned || (s.over === 'grown') !== s.caught || s.got > 3) odd++
  }
  ok(`${mode}: all rounds end as they should`, !odd, `${steps} steps`)
  ok(`${mode}: every level can be won`, won.every(Boolean), `by chance ${won.map((n) => Math.round((n / tries) * 100)).join(', ')} of 100; most drops ${most.join(' ')}`)
}

{ // cutting
  const s = newLevel(0, DIFFICULTIES.Medium)
  for (let n = 0; n < 600; n++) step(s, quiet)
  ok('the twine holds the bulb', !s.over && s.bulb.y < H - 100 && holds(s, 0), `bulb at ${s.bulb.y.toFixed(0)}`)
  const mid = s.links[4]
  cut(s, mid.a.x - 40, mid.a.y - 40, mid.a.x - 30, mid.a.y - 30, quiet); ok('a stroke beside it cuts nothing', holds(s, 0))
  cut(s, 0, (mid.a.y + mid.b.y) / 2, W, (mid.a.y + mid.b.y) / 2, quiet); ok('a stroke across it cuts', !holds(s, 0))
  let n = 0; while (!s.over && n++ < 600) step(s, quiet)
  ok('then the level ends', !!s.over, `${s.over} after ${n} steps`)
}
{ // a slow stroke against a twine that swings: neither may slip through the other
  let strokes = 0, cuts = 0
  for (const i of LEVELS.keys()) for (let g = 0; g < 40; g++) {
    const any = dice(7 + g * 77 + i), s = newLevel(i, DIFFICULTIES.Medium)
    for (let n = 0; n < 40 + any() * 120; n++) step(s, quiet)
    const mine = s.links.filter((l) => l.twine === 0), l = mine[2 + Math.floor(any() * (mine.length - 4))], a = any() * Math.PI * 2, mid = () => [(l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2], speed = 4 + any() * 8
    const long = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y), across = Math.abs(Math.cos(a) * (l.b.y - l.a.y) - Math.sin(a) * (l.b.x - l.a.x)) / long
    if (across < 0.7 || s.caught) continue
    let at = [mid()[0] - Math.cos(a) * 40, mid()[1] - Math.sin(a) * 40]
    for (let q = -40; q <= 40 && holds(s, 0); q += speed) { const to = [mid()[0] + Math.cos(a) * q, mid()[1] + Math.sin(a) * q]; cut(s, ...at, ...to, quiet); at = to; step(s, quiet) }
    strokes++; if (!holds(s, 0)) cuts++
  }
  ok('a stroke across a swinging twine always cuts it', cuts === strokes, `${cuts} of ${strokes}`)
}
{ // a drop needs a touch
  const s = newLevel(0, DIFFICULTIES.Medium), d = s.drops[0]
  Object.assign(s.bulb, { x: d.x + BULB_R + DROP_R + 4, y: d.y, px: d.x + BULB_R + DROP_R + 4, py: d.y }); for (const l of s.links) l.cut = true
  step(s, quiet); ok('a drop beside the bulb stays', !d.taken); Object.assign(s.bulb, { x: d.x, y: d.y, px: d.x, py: d.y }); step(s, quiet); ok('one that it touches is taken', d.taken && s.score === 500)
}
console.log(`\nwon by a person who knows what to cut, of 100\nlevel   ${LEVELS.map((_, i) => String(i + 1).padStart(5)).join('')}  middle`)
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const won = LEVELS.map((_, i) => { const plan = findPlan(rules, i, cfg, dice(11 + i)); return plan ? Array.from({ length: 100 }, (_, g) => play(rules, i, cfg, plan, dice(97 + g * 7919 + i * 131))).filter(Boolean).length : 0 })
  console.log(`${mode.padEnd(8)}${won.map((n) => String(n).padStart(5)).join('')}${String(Math.round(won.reduce((a, b) => a + b) / won.length)).padStart(8)}`)
  ok(`${mode}: no level hangs on one exact moment`, won.every((n) => n >= (mode === 'Easy' ? 80 : 60)))
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)
