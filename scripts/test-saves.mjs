// Progress on two devices becomes one (src/lib/player/saves.js):
//   node scripts/test-saves.mjs
// Every key gets old, new and broken values. Any order of joining has to give the
// same, a second time changes nothing, the result is never worse than either, and
// the games' own readers have to accept it. Needs no browser.
import { build } from 'esbuild'
import { gameOf, isSave, mergeSave, onlyBetter, PATTERNS, savesHere } from '../src/lib/player/saves.js'
import { arrives, ROOM, staysHere, toSend } from '../src/lib/player/travel.js'

let bad = 0, checks = 0
const ok = (what, good, more = '') => { checks++; if (!good) { bad++; if (bad < 15) console.log(`FAIL ${what} ${more}`) } }
const js = JSON.stringify, open = (raw) => { try { return JSON.parse(raw) } catch { return null } }

// Made-up values out of a fixed row of numbers, so that every run is the same.
let seed = 7
const dice = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const upTo = (n) => Math.floor(dice() * (n + 1)), one = (list) => list[upTo(list.length - 1)]
const some = (n, make) => Object.fromEntries(Array.from({ length: upTo(n) }, () => [upTo(n), make()]))
const listOf = (n, make) => Array.from({ length: upTo(n) }, make)

/* ── How to tell that one value is worse than another ── */
// Each gives named numbers, larger is better. Nothing in it: nothing to lose.
const flat = (x, sign = 1, name = '') => Object.fromEntries(Object.entries(Array.isArray(x) ? {} : x ?? {}).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [name + k, sign * v]))
const high = (raw) => { const n = open(raw); return typeof n === 'number' ? { n } : {} }
const low = (raw) => { const n = open(raw); return typeof n === 'number' && n > 0 ? { n: -n } : {} }
const inList = (raw) => { const x = open(raw); return Array.isArray(x) ? Object.fromEntries(x.map((v) => [js(v), 1])) : {} }
const obj = (raw) => { const x = open(raw); return x && typeof x === 'object' && !Array.isArray(x) ? x : {} }

const number = (max) => () => String(upTo(max))
const marks = () => listOf(4, () => upTo(3))
const puzzle = () => js({ mode: one(['Easy', 'Medium', 'Hard']), puzzle: { size: 5, seed: upTo(9) }, past: listOf(60, marks), marks: marks(), next: [], seconds: upTo(900), hints: upTo(3), revealed: false, part: upTo(999), known: false })
const strokes = () => listOf(3, () => ({ kind: one(['snow', 'warm']), pts: Array.from({ length: 2 + upTo(5) }, () => [upTo(900), upTo(500)]) }))
const oldStrokes = () => js(listOf(3, () => ({ pts: Array.from({ length: 2 + upTo(5) }, () => ({ x: upTo(900), y: upTo(500) })) })))
const level = (name, most) => () => js({ open: 1 + upTo(9), last: upTo(8), [name]: some(9, () => upTo(most)) })
const levelBest = (name, sign) => (raw) => ({ ...flat({ open: obj(raw).open }), ...flat(obj(raw)[name], sign, 'at ') })
const seconds = (raw) => { const x = obj(raw); return x.puzzle || x.cells ? { far: (x.score ?? 0) * 1e6 + (x.seconds ?? 0) } : {} }

