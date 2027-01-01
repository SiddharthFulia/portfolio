// The words and the orders of Settings → Algorithms: which questions nobody solves, and where programs fail.
//   node scripts/test-algo-owner.mjs
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

// The lists of the games come along with the words of the other tabs. Nothing here needs them.
const none = { name: 'none', setup: (b) => {
  b.onResolve({ filter: /arcade\/|play\/shared\// }, (a) => ({ path: a.path, namespace: 'none' }))
  b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export const GAMES = [], GAMES_BY_SLUG = {}, BOARDS = {}, KINDS = {}, sayValue = String' }))
} }
const { outputFiles: [{ text }] } = await build({
  stdin: { contents: "export * from './words.js'; export * from './orders.js'", resolveDir: 'src/components/settings/algo' },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', plugins: [none], define: { 'import.meta.glob': 'Object' },
})
const { ORDERS, VERDICT_IDS, acceptedSaid, failsOf, langSaid, shareSaid, tookSaid, topicSaid, verdictSaid, whenSaid } = await import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`)

let wrong = 0, n = 0
const is = (what, got, want) => { n += 1; if (JSON.stringify(got) !== JSON.stringify(want)) { wrong += 1; console.log(`NO  ${what}\n    is     ${JSON.stringify(got)}\n    should ${JSON.stringify(want)}`) } }

is('a share', [[0, 0], [0, 9], [1, 1000], [1, 3], [999, 1000], [5, 5]].map(([a, b]) => shareSaid(a, b)), ['0 %', '0 %', 'under 1 %', '33 %', 'over 99 %', '100 %'])
is('accepted', [acceptedSaid(0, 4), acceptedSaid(1, 4)], ['none accepted', '25 % accepted'])
is('how long', [null, 0.4, 0, 12.6, 999, 1500].map(tookSaid), ['', 'under 1 ms', 'under 1 ms', '13 ms', '999 ms', '1.5 s'])
is('words nobody wrote down yet', [langSaid('cpp'), langSaid('zig'), verdictSaid('new-one'), topicSaid('not-there')], ['C++', 'Zig', 'New one', 'Not there'])
const results = VERDICT_IDS.map((id) => [id, verdictSaid(id)])
is('results', results.map(([, name]) => name), ['Accepted', 'Wrong answer', 'Time limit exceeded', 'Memory limit exceeded', 'Runtime error', 'Compile error', 'Output limit exceeded'])
// The list of the visitor's page, as soon as both are in one tree.
const THEIRS = 'src/algorithms/mine/verdicts.js'
if (fs.existsSync(THEIRS)) is('results are called as on the page of a visitor', results, (await import(pathToFileURL(THEIRS))).VERDICTS.map((v) => [v.id, v.name]))
else console.log(`(not compared with ${THEIRS}: it is not here yet)`)
const now = new Date(2027, 0, 2, 0, 30).getTime(), ago = (min) => whenSaid(now - min * 60_000, now)
is('when', [ago(0), ago(1), ago(45), ago(90), ago(60 * 24 * 4)], ['just now', '1 min ago', '45 min ago', 'yesterday, 23:00', '29 Dec, 00:30'])

const q = (slug, runs, ever) => ({ slug, runs, accepted: 0, stars: 0, ever: { tried: 0, done: 0, stars: 0, runs: 0, accepted: 0, ...ever } })
const all = [
  q('fine', 9, { tried: 10, done: 9, runs: 40, stars: 2 }), q('hard', 3, { tried: 10, done: 1, runs: 60 }), q('broken', 0, { tried: 6, done: 0, runs: 12 }),
  q('few', 1, { tried: 4, done: 1, runs: 4 }), q('alone', 1, { tried: 1, done: 0, runs: 1 }), q('untouched', 0, { stars: 7 }),
]
const order = (key) => all.filter(ORDERS[key].has).sort((a, b) => ORDERS[key].by(b) - ORDERS[key].by(a)).map((x) => x.slug)
is('most used in these days', order('used'), ['fine', 'hard', 'few', 'alone'])
is('nobody solves: also when nobody tried in these days, the most tried first', order('nobody'), ['broken', 'alone'])
is('rarely solved: not by who is alone with it', order('rare'), ['hard', 'fine'])
is('most starred', order('starred'), ['untouched', 'fine'])
is('never used: a star is no run', order('never'), ['untouched'])
is('one, and many', [ORDERS.nobody.fact(all[4]), ORDERS.starred.fact({ ...all[0], stars: 1 })], [['1 tried', '1 run'], ['2 stars', '1 new']])

const failed = (name, group = 'hidden') => ({ failed: { name, group } })
is('where programs fail', failsOf([failed('empty'), failed('one'), failed('one'), failed(null, 'own'), { failed: null }]), { named: [['one', 2], ['empty', 1]], others: 1 })
is('at most five places', failsOf('abcdefg'.split('').map((x) => failed(x))).named.length, 5)
is('no run', failsOf([]), { named: [], others: 0 })

console.log(wrong ? `${wrong} of ${n} wrong` : `all ${n} right`)
process.exit(wrong ? 1 : 0)
