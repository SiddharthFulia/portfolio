// What a browser remembers for the scoreboards of the games, without a browser:
// which results count, whose name is on them, and what is never asked twice.
//
//   node scripts/test-scoreboard.mjs
import fs from 'node:fs'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const kept = new Map([['sid-guest-figure', 'lin']])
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
const read = (slug, props) => { const r = BOARDS[slug].read({ numbers: [], ...props }); return r && String(r.value) }
for (const [what, slug, props, want] of [
  ['a score', 'galaga', { score: 12850 }, '12850'], ['a score that is no whole number', 'bullet-hell', { score: 10.5 }, '10'],
  ['nine holes', 'golf', { score: 34 }, '34'],
  ['a cleared field', 'minesweeper', { score: '12s' }, '12000'], ['one in less than a second', 'minesweeper', { score: '0s' }, '1000'],
  ['a battle', 'mini-rts', { score: 130, numbers: [{ label: 'Wood', value: 3 }, { label: 'Time', value: '4:09' }] }, '249000'],
]) ok(`${what} is read`, read(slug, props) === want, String(read(slug, props)))

// A page that says itself what counts, and one with an end of its own: neither
// may lose that when a game is built anew.
const src = (path) => fs.readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
const app = src('App.jsx'), around = (dir) => { try { return fs.readdirSync(new URL(`../src/pages/arcade/${dir}/`, import.meta.url)).filter((f) => f.endsWith('.jsx')).map((f) => src(`pages/arcade/${dir}/${f}`)).join('') } catch { return '' } }
const pageOf = (slug) => {
  const name = new RegExp(`'/codex/${slug}'.*?<(Arcade\\w+)`).exec(app)[1], file = new RegExp(`const ${name}\\s.*?pages/arcade/(\\w+)"`).exec(app)[1]
  try { return src(`pages/arcade/${file}.jsx`) + around(slug) } catch { return around(file) }
}
const some = { score: '1:20', numbers: [{ label: 'Time', value: '1:20' }] }
const pages = Object.keys(BOARDS).map((slug) => ({ slug, page: pageOf(slug), itself: BOARDS[slug].read(some) === null }))
const without = (list) => list.map((p) => p.slug).join(', ')
const desk = /<(Loop|Shade)Desk|\.shell\}/ // the frames of the pencil puzzles
const mute = pages.filter(({ page, itself }) => itself !== (/\bresult=\{/.test(page) || desk.test(page)))
const blind = pages.filter(({ page }) => (/ownEndScreen/.test(page) || desk.test(page)) && !/<(EndChip|PuzzleDesk|PuzzleBar|GameOverlay|LoopDesk|ShadeDesk)/.test(page))
ok('a page says itself what a round gave where its board expects that, and only there', !mute.length, without(mute))
ok('every end leads to the scoreboard', !blind.length, without(blind))
const { LEVELS } = await import('../src/pages/arcade/RushHour/levels.js'), { DIFFICULTIES: boards2048 } = await import('../src/pages/arcade/twenty48/rules.js')
ok('Rush Hour has a list for each level', ['Easy', 'Medium', 'Hard'].every((m) => LEVELS[m].length === BOARDS['rush-hour'].levels.length))
ok('2048: the window names the boards the game has', BOARDS.twenty48.note.includes('4 × 4 on Easy and Medium, 5 × 5 on Hard') && [4, 4, 5].join() === ['Easy', 'Medium', 'Hard'].map((m) => boards2048[m].size).join())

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
