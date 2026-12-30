// What a browser remembers for the scoreboards of the games, without a browser:
// which results count, whose name is on them, and what is never asked twice.
//
//   node scripts/test-scoreboard.mjs
import fs from 'node:fs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }

const { BOARDS, KINDS, PEOPLE, clockOf, columnOf, nameOf, peopleOf, rankOf, sayValue } = await import('../src/components/arcade/scoreboard/boards.js')
const { chooseFigure, figureFor, forget, hasSent, notThere, remember, weekOf, wouldCount } = await import('../src/components/arcade/scoreboard/mine.js')

const registry = fs.readFileSync(new URL('../src/components/arcade/gameRegistry.js', import.meta.url), 'utf8')
ok('every board belongs to a game', Object.keys(BOARDS).every((slug) => registry.includes(`slug: '${slug}'`)), `${Object.keys(BOARDS).length} games`)
ok('and says what counts there', Object.values(BOARDS).every((b) => KINDS[b.kind] && columnOf(b)))
ok('ten people, each with a name of their own', new Set(PEOPLE.map((p) => p.name)).size === 10 && nameOf('kwame') === 'Kwame' && nameOf('nobody') === '')
ok('a runner has its five, every other game all ten', peopleOf(BOARDS['temple-runner']).length === 5 && peopleOf(BOARDS.flappy).length === 10)

for (const [slug, v, want] of [['flappy', 23, '23'], ['icy-tower', 40, '40'], ['tower-defense', 12, 'Wave 12'], ['minesweeper', 83000, '1:23'], ['mini-rts', 83400, '1:23.4'], ['reaction', 243, '243 ms'], ['reaction', 1230, '1.23 s'], ['lights-out', 0, 'Fewest'], ['lights-out', 2, '+2'], ['golf', 31, '31 strokes'], ['sokoban', 1, '1 move']]) ok(`${slug}: ${v} is written ${want}`, sayValue(BOARDS[slug], v) === want, sayValue(BOARDS[slug], v))
ok('metres are called metres', sayValue(BOARDS['subway-runner'], 230) === '230 m')
ok('a time over an hour', clockOf(3_725_000) === '62:05')

// What the games hand to GameShell (its props), and what goes on the board.
const read = (slug, props) => { const r = BOARDS[slug].read({ numbers: [], ...props }); return r && [r.value, r.level].filter((x) => x !== undefined).join(' ') }
for (const [what, slug, props, want] of [
  ['a score', 'galaga', { score: 12850 }, '12850'], ['a score that is no whole number', 'bullet-hell', { score: 10.5 }, '10'],
  ['nine holes', 'golf', { score: 34 }, '34'],
  ['a cleared field', 'minesweeper', { score: '12s' }, '12000'], ['one in less than a second', 'minesweeper', { score: '0s' }, '1000'],
  ['a Sudoku', 'sudoku', { score: '04:05', difficulty: 'Medium', numbers: [{ label: 'Hints left', value: 3 }] }, '245000'],
  ['a Sudoku with a hint', 'sudoku', { score: '04:05', difficulty: 'Medium', numbers: [{ label: 'Hints left', value: 2 }] }, null],
  ['a Sudoku without a clock', 'sudoku', { score: '—', difficulty: 'Easy', numbers: [{ label: 'Hints left', value: 6 }] }, null],
  ['level 7 of Sokoban', 'sokoban', { score: 16, level: 7 }, '16 7'], ['an own level of Sokoban', 'sokoban', { score: 16, level: 'Own' }, null],
  ['the second song', 'rhythm-tap', { score: 21000, level: '2 of 3' }, '21000 2'],
  ['one reaction', 'reaction', { score: '243 ms' }, '243 single'], ['an average', 'reaction', { score: '1.23 s', numbers: [{ label: 'Trials', value: '5 of 5' }] }, '1230 sequence'], ['a colour test', 'reaction', { score: '612 ms', numbers: [{ label: 'Correct', value: '9 of 10' }] }, '612 stroop'],
  ['a battle', 'mini-rts', { score: 130, numbers: [{ label: 'Wood', value: 3 }, { label: 'Time', value: '4:09' }] }, '249000'],
]) ok(`${what} is read`, read(slug, props) === want, String(read(slug, props)))
ok('a pencil puzzle says itself what counts', read('kakuro', { score: '1:20' }) === null)

