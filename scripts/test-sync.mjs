// Two devices, each with a browser of its own, and one account between them: what
// each has afterwards (src/lib/player/sync.js), and whose progress lies in a browser
// when somebody else plays there (moves.js). The account here answers like the server.
//   node scripts/test-sync.mjs
import { makeMoves } from '../src/lib/player/moves.js'
import { isSave, mergeSave, onlyBetter } from '../src/lib/player/saves.js'
import { PLAYER, RESULTS } from '../src/lib/player/keys.js'
import { makeSync } from '../src/lib/player/sync.js'
import { ROOM, arrives, staysHere, toSend } from '../src/lib/player/travel.js'

let wrong = 0, checks = 0
const ok = (what, yes, more = '') => { checks += 1; if (!yes) { wrong += 1; console.log('NO  ', what, more) } }

function account() {
  const kept = new Map(), results = []
  let now = 1000, puts = 0
  const as = ([value, rev]) => ({ value, rev })
  return {
    has: (key) => kept.get(key)?.[0] ?? null, puts: () => puts, no: {}, lose: false, results, room: Infinity,
    set(key, value) { if (value === null) kept.delete(key); else kept.set(key, [value, ++now]) },
    async ask(path, { method = 'GET', body } = {}) {
      if (path === 'results') {
        if (body.results.some((r) => r.value === null)) return { error: 'VALIDATION' }
        const refused = {}; body.results.forEach((r, i) => { if (results.length < this.room) results.push(r); else refused[i] = 'FULL' })
        return { data: { refused }, say: Object.keys(refused).length ? 'There is room tomorrow.' : 'OK' }
      }
      if (method === 'GET') return { data: { saves: Object.fromEntries([...kept].map(([k, v]) => [k, as(v)])) } }
      puts += 1
      const saved = {}, conflicts = {}, refused = {}
      for (const { key, value, rev } of body.changes) {
        const there = kept.get(key), why = this.no[key] ?? (value !== null && Buffer.byteLength(value) > 64 * 1024 ? 'SIZE' : null)
        if (why) refused[key] = why
        else if (there ? there[0] === value : value === null) saved[key] = there?.[1] ?? 0
        else if (rev !== (there?.[1] ?? 0)) conflicts[key] = there ? as(there) : { value: null, rev: 0 }
        else { this.set(key, value); saved[key] = kept.get(key)?.[1] ?? 0 }
      }
      return this.lose ? { error: 'AWAY' } : { data: { saved, conflicts, refused }, say: 'OK' }
    },
  }
}
const browser = (start = {}) => { const all = new Map(Object.entries(start)); return { keys: () => [...all.keys()], get: (k) => all.get(k) ?? null, set: (k, v) => all.set(k, v), drop: (k) => all.delete(k) } }
function device(there, start, of = 'ann 1', box = browser(start)) {
  return { box, get: box.get, set: box.set, drop: box.drop, ...makeSync({ box, ask: (...a) => there.ask(...a), of, isSave, mergeSave, onlyBetter, toSend, arrives }) }
}
const both = async (...devices) => { for (let i = 0; i < 3; i += 1) for (const d of devices) await d.run() }