// [key, game, make a value, tell what it is worth, values worth a look of their own]
const KEYS = [
  ['codex.tetris.best', 'tetris', number(9999), high, ['0', '12.5']],
  ['arcade.icy.best', 'icy-tower', number(9999), high],
  ['codex.wordle.time', 'wordle', number(99999), high], ['codex.play-tin-tanks.time', 'play-tin-tanks', number(99999), high], ['codex.hand-runner.time', 'runner', number(99999), high],
  ['codex.golf.times', 'golf', () => js({ ...(upTo(1) ? { 'Easy|1': { time: 1 + upTo(90000), moves: 1 + upTo(50) } } : {}), ...(upTo(1) ? { 'Hard|2': { strokes: 1 + upTo(9), stars: upTo(3), points: upTo(900) } } : {}) }),
    (raw) => Object.assign({}, ...Object.entries(obj(raw)).map(([at, r]) => ({ ...flat({ time: r?.time, moves: r?.moves, strokes: r?.strokes }, -1, at), ...flat({ points: r?.points, stars: r?.stars, streak: r?.streak }, 1, at) }))), ['{"Easy|1":null}', '{"Easy|1":{"time":"soon"}}']],
  ['codex.powder.tasks', 'powder', () => js([...new Set(listOf(4, () => one(['fire', 'rain', 'oil'])))]), inList],
  ['codex.nonogram.game', 'nonogram', puzzle, seconds, ['{"mode":"Easy"}']],
  ['codex.sudoku.game', 'sudoku', () => js({ mode: 'Easy', puzzle: '0'.repeat(81), solution: '1'.repeat(81), board: '0'.repeat(80) + upTo(9), notes: [], hints: 0, seconds: upTo(999), part: 0, past: [], future: [] }), seconds],
  ['codex.twenty48.game', 'twenty48', () => js({ level: 'Easy', size: 4, cells: Array.from({ length: 16 }, () => one([0, 2, 4])), score: upTo(4000), moves: upTo(300), ms: upTo(99999), reached: false, past: [] }), seconds],
  ['codex.kakuro.best.Easy', 'kakuro', number(900), low, ['0']],
  ['codex.masyu.seen.Hard', 'masyu', () => js(listOf(12, () => upTo(40))), inList],
  ['codex.breakout.levels', 'breakout', level('stars', 3), levelBest('stars', 1), ['{"open":3}', '{"open":"x","stars":[1,2]}']],
  ['codex.rope-cutter.levels', 'rope-cutter', level('got', 3), levelBest('got', 1)],
  ['codex.angry-slings.levels', 'angry-slings', level('used', 6), (raw) => ({ ...flat({ open: obj(raw).open }), ...Object.fromEntries(Object.entries(flat(obj(raw).used, -1)).filter(([, v]) => v < 0)) })],
  ['linerider-levels', 'line-rider', () => js({ open: 1 + upTo(20), last: one([0, 3, 'valley']), stars: some(9, () => upTo(3)), tracks: some(5, strokes) }),
    (raw) => ({ ...levelBest('stars', 1)(raw), ...Object.fromEntries(Object.entries(obj(raw).tracks ?? {}).map(([i, t]) => [`track ${i}`, t.reduce((n, s) => n + s.pts.length, 0)])) })],
  ['linerider-track', 'line-rider', oldStrokes, (raw) => (Array.isArray(open(raw)) ? { long: open(raw).reduce((n, s) => n + (s?.pts?.length ?? 0), 0) } : {})],
  ['codex.rush-hour.done', 'rush-hour', () => js(Object.fromEntries(['Easy', 'Hard'].filter(() => upTo(1)).map((m) => [m, some(20, () => 1 + upTo(60))]))), (raw) => Object.assign({}, ...Object.entries(obj(raw)).map(([m, l]) => flat(l, -1, m)))],
  ['codex.rhythm-tap.won', 'rhythm-tap', () => js([...new Set(listOf(4, () => `${one(['river', 'train'])}/${one(['Easy', 'Hard'])}`))]), inList],
  ['sid-sokoban-stars', 'sokoban', () => js(some(19, () => 1 + upTo(2))), (raw) => flat(obj(raw))],
  ['arcade.2048.best.4', 'twenty48', number(90000), high],
  ['arcade.minesweeper.best.beginner', 'minesweeper', number(300), low],
  ['arcade.sudoku.best.hard', 'sudoku', number(3000), low],
  ['arcade.temple.upgrades', 'temple-runner', () => js({ speedBonus: upTo(20) / 100, gems: upTo(20) }), (raw) => flat(obj(raw))],
  ['arcade.wordle.streak', 'wordle', number(30), high], ['arcade.wordle.best-streak', 'wordle', number(30), high],
  ['golf-best', 'golf', number(60), low],
  ...[['linerider-best', 'line-rider'], ['pinball-best', 'pinball'], ['rope-best', 'rope-cutter'], ['slings-best', 'angry-slings'], ['sid-arcade-bullethell-best', 'bullet-hell'], ['sid-arcade-rhythm-best', 'rhythm-tap'], ['sid-arcade-simon-best', 'simon'], ['sid-arcade-whack-best', 'whack'], ['sid-city-best', 'city-builder'], ['sid-rts-best', 'mini-rts'], ['sid-snake-best', 'snake-ai'], ['sid-td-best', 'tower-defense'], ['sid-runner-highscore', 'runner'], ['codex.hand-runner.best', 'runner'], ['sid-chess-streak-9f1c-22', 'chess']].map(([k, g]) => [k, g, number(5000), high]),
  ['sid-arcade-reaction-stroop-best', 'reaction', () => String(150 + upTo(900) / 10), low],
  ['codex.city-builder.city.Custom', 'city-builder', () => js({ v: 1, map: '0'.repeat(959) + upTo(7), built: '0'.repeat(960), funds: upTo(9000), most: upTo(500), time: upTo(4000), helped: false, tax: 7 }), (raw) => (obj(raw).v === 1 ? { most: obj(raw).most } : {}), ['{"v":2,"most":99999}']],
  ['sid-farming-sim-v1', 'farming-sim', () => js({ tiles: Array.from({ length: 36 }, () => ({ kind: 'grass' })), inventory: {}, seeds: { tomato: upTo(9) }, gold: upTo(900), rank: upTo(5), hour: upTo(900), weather: 'sun', lastTs: upTo(1e6) }), (raw) => (obj(raw).tiles ? { rank: obj(raw).rank } : {})],
  ['sid-fishing-sim-v1', 'fishing-sim', () => js({ xp: upTo(900), casts: upTo(90), lure: one(['basic', 'spoon']), encyclopedia: Object.fromEntries(['minnow', 'perch', 'bass'].filter(() => upTo(1)).map((s) => [s, { count: 1 + upTo(9), best: upTo(400) / 100, zone: 'mid' }])) }),
    (raw) => ({ ...flat({ xp: obj(raw).xp, casts: obj(raw).casts }), ...Object.assign({}, ...Object.entries(obj(raw).encyclopedia ?? {}).map(([s, e]) => flat({ count: e.count, best: e.best }, 1, s))) })],
  ['sid-idle-miner-v1', 'idle-miner', () => js({ gold: upTo(9999), totalEarned: upTo(99999), totalClicks: upTo(99), totalBought: 0, owned: {}, prestigeMult: 1 + upTo(4), prestiges: upTo(3), unlocked: some(6, () => 1e12 + upTo(1e6)), lastTs: upTo(1e6) }),
    (raw) => ({ ...(obj(raw).owned ? { far: obj(raw).prestiges * 1e6 + obj(raw).totalEarned } : {}), ...Object.fromEntries(Object.keys(obj(raw).unlocked ?? {}).map((k) => [`has ${k}`, 1])) })],
  ['sid-powder-slot-1', 'powder', () => (upTo(1) ? 'tall:' : '') + btoa(String.fromCharCode(...Array.from({ length: 48 }, () => one([0, 0, 1, 4])))), (raw) => (/^(tall:)?[A-Za-z0-9+/]+=*$/.test(raw) ? { full: raw.replace(/^tall:|A/g, '').length } : {})],
  ['sid-chess-engine-state', 'chess', () => js({ v: 1, variant: 'standard', movesUci: listOf(5, () => 'e2e4'), clock: { white: 1, black: 2 }, savedAt: 1e12 + upTo(1e9) }), (raw) => (obj(raw).v === 1 ? { at: obj(raw).savedAt } : {})],
  ['algo-progress', 'algorithms', () => js({ solved: some(9, () => 1e12 + upTo(1e9)), last: { slug: one(['a', 'b']), title: 'A' }, lang: one([null, 'python']), work: Boolean(upTo(1)) }), (raw) => Object.fromEntries(Object.keys(obj(raw).solved ?? {}).map((k) => [k, 1]))],
]
const BROKEN = ['', 'null', 'undefined', 'NaN', '{', '[]', '{}', '"x"', 'true', '-5', '[null]', '{"open":null}', '{"__proto__":{"a":1}}', '{"solved":7,"stars":"no","v":1}']
const ENDLESS = `${'['.repeat(20000)}${']'.repeat(20000)}`

