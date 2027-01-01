// What the page says about waiting: node scripts/algorithms/test-in-line.mjs
import { lineSaid, shownSeconds } from '../../src/algorithms/ui/inLine.js'

let bad = 0
const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${text}`) }
const e = (at, position, estimateMs, again) => ({ at, position, estimateMs, ...(again && { again }) })
const is = (events, now, want, why) => { const got = lineSaid(events, now); say(got === want, `${why}: “${got}”${got === want ? '' : `, wanted “${want}”`}`) }
const MANY = 'Many people are running programs right now, this takes a little longer.'

say([[0, 5], [-9000, 5], [1, 5], [5000, 5], [5001, 10], [41200, 45], [60000, 60], [60001, 90], [90000, 90], [90001, 120], [151000, 180]].every(([ms, s]) => shownSeconds(ms) === s), 'rounded up, to 5 seconds below a minute and to half minutes above, never 0')
is([e(0, 37, 38000)], 0, 'Number 37 in line', 'at the press only the place')
is([e(0, 37, 38000)], 1999, 'Number 37 in line', 'just before two seconds')
is([e(0, 37, 38000)], 2000, 'Number 37 in line, about 40 seconds', 'then the time as well')
is([e(0, 37, 38000)], 9000, 'Number 37 in line, about 30 seconds', 'it counts down by itself')
is([e(0, 37, 38000)], 99000, 'Number 37 in line, about 5 seconds', 'and never says 0')
is([e(0, 1, 1200)], 2100, 'You are next, about 5 seconds', 'the first in line')
is([e(0, 1, 1200)], 300, 'You are next', 'the first in line, right after the press')
is([e(0, 1200, 400000)], 3000, 'Number 1,200 in line, about 7 minutes', 'many, and whole minutes')
is([e(0, 80, 62000)], 2000, 'Number 80 in line, about 1 minute', 'one minute')
is([e(0, 80, 80000)], 2000, 'Number 80 in line, about 1½ minutes', 'and a half')
is([e(0, 37, 10000), e(700, 37, 30000), e(1500, 37, 70000)], 2500, 'Number 37 in line, about 1½ minutes', 'what grows in the first two seconds, nobody has seen')
is([e(0, 37, 10000), e(700, 37, 30000), e(1500, 37, 55000), e(4000, 36, 65000)], 4000, 'Number 36 in line, about 1½ minutes', 'afterwards it may grow once')
is([e(0, 37, 20000), e(3000, 37, 40000), e(6000, 36, 60000)], 6000, `Number 36 in line. ${MANY}`, 'the second time a sentence takes its place')
is([e(0, 37, 20000), e(3000, 37, 40000), e(6000, 36, 60000), e(9000, 12, 15000)], 9000, `Number 12 in line. ${MANY}`, 'which stays, beside the place')
is([e(0, 37, 21000), e(3000, 37, 19500), e(6000, 36, 16900), e(8000, 35, 19900)], 8000, 'Number 35 in line, about 20 seconds', 'a jump that the rounding swallows is none')
is([e(0, 9, 21000), e(3000, 8, 12000), e(5000, 7, 9000)], 5000, 'Number 7 in line, about 10 seconds', 'faster than thought is no growth')
is([e(0, 9, 20000), e(3000, 9, 40000), e(6000, 9, 60000), e(7000, 1, 20000, true)], 7500, 'You are next', 'cut off by a restart: two quiet seconds again')
is([e(0, 9, 20000), e(3000, 9, 40000), e(6000, 9, 60000), e(7000, 2, 20000, true), e(10000, 2, 30000)], 10000, 'Number 2 in line, about 30 seconds', 'and it may grow once more')
is([e(0, 3)], 5000, 'Number 3 in line', 'a server that names no time')
is([{ at: 0 }], 5000, 'It starts in a moment.', 'nor a place')
is([], 0, 'It starts in a moment.', 'nothing told yet')
// A hundred presses in a quarter of a second: figures as they come then, looked at ten times a second
const rush = [e(0, 60, 24000), ...Array.from({ length: 58 }, (_, i) => e(250 + i * 900, 59 - i, 52000 - i * 880 + (i % 7 === 3 ? 2600 : 0)))]
const seen = []; for (let t = 0; t < 52000; t += 100) { const s = lineSaid(rush.filter((x) => x.at <= t), t); if (s !== seen.at(-1)) seen.push(s) }
const figures = seen.map((s) => /about (\d+)(½)? (second|minute)/.exec(s)).filter(Boolean).map(([, n, half, unit]) => (unit === 'minute' ? 60 : 1) * (+n + (half ? 0.5 : 0))), up = figures.filter((f, i) => i && f > figures[i - 1]).length
say(up <= 1, `in a rush the time grew ${up} times before somebody’s eyes, ${seen.length} sentences in 52 seconds`)

console.log(bad ? `\n${bad} thing(s) to mend.` : '\nAll right.')
process.exit(bad ? 1 : 0)
