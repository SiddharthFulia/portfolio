// What a browser remembers for the scoreboards of the games, without a browser:
// which results count, whose name is on them, and what is never asked twice.
//
//   node scripts/test-scoreboard.mjs
import fs from 'node:fs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }

const { BOARDS, KINDS, PEOPLE, isBetter, nameOf, peopleOf, sayValue } = await import('../src/components/arcade/scoreboard/boards.js')
const { chooseFigure, figureFor, forget, hasSent, notThere, remember, weekOf, wouldCount } = await import('../src/components/arcade/scoreboard/mine.js')

const registry = fs.readFileSync(new URL('../src/components/arcade/gameRegistry.js', import.meta.url), 'utf8')
ok('every board belongs to a game', Object.keys(BOARDS).every((slug) => registry.includes(`slug: '${slug}'`)), `${Object.keys(BOARDS).length} games`)
ok('and says what counts there', Object.values(BOARDS).every((b) => KINDS[b.kind]))
ok('ten people, each with a name of their own', new Set(PEOPLE.map((p) => p.name)).size === 10 && nameOf('kwame') === 'Kwame' && nameOf('nobody') === '')
ok('a runner has its five, every other game all ten', peopleOf(BOARDS['temple-runner']).length === 5 && peopleOf(BOARDS.flappy).length === 10)
ok('metres are called metres', sayValue(BOARDS['subway-runner'], 2300).endsWith(' m') && !sayValue(BOARDS.flappy, 23).includes('m'))

ok('the week begins on Monday, in UTC', [['2026-12-28T00:00:00Z', '2026-12-28'], ['2027-01-03T23:59:59Z', '2026-12-28'], ['2027-01-04T00:00:00Z', '2027-01-04']].every(([at, monday]) => weekOf(Date.parse(at)) === monday))

const flappy = BOARDS.flappy, list = { game: 'flappy', difficulty: 'Easy' }
ok('nothing sent yet: every result counts', wouldCount(flappy, list, 1) && !hasSent())
remember(list, 40, 25)
ok('then only a better one of this week or of all time', [[24, false], [25, false], [26, true], [40, true], [41, true]].every(([v, yes]) => wouldCount(flappy, list, v) === yes))
ok('another difficulty is another list', wouldCount(flappy, { ...list, difficulty: 'Hard' }, 1))
kept.set('codex.board.sent', JSON.stringify({ 'flappy|Easy|': { all: 40, week: 40, of: '2020-01-06' } }))
ok('a new week begins again', wouldCount(flappy, list, 3))
notThere(list, 'week')
ok('last week stays known when this week is empty', hasSent())
notThere(list, 'all')
ok('a line the server no longer has is forgotten', !hasSent())
remember(list, 40, 40); forget()
ok('taken away: nothing is left of it', !hasSent() && wouldCount(flappy, list, 1))
ok('more points are better', isBetter(flappy, 3, 2) && !isBetter(flappy, 2, 2))

chooseFigure('ayla')
ok('the chosen figure is kept', kept.get('codex.board.figure') === 'ayla' && figureFor('flappy', flappy) === 'ayla')
ok('a runner goes by the figure one runs with', figureFor('subway-runner', BOARDS['subway-runner']) === 'ines')
kept.set('codex.subway-runner.figure', 'teo')
ok('also after another one was picked', figureFor('subway-runner', BOARDS['subway-runner']) === 'teo')

kept.set('codex.board.sent', '{broken')
ok('something broken in the storage does no harm', wouldCount(flappy, list, 1) && !hasSent())
globalThis.localStorage = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') }, removeItem() { throw new Error('no') } }
remember(list, 1, 1); chooseFigure('lin')
ok('nor does a browser that keeps nothing', wouldCount(flappy, list, 1) && figureFor('flappy', flappy) === 'lin')

console.log(failed ? `${failed} failed` : 'all good')
process.exitCode = failed ? 1 : 0