/* ── The laws ────────────────────────────────────────── */
const short = (v) => (v === null ? 'null' : v.length > 90 ? `${v.slice(0, 90)}...` : v)
for (const [key, game, make, worth, extra = []] of KEYS) {
  ok(`${key} is progress`, isSave(key))
  ok(`${key} belongs to`, gameOf(key) === game, gameOf(key))
  const values = [null, ...extra, ...BROKEN, ...Array.from({ length: 14 }, make)]
  const join = (a, b) => { try { return mergeSave(key, a, b) } catch (e) { ok(`${key} throws`, false, `${e.message} on ${short(a)} and ${short(b)}`); return null } }
  const good = (m, v) => { const is = worth(m ?? ''), was = worth(v ?? ''); return Object.keys(was).every((k) => !Number.isFinite(was[k]) || is[k] >= was[k]) }
  for (const a of values) {
    ok(`${key} with itself`, join(a, a) === a, short(a))
    ok(`${key} with nothing`, join(a, null) === a && join(undefined, a) === a, short(a))
    for (const b of values) {
      const m = join(a, b)
      ok(`${key} the other way round`, m === join(b, a), `${short(a)} | ${short(b)}`)
      ok(`${key} a second time`, join(m, join(m, a)) === join(m, a) && join(join(m, b), m) === join(m, b) && js(worth(join(m, a) ?? '')) === js(worth(m ?? '')), `${short(a)} | ${short(b)} | ${short(m)}`)
      ok(`${key} is not worse`, good(m, a) && good(m, b), `${short(a)} | ${short(b)} | ${short(m)}`)
    }
  }
  const last = values.at(-1)
  ok(`${key} beside a list without end`, join(ENDLESS, last) === last && join(last, ENDLESS) === last)
  for (let i = 0; i < 600; i++) {
    const a = i % 3 ? make() : one(values), b = i % 4 ? make() : one(values), c = make()
    ok(`${key} three devices`, join(join(a, b), c) === join(a, join(b, c)), `${short(a)} | ${short(b)} | ${short(c)}`)
  }
}
const covered = PATTERNS.filter((p) => KEYS.some(([key]) => new RegExp(p).test(key))).length
ok('every line of the list is tested', covered === PATTERNS.length, `${covered} of ${PATTERNS.length}`)

