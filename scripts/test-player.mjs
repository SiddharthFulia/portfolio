// The names of guests, and what /player reads out of the browser.
//   node scripts/test-player.mjs
import { CASTS } from '../src/components/arcade/runner/casts.js'
import { cleanName } from '../src/components/play/shared/names.js'
import { FIGURES, FIRST, SECOND } from '../src/lib/player/card.js'
import { WHO } from '../src/components/play/shared/look.js'
import { readProgress, timeWords } from '../src/lib/player/progress.js'

let wrong = 0
const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { wrong += 1; console.log(`NO  ${what}\n    is     ${JSON.stringify(got)}\n    should ${JSON.stringify(want)}`) } }

const first = FIRST, second = SECOND
is('no word twice', new Set([...first, ...second]).size, first.length + second.length)
for (const a of first) for (const b of second) is(`${a} ${b} may stand at a table`, cleanName(`${a} ${b}`), { name: `${a} ${b}` })

is('the ten people', FIGURES, [...CASTS.subway, ...CASTS.temple].map((p) => p.id))
is('the same ten at the tables', WHO, FIGURES)

is('time in words', [0, 40, 60, 3599, 3600, 11040].map(timeWords), [null, 'less than a minute', '1 minute', '59 minutes', '1 hour', '3 hours'])

const shown = (all) => readProgress(all).map(({ game, seconds, levels, facts }) => [game, seconds, levels, ...facts])
is('nothing yet', shown({}), [])
is('broken values are left out', shown({ 'codex.flappy.best': 'NaN', 'sid-sokoban-stars': '{', 'algo-progress': 'null' }), [])
is('points and time', shown({ 'codex.flappy.best': '1370', 'codex.flappy.time': '4210' }), [['flappy', 4210, 0, 'Best 1,370']])
is('a best time is a time', shown({ 'codex.minesweeper.best.Easy': '48', 'codex.minesweeper.best.Hard': '191' }), [['minesweeper', 0, 0, 'Easy 0:48', 'Hard 3:11']])
is('a best number of moves is none', shown({ 'codex.lights-out.best.Easy': '9' }), [['lights-out', 0, 0, 'Easy 9 moves']])
is('levels', shown({ 'sid-sokoban-stars': '{"1":3,"2":0,"3":1}' }), [['sokoban', 0, 2, '2 levels cleared']])
is('levels that only have a time', shown({ 'codex.snake.times': '{"Easy|1":{"time":4200},"Hard|1":{"time":9100},"|2":{"time":800}}' }), [['snake', 0, 3, '3 levels cleared']])
is('a time without a level is no level', shown({ 'codex.lights-out.times': '{"Easy|":{"time":42300},"Hard|":{"time":61000}}', 'codex.lights-out.time': '120' }), [['lights-out', 120, 0]])
is('nor beside a best', shown({ 'golf-best': '31', 'codex.golf.times': '{"|":{"strokes":31}}' }), [['golf', 0, 0, '31 strokes']])
is('the most played first', shown({ 'codex.snake.time': '70', 'codex.flappy.time': '900', 'codex.snake.best': '4' }).map(([game]) => game), ['flappy', 'snake'])

console.log(wrong ? `${wrong} wrong` : `${first.length * second.length} names, and what /player reads: right`)
process.exit(wrong ? 1 : 0)