const sorted = (kind, list) => list.map(([value, seconds]) => ({ value, seconds })).sort((a, b) => rankOf(kind, a) - rankOf(kind, b)).map((r) => `${r.value}/${r.seconds}`).join(' ')
ok('points: the most first', sorted('points', [[5, 9], [40, 9], [12, 9]]) === '40/9 12/9 5/9')
ok('time: the least first', sorted('time', [[9000, 9], [1200, 1]]) === '1200/1 9000/9')
ok('moves: the fewest first, then the quickest', sorted('moves', [[20, 50], [14, 300], [20, 30]]) === '14/300 20/30 20/50')

ok('the week begins on Monday, in UTC', [['2026-12-28T00:00:00Z', '2026-12-28'], ['2027-01-03T23:59:59Z', '2026-12-28'], ['2027-01-04T00:00:00Z', '2027-01-04']].every(([at, monday]) => weekOf(Date.parse(at)) === monday))

const flappy = BOARDS.flappy, list = { game: 'flappy', difficulty: 'Easy' }, of = (value, seconds = 60) => ({ value, seconds })
ok('nothing sent yet: every result counts', wouldCount(flappy, list, of(1)) && !hasSent())
remember(flappy, list, of(40), of(25))
ok('then only a better one of this week or of all time', [[24, false], [25, false], [26, true], [40, true], [41, true]].every(([v, yes]) => wouldCount(flappy, list, of(v)) === yes))
ok('another difficulty is another list', wouldCount(flappy, { ...list, difficulty: 'Hard' }, of(1)))
const golf = { game: 'golf', difficulty: 'Easy' }
remember(BOARDS.golf, golf, of(31, 200), of(31, 200))
ok('fewer strokes count, or as many in less time', [[32, 10, false], [31, 200, false], [31, 199, true], [30, 900, true]].every(([v, s, yes]) => wouldCount(BOARDS.golf, golf, of(v, s)) === yes))
const level = { game: 'sokoban', difficulty: '', level: '2' }
remember(BOARDS.sokoban, level, of(14), of(14))
ok('another level is another list', !wouldCount(BOARDS.sokoban, level, of(20)) && wouldCount(BOARDS.sokoban, { ...level, level: '3' }, of(20)))
kept.set('codex.board.sent', JSON.stringify({ 'flappy|Easy|': { all: -40, week: -40, of: '2020-01-06' } }))
ok('a new week begins again', wouldCount(flappy, list, of(3)))
notThere(list, 'week')
ok('last week stays known when this week is empty', hasSent())
notThere(list, 'all')
ok('a line the server no longer has is forgotten', !hasSent())
remember(flappy, list, of(40), of(40)); forget()
ok('taken away: nothing is left of it', !hasSent() && wouldCount(flappy, list, of(1)))

chooseFigure('ayla')
ok('the chosen figure is kept', kept.get('codex.board.figure') === 'ayla' && figureFor('flappy', flappy) === 'ayla')
ok('a runner goes by the figure one runs with', figureFor('subway-runner', BOARDS['subway-runner']) === 'ines')
kept.set('codex.subway-runner.figure', 'teo')
ok('also after another one was picked', figureFor('subway-runner', BOARDS['subway-runner']) === 'teo')

kept.set('codex.board.sent', '{broken')
ok('something broken in the storage does no harm', wouldCount(flappy, list, of(1)) && !hasSent())
globalThis.localStorage = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') }, removeItem() { throw new Error('no') } }
remember(flappy, list, of(1), of(1)); chooseFigure('lin')
ok('nor does a browser that keeps nothing', wouldCount(flappy, list, of(1)) && figureFor('flappy', flappy) === 'lin')

console.log(failed ? `${failed} failed` : 'all good')
process.exitCode = failed ? 1 : 0