/* ── What is not progress ────────────────────────────── */
for (const key of ['codex.likes', 'codex.likes.key', 'codex.sound', 'codex.recent', 'codex.tetris.difficulty', 'codex.tetris.custom', 'codex.kakuro.coach', 'codex.board.on', 'codex.board.sent', 'arcade.wordle.hard', 'sid-play-key', 'sid-chess-pieces', 'sid-player', 'sid-guest', 'algo-draft:two-sum:python', 'xcodex.tetris.best', 'codex.tetris.best2', 'codex.Tetris.best', ''])
  ok(`${key || '(no name)'} is not progress`, !isSave(key) && gameOf(key) === null && mergeSave(key, '1', '2') === '1')
// What may end, fall or be changed on purpose must not come back out of an older copy.
const FALLS = /\.game$|\.seen\.|\.levels$|^linerider-(levels|track)$|streak(-|$)|\.city\.|-v1$|-slot-|-state$|^algo-progress$/
for (const [key] of KEYS) ok(`${key} can only get better`, onlyBetter(key) === (!FALLS.test(key) || key === 'arcade.wordle.best-streak'))
ok('a key that is no progress never gets better', !onlyBetter('codex.sound'))
globalThis.localStorage = { 'codex.tetris.best': '5', 'codex.sound': 'off', 'golf-best': '31', getItem(k) { return this[k] ?? null } }
ok('all progress of a browser', js(savesHere()) === '{"codex.tetris.best":"5","golf-best":"31"}', js(savesHere()))
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('forbidden') } })
ok('a browser that keeps nothing', js(savesHere()) === '{}')

