// The best times of the levels (src/lib/player/times.js), in a made-up browser:
//   node scripts/test-times.mjs
const store = new Map(), said = []
let blocked = false
globalThis.localStorage = { getItem: (k) => { if (blocked) throw new Error('no'); return store.get(k) ?? null }, setItem: (k, v) => { if (blocked) throw new Error('no'); store.set(k, v) } }
globalThis.window = { dispatchEvent: (e) => said.push(e.detail) }
const { clearedIn, record, tell, timesOf } = await import('../src/lib/player/times.js')

let bad = 0, checks = 0
const same = (what, is, should) => {
  checks++
  const a = JSON.stringify(is), b = JSON.stringify(should)
  if (a !== b) { bad++; console.log(`FAIL ${what}: ${a}, should be ${b}`) }
}
const KEY = 'codex.breakout.times', kept = () => JSON.parse(store.get(KEY) ?? 'null')

same('the first time', clearedIn('breakout', 'Easy', 2, 42_300).text, '0:42.3, your best')
same('is kept', kept(), { 'Easy|3': { time: 42300 } })
same('and said', said.at(-1), { game: 'breakout', difficulty: 'Easy', level: '3', kind: 'time', value: 42300, seconds: 42 })
same('slower', clearedIn('breakout', 'Easy', 2, 47_200).text, '0:47.2, 4.9 s over your best')
same('much slower', clearedIn('breakout', 'Easy', 2, 114_300).text, '1:54.3, 1:12 over your best')
same('the best stays', kept(), { 'Easy|3': { time: 42300 } })
same('a slower time is a result too', said.at(-1).value, 114300)
same('the same', clearedIn('breakout', 'Easy', 2, 42_340).text, '0:42.3, as fast as your best')
same('faster', clearedIn('breakout', 'Easy', 2, 39_000).text, '0:39, your best')
same('only the word', clearedIn('breakout', 'Easy', 2, 41_000).word, '2 s over your best')
same('another difficulty', clearedIn('breakout', 'Hard', 2, 80_000).text, '1:20, your best')
same('for the choice of levels', [timesOf('breakout', 'Easy'), timesOf('breakout', 'Hard'), timesOf('breakout', 'Medium'), timesOf('golf', 'Easy')], [{ 3: 39000 }, { 3: 80000 }, {}, {}])
same('fewest moves beside the time', record({ game: 'breakout', difficulty: 'Easy', level: '3', kind: 'moves', value: 12, seconds: 39 }), { best: 12, isNew: true, was: null })
same('more moves', record({ game: 'breakout', difficulty: 'Easy', level: '3', kind: 'moves', value: 14, seconds: 39 }), { best: 12, isNew: false, was: 12 })
same('more stars are better', [record({ game: 'golf', kind: 'stars', value: 2 }).isNew, record({ game: 'golf', kind: 'stars', value: 3 }), record({ game: 'golf', kind: 'stars', value: 1 }).best], [true, { best: 3, isNew: true, was: 2 }, 3])
same('both are kept', kept()['Easy|3'], { time: 39000, moves: 12 })
same('no number', record({ game: 'breakout', difficulty: 'Easy', level: '3', kind: 'time', value: NaN }), { best: 39000, isNew: false, was: 39000 })
tell({ game: 'hand-runner', kind: 'points', value: 5, seconds: 9 })
same('the name on the server', said.at(-1), { game: 'runner', difficulty: '', level: '', kind: 'points', value: 5, seconds: 9 })
for (const raw of ['', '{', 'null', '[]', '7', '{"Easy|3":null}', '{"Easy|3":{"time":"soon"}}', '{"Easy|3":7}']) {
  store.set(KEY, raw)
same(`broken: ${raw}`, [Object.values(timesOf('breakout', 'Easy')), clearedIn('breakout', 'Easy', 2, 38_000).text, timesOf('breakout', 'Easy')], [[], '0:38, your best', { 3: 38000 }])
}
blocked = true
same('a browser that keeps nothing', [clearedIn('sokoban', '', 0, 9000).text, clearedIn('sokoban', '', 0, 9500).text, timesOf('sokoban')], ['0:09, your best', '0:09.5, 0.5 s over your best', { 1: 9000 }])
console.log(`${checks} checks, ${bad} wrong.`)
process.exit(bad ? 1 : 0)