/* What each has done alone is there for both. */
{
  const there = account(), a = device(there, { 'sid-sokoban-stars': '{"0":2}', 'codex.flappy.best': '12' }), b = device(there, { 'codex.snake.best': '30', 'codex.flappy.best': '40' })
  await both(a, b)
  for (const [name, d] of [['a', a], ['b', b], ['account', { get: there.has }]]) ok(`${name} has everything`, d.get('sid-sokoban-stars') === '{"0":2}' && d.get('codex.snake.best') === '30' && d.get('codex.flappy.best') === '40')
  const before = there.puts(); await both(a, b); ok('nothing new, nothing is sent', there.puts() === before)
  // An old tab writes its lower best: that is no step back.
  a.set('codex.flappy.best', '5'); await both(a, b); ok('a lower best does not count', a.get('codex.flappy.best') === '40' && there.has('codex.flappy.best') === '40')
  // What may fall: only one has changed it, so it is gone for both.
  a.set('codex.sudoku.game', '{"puzzle":"x","seconds":9}'); await both(a, b); ok('a game to finish goes along', b.get('codex.sudoku.game') !== null)
  b.drop('codex.sudoku.game'); await both(b, a); ok('finished on one device, finished on both', a.get('codex.sudoku.game') === null && there.has('codex.sudoku.game') === null)
}
/* The server had it, and the answer got lost. */
{
  const there = account(), a = device(there, { 'codex.snake.best': '9' }); there.lose = true
  ok('it is not called done', (await a.push()).ok === false && a.waiting().length === 1); there.lose = false
  await a.run(); ok('the next time it is', a.waiting().length === 0 && there.has('codex.snake.best') === '9')
}
/* The server does not take one of them. */
for (const why of ['KEY', 'SIZE', 'FULL']) {
  const there = account(), a = device(there, { 'codex.snake.best': '9', 'codex.flappy.best': '4' }); there.no['codex.snake.best'] = why; await a.run()
  ok(`${why}: the rest goes, it stays, and it is known`, there.has('codex.flappy.best') === '4' && !there.has('codex.snake.best') && a.get('codex.snake.best') === '9' && a.refused().length === 1 && a.refused()[0].why === why)
  const before = there.puts(); await a.push(); ok(`${why}: not offered again and again`, there.puts() === before)
  there.no = {}; await a.run(); ok(`${why}: later it goes along`, there.has('codex.snake.best') === '9' && a.refused().length === 0)
}
/* The account was deleted, and somebody joined again with the same ID. */
{
  const a = device(account(), { 'codex.sudoku.game': '{"puzzle":"x"}', 'codex.snake.best': '9' }); await a.run()
  const there = account(), again = device(there, null, 'ann 2', a.box); await again.run()
  ok('a new account with the old ID deletes nothing here', again.get('codex.sudoku.game') === '{"puzzle":"x"}' && again.get('codex.snake.best') === '9'); ok('and has it all', there.has('codex.sudoku.game') !== null && there.has('codex.snake.best') === '9')
}
/* More results than an account takes on its first day. */
{
  const there = account(), all = Array.from({ length: 730 }, (_, value) => ({ game: 'snake', level: String(value), value })), a = device(there, { [RESULTS]: JSON.stringify(all) }); there.room = 500
  const left = () => JSON.parse(a.get(RESULTS) ?? '[]')
  await a.run(); ok('500 are there, 230 wait here', there.results.length === 500 && left().length === 230); ok('and it is said', a.refused().length === 1 && a.refused()[0].say === 'There is room tomorrow.' && !a.news())
  a.set(RESULTS, JSON.stringify([...left(), { game: 'golf', value: 1 }])); ok('one more is news', a.news()); await a.push(); ok('it waits with them', left().length === 231 && !a.news())
  there.room = Infinity; await a.run(); ok('the next day all of them are there, each once', there.results.length === 731 && new Set(there.results.map((r) => r.game + r.value)).size === 731 && a.get(RESULTS) === null && !a.refused().length)
}
/* One result is broken. */
{
  const there = account(), a = device(there, { [RESULTS]: '[{"game":"snake","value":1},{"game":"snake","value":null},{"game":"golf","value":2}]' }); await a.run()
  ok('only the broken one is dropped', there.results.length === 2 && a.get(RESULTS) === null)
}
/* Logged out for good: what lies here goes on in a new account, or waits. */
{
  const start = () => { const box = browser({ 'codex.snake.best': '9', [RESULTS]: '[{"game":"snake"}]', [PLAYER]: '{"id":"ann"}', 'sid-aside:guest': '{"codex.snake.best":"3"}' }); return [box, makeMoves({ box, isSave, mergeSave })] }
  let [box, moves] = start(); ok('a new account takes it over', moves.join('bea', 'ann') && box.get('codex.snake.best') === '9' && box.get(RESULTS) !== null)
  ok('the guest and the old account keep theirs', box.get('sid-aside:guest') === '{"codex.snake.best":"3"}' && JSON.parse(box.get('sid-aside:ann'))['codex.snake.best'] === '9')
  ;[box, moves] = start(); moves.swap({ leaves: 'ann', keep: 'ann', bring: 'bea', player: { id: 'bea' } }); ok('somebody else gets neither progress nor results', box.get('codex.snake.best') === null && box.get(RESULTS) === null)
  moves.swap({ leaves: 'bea', keep: null, bring: 'ann', player: { id: 'ann' } }); ok('they come back with both', box.get('codex.snake.best') === '9' && box.get(RESULTS) === '[{"game":"snake"}]')
}
/* Line Rider: more drawings than an account takes. */
{
  const line = (n, at) => [{ kind: 'line', pts: Array.from({ length: n }, (_, i) => ({ x: i + at, y: i * 2 })) }], count = (raw) => Object.keys(JSON.parse(raw)?.tracks ?? {}).length
  const levels = (from, to, n) => JSON.stringify({ open: to, last: to - 1, stars: Object.fromEntries(Array.from({ length: to - from }, (_, i) => [from + i, 2])), tracks: Object.fromEntries(Array.from({ length: to - from }, (_, i) => [from + i, line(n, i)])) })
  const there = account(), a = device(there, { 'linerider-levels': levels(0, 12, 600), 'linerider-track': JSON.stringify(line(6000, 0)) }), b = device(there, { 'linerider-levels': levels(12, 14, 40) })
  ok('it is too large', a.get('linerider-levels').length > ROOM && a.get('linerider-track').length > ROOM); await both(a, b)
  ok('the stars of both are everywhere', [a.get('linerider-levels'), b.get('linerider-levels'), there.has('linerider-levels')].every((raw) => Object.keys(JSON.parse(raw).stars).length === 14))
  ok('no drawing is lost where it was made', count(a.get('linerider-levels')) === 14 && JSON.parse(b.get('linerider-levels')).tracks[12] && JSON.parse(b.get('linerider-levels')).tracks[13]); ok('the account has as many as fit', Buffer.byteLength(there.has('linerider-levels')) <= 64 * 1024 && count(there.has('linerider-levels')) > 2)
  ok('the large track stays, nothing is refused', a.get('linerider-track').length > ROOM && !there.has('linerider-track') && !a.refused().length && !a.waiting().length)
  const before = there.puts(); await both(a, b); ok('the two do not take turns for ever', there.puts() === before, `${there.puts() - before} more`)
  // Logging out puts the large ones aside (session.js, leave), logging in brings them back.
  const moves = makeMoves({ box: a.box, isSave, mergeSave }), was = [a.get('linerider-levels'), a.get('linerider-track')]
  ok('logging out knows that something is only here', a.box.keys().some((key) => staysHere(key, a.get(key))))
  moves.swap({ leaves: 'ann', keep: 'ann', bring: 'guest', player: null }); ok('the guest after them sees nothing of it', a.get('linerider-track') === null && a.get('linerider-levels') === null)
  moves.swap({ leaves: 'guest', keep: 'guest', bring: 'ann', player: { id: 'ann', name: 'Ann' } }); await a.run(); ok('and it is back, as it was', a.get('linerider-track') === was[1] && count(a.get('linerider-levels')) === count(was[0]))
}
/* Three devices do anything in any order. Nothing that can only get better is ever worse afterwards. */
{
  let seed = 7
  const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n }
  for (let turn = 0; turn < 300; turn += 1) {
    const there = account(), all = [device(there), device(there), device(there)], top = { 'codex.snake.best': 0, 'codex.flappy.best': 0 }, stars = {}
    for (let i = 0; i < 25; i += 1) {
      const d = all[rand(3)], what = rand(6)
      if (what < 2) { const key = Object.keys(top)[what], v = rand(500) + 1; top[key] = Math.max(top[key], v); if (v > Number(d.get(key) ?? 0)) d.set(key, String(v)) }
      else if (what === 2) { const l = rand(9), s = rand(3) + 1, now = JSON.parse(d.get('sid-sokoban-stars') ?? '{}'); stars[l] = Math.max(stars[l] ?? 0, s); d.set('sid-sokoban-stars', JSON.stringify({ ...now, [l]: Math.max(now[l] ?? 0, s) })) }
      else if (what === 3) { there.lose = true; await d.push(); there.lose = false }
      else if (what === 4) await d.push(); else await d.run()
    }
    await both(...all)
    for (const d of [...all, { get: there.has }]) ok('the best of all is everywhere', Object.entries(top).every(([k, v]) => !v || Number(d.get(k)) === v) && Object.entries(stars).every(([l, s]) => JSON.parse(d.get('sid-sokoban-stars'))[l] === s), `turn ${turn}`)
  }
}
console.log(wrong ? `${wrong} of ${checks} wrong` : `${checks} checks with two and three devices, all right`)
process.exit(wrong ? 1 : 0)