/* ── What is too large for the account (travel.js) ───── */
const LR = 'linerider-levels', size = (raw) => Buffer.byteLength(raw ?? '')
const scrawl = (points) => [{ kind: 'snow', pts: Array.from({ length: points }, () => [upTo(9000) / 10, upTo(5000) / 10]) }]
const drawn = (raw) => Object.fromEntries(Object.entries(obj(raw).tracks ?? {}).filter(([, t]) => t.length).map(([i, t]) => [i, js(t)]))
const full = (n, points, more = {}) => js({ open: n + 1, last: n, stars: Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 1 + (i % 3)])), tracks: Object.fromEntries(Array.from({ length: n + 1 }, (_, i) => [i, scrawl(points)])), ...more })
{
  const small = full(5, 100), big = full(23, 300), went = toSend(LR, big, null), { tracks, ...rest } = obj(went), all = obj(big)
  ok('a small save goes along as it is', toSend(LR, small, null) === small && !staysHere(LR, small) && size(small) < ROOM)
  ok('a large one gets under 60 KB', size(big) > ROOM && staysHere(LR, big) && size(went) <= ROOM && size(went) > ROOM - 8000, `${size(big)} ${size(went)}`)
  ok('with the stars, the open levels and the place', js(rest) === js({ open: all.open, last: all.last, stars: all.stars }), js(rest))
  const kept = Object.keys(tracks).map(Number)
  ok('without the drawings of the first levels', kept.length > 3 && kept[0] > 0 && kept.at(-1) === 23 && kept.every((n, i) => n === kept[0] + i), js(kept))
  ok('the others are whole', kept.every((i) => js(tracks[i]) === js(all.tracks[i])))
  ok('sent once, it is not new any more', toSend(LR, big, went) === went)
  ok('in whatever order the game writes it', toSend(LR, js({ tracks: all.tracks, last: all.last, stars: all.stars, open: all.open }), went) === went)
  ok('one star more is new', toSend(LR, js({ ...all, stars: { ...all.stars, 1: 3 } }), went) !== went)
  const open = js({ ...all, stars: { 22: 1 } })
  ok('solved levels stay behind before the others do', !Object.hasOwn(obj(toSend(LR, open, null)).tracks, 22) && Object.hasOwn(obj(toSend(LR, open, null)).tracks, 21))

  // The save without those lines comes to a device that has them.
  ok('no line gives way to none', js(drawn(arrives(LR, big, went))) === js(drawn(big)))
  ok('nor to an empty one', js(drawn(arrives(LR, small, js({ ...obj(small), tracks: { 0: [], 2: [] } })))) === js(drawn(small)))
  ok('nor when both have changed', js(drawn(mergeSave(LR, big, went))) === js(drawn(big)) && js(drawn(mergeSave(LR, went, big))) === js(drawn(big)))
  const newer = { ...obj(small), last: 1, tracks: { ...obj(small).tracks, 2: scrawl(40) } }
  ok('what was drawn elsewhere takes the place of what the account had', arrives(LR, small, js(newer)) === js(newer))
  const other = js({ ...obj(went), tracks: { ...tracks, 0: scrawl(20) } })
  ok('but not of a longer one that never left', js(drawn(arrives(LR, big, other))) === js(drawn(big)))
  ok('stars and places come in', js(obj(arrives(LR, big, js({ ...obj(went), stars: { ...all.stars, 22: 3 }, last: 'valley' })))).includes('"last":"valley"'))
  ok('nothing here, nothing there', arrives(LR, null, went) === went && arrives(LR, small, null) === null && toSend(LR, null, went) === null)
  for (const odd of BROKEN) ok('broken ones do not throw', arrives(LR, big, odd) !== undefined && arrives(LR, odd, big) === big && toSend(LR, odd, null) === odd && toSend(LR, big, odd) !== odd, odd)

  const TRACK = 'linerider-track', way = (n) => js([{ kind: 'snow', pts: Array.from({ length: n }, (_, i) => ({ x: i * 12.5, y: i * 3.5 })) }])
  const short = way(200), long = way(4000)
  ok('a track of usual length goes along', toSend(TRACK, short, null) === short && arrives(TRACK, short, way(90)) === way(90))
  ok('a long one stays here', size(long) > ROOM && staysHere(TRACK, long) && toSend(TRACK, long, null) === null && toSend(TRACK, long, short) === short)
  ok('and is not replaced by a shorter one, or by none', arrives(TRACK, long, short) !== short && obj(`{"a":${arrives(TRACK, long, short)}}`).a[0].pts.length === 4000 && arrives(TRACK, long, null) === long)
  ok('no other key is touched', toSend('codex.nonogram.game', 'x'.repeat(90000), 'y') === 'x'.repeat(90000) && !staysHere('codex.nonogram.game', 'x'.repeat(90000)) && arrives('codex.nonogram.game', 'a', 'b') === 'b')
}
// Three devices of one player, each draws and solves on its own. The account has room
// for 60 KB: nobody loses a line, all have the stars, and there is an end to sending.
let over = 0
for (let play = 0; play < 10; play++) {
  let account = { rev: 0, value: null }
  const devices = [0, 1, 2].map(() => ({ here: null, was: null, rev: 0 }))
  const meet = (d) => {
    const before = drawn(d.here), had = obj(d.here)
    if (account.rev !== d.rev) {
      d.here = toSend(LR, d.here, d.was) === d.was ? arrives(LR, d.here, account.value) : mergeSave(LR, d.here, account.value)
      Object.assign(d, { was: account.value, rev: account.rev })
    }
    const after = drawn(d.here), now = obj(d.here)
    ok('no device loses a drawing', Object.keys(before).every((i) => after[i]), play)
    ok('nor a star', Object.entries(had.stars ?? {}).every(([i, n]) => now.stars[i] >= n) && !(now.open < had.open), play)
    const value = toSend(LR, d.here, d.was)
    if (value === d.was) return false
    ok('what is sent fits', size(value) <= ROOM, size(value))
    account = { rev: account.rev + 1, value }
    Object.assign(d, { was: value, rev: account.rev })
    return true
  }
  for (let day = 0; day < 14; day++) {
    for (const d of devices) {
      const x = { open: 1, stars: {}, tracks: {}, ...obj(d.here) }
      for (let n = upTo(5); n > 0; n--) {
        const i = upTo(1) ? x.open - 1 : upTo(x.open - 1)
        x.last = i; x.tracks[i] = scrawl(20 + upTo(700))
        if (upTo(3)) { x.stars[i] = Math.max(x.stars[i] ?? 0, upTo(3)); x.open = Math.max(x.open, Math.min(24, i + 2)) }
      }
      if (upTo(3)) d.here = js(x)
      if (upTo(2)) meet(d)
    }
  }
  let rounds = 0
  while (rounds < 9 && devices.map(meet).some(Boolean)) rounds++
  over += devices.some((d) => staysHere(LR, d.here))
  ok('there is an end to sending', rounds < 5, `${rounds} rounds`)
  ok('all have the same stars', new Set(devices.map((d) => js([obj(d.here).open, Object.entries(obj(d.here).stars ?? {}).sort()]))).size === 1, play)
}

ok('and most of them drew more than fits', over > 6, over)

/* ── The games' own readers ──────────────────────────── */
const store = new Map()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) } })
const games = '../src/pages/arcade/'
const { outputFiles } = await build({
  stdin: { resolveDir: new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1'), contents: `
    export * as breakout from '${games}breakout/progress.js'
    export * as rope from '${games}rope-cutter/progress.js'
    export * as slings from '${games}angry-slings/progress.js'
    export * as rider from '${games}line-rider/progress.js'
    export * as valley from '${games}line-rider/valley.js'
    export * as done from '${games}RushHour/done.js'
    export * as temple from '${games}temple-runner/saved.js'
    export * as sudoku from '${games}sudoku/engine.js'
    export * as many from '${games}twenty48/engine.js'
    export * as city from '${games}city-builder/engine.js'
    export * as farm from '${games}farming-sim/engine.js'
    export * as mine from '${games}idle-miner/engine.js'` },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', loader: { '.css': 'empty', '.png': 'empty', '.webp': 'empty' },
})
const g = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const joined = (key, a, b) => { const m = mergeSave(key, typeof a === 'string' ? a : js(a), typeof b === 'string' ? b : js(b)); store.set(key, m); return JSON.parse(m) }
const is = (what, got, want) => ok(what, js(got) === js(want), `${js(got)}, should be ${js(want)}`)

joined('codex.breakout.levels', { open: 4, stars: { 0: 3, 1: 1, 2: 2 }, last: 3 }, { open: 3, stars: { 0: 1, 1: 2 }, last: 1 })
is('Breakout reads it', g.breakout.loadProgress(), { open: 4, stars: { 0: 3, 1: 2, 2: 2 }, last: 3 })
joined('codex.rope-cutter.levels', { open: 2, got: { 0: 0 }, last: 1 }, { open: 5, got: { 0: 3, 3: 1 }, last: 4 })
is('Rope Cutter reads it', g.rope.loadProgress(), { open: 5, got: { 0: 3, 3: 1 }, last: 4 })
joined('codex.angry-slings.levels', { open: 2, used: { 0: 3 }, last: 1 }, { open: 2, used: { 0: 2, 1: 4 }, last: 0 })
is('Angry Slings reads it', g.slings.loadProgress(), { open: 2, used: { 0: 2, 1: 4 }, last: 1 })
// An old tab saves again after another device has got further.
store.set('codex.breakout.levels', js({ open: 9, stars: { 0: 3, 7: 2 }, last: 8 }))
g.breakout.saveProgress({ open: 3, stars: { 0: 1, 1: 2 }, last: 1 })
is('an old tab makes nothing worse', g.breakout.loadProgress(), { open: 9, stars: { 0: 3, 1: 2, 7: 2 }, last: 1 })
store.set('codex.angry-slings.levels', '{')
g.slings.saveProgress({ open: 2, used: { 0: 3 }, last: 1 })
is('over a broken value', g.slings.loadProgress(), { open: 2, used: { 0: 3 }, last: 1 })
const line = [{ kind: 'snow', pts: [[1, 2], [30, 40]] }], longer = [{ kind: 'snow', pts: [[1, 2], [30, 40], [90, 60]] }]
joined('linerider-levels', { open: 3, stars: { 0: 2 }, last: 'valley', tracks: { 0: line, 1: longer } }, { open: 1, stars: { 0: 3 }, last: 'valley', tracks: { 0: longer } })
is('Line Rider reads it', g.rider.loadProgress(), { open: 3, stars: { 0: 3 }, tracks: { 0: longer, 1: longer }, last: 'valley' })
joined('linerider-track', [{ kind: 'snow', pts: [{ x: 1, y: 2 }, { x: 30, y: 40 }] }], [])
store.set('linerider-levels', js({ open: 4, stars: { 0: 3 }, last: 2, tracks: { 0: longer } }))
g.rider.saveProgress({ open: 1, stars: {}, last: 'valley', tracks: { 0: line } })
is('a line that was rubbed out stays away', g.rider.loadProgress(), { open: 4, stars: { 0: 3 }, tracks: { 0: line }, last: 'valley' })
store.set('linerider-levels', js({ open: 4, stars: { 0: 3 }, last: 2, tracks: { 0: longer, 2: longer } }))
g.rider.saveProgress({ open: 1, stars: {}, last: 0, tracks: { 0: [] } })
is('but lines that came from elsewhere meanwhile are kept', g.rider.loadProgress().tracks, { 0: [], 2: longer })
is('the valley reads it', g.valley.loadTrack().length, 1)
joined('codex.rush-hour.done', { Easy: { 0: 9, 4: 12 } }, { Easy: { 4: 10 }, Hard: { 1: 40 } })
is('Rush Hour reads it', g.done.readDone(), { Easy: { 0: 9, 4: 10 }, Hard: { 1: 40 } })
joined('arcade.temple.upgrades', { speedBonus: 0.04, gems: 2 }, { speedBonus: 0.02, gems: 5 })
is('Temple Runner reads it', g.temple.readEarned(), { gems: 5, speedBonus: 0.04 })

const wall = { ...g.sudoku.newGame(g.sudoku.generatePuzzle(30)), hints: 0, seconds: 12, part: 0 }
const kept = { mode: 'Easy', ...g.sudoku.pack(wall) }
ok('Sudoku reads it', g.sudoku.unpack(joined('codex.sudoku.game', kept, { ...kept, seconds: 80 }))?.seconds === 80)
const cfg = { size: 4, spawn4: 0.1, target: 2048 }, board = g.many.newGame(cfg)
ok('2048 reads it', g.many.unpack(joined('codex.twenty48.game', { level: 'Easy', ...g.many.pack(board) }, { level: 'Easy', ...g.many.pack(board), score: 400, moves: 60 }), cfg)?.score === 400)
const town = g.city.newCity(5000)
ok('City Builder reads it', g.city.unpack(joined('codex.city-builder.city.Easy', { ...g.city.pack(town), tax: 7 }, { ...g.city.pack(town), most: 320, funds: 100, tax: 9 }))?.most === 320)
const field = g.farm.newFarm(50)
ok('Farming Sim reads it', g.farm.opened(joined('sid-farming-sim-v1', { ...field, lastTs: 9e12 }, { ...field, hour: 90, gold: 400, lastTs: 5 }))?.hour === 90)
const pit = g.mine.newMine(0)
const rich = g.mine.opened(joined('sid-idle-miner-v1', { ...pit, lastTs: 9e12, unlocked: { first: 5 } }, { ...pit, gold: 9000, totalEarned: 9000, lastTs: 5, unlocked: { rich: 7 } }), { offlineCap: 0 }, 10)
ok('Idle Miner reads it', rich.mine.gold === 9000 && js(rich.mine.unlocked) === '{"first":5,"rich":7}', js(rich.mine))

console.log(`${KEYS.length} keys, ${checks.toLocaleString('en')} checks, ${bad} wrong.`)
process.exit(bad ? 1 : 0)
