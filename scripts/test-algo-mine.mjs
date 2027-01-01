// Stars, what is solved and the runs, as the pages keep them (src/algorithms/mine), against
// the small server of scripts/algorithms/stand-in.mjs: node --test scripts/test-algo-mine.mjs
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { build } from 'esbuild'
import { standIn } from './algorithms/stand-in.mjs'

const PROBLEMS = [['a', 'easy'], ['b', 'medium'], ['c', 'hard'], ['d', 'very hard'], ['e', 'easy']].map(([slug, level]) => ({ slug, level, section: 'arrays' }))
const { server, state, known } = await standIn(0, { problems: PROBLEMS })
const BASE = `http://127.0.0.1:${server.address().port}`
// A run that could not be sent is tried again for more than a minute. At the end nobody waits for that
const timers = [], wait = setTimeout
globalThis.setTimeout = (...a) => { const t = wait(...a); timers.push(t); return t }
after(() => { globalThis.setTimeout = () => 0; timers.forEach(clearTimeout); server.close() })

const { outputFiles: [{ text: code }] } = await build({
  stdin: { contents: "export * from './src/algorithms/mine/store.js'; export * as progress from './src/algorithms/ui/progress.js'; export * as api from './src/algorithms/mine/api.js'; export * from './src/algorithms/mine/verdicts.js'; export * from './src/algorithms/mine/words.js'; export { verdictSaid } from './src/algorithms/run/words.js'; export { browserKey } from './src/lib/browserKey.js'", resolveDir: process.cwd() },
  bundle: true, format: 'esm', write: false, platform: 'browser', define: { 'import.meta.env': JSON.stringify({ VITE_BE_URL: BASE }), 'process.env.NODE_ENV': '"production"' }, jsx: 'automatic', logLevel: 'error',
})

/* A browser of its own for each test: what it keeps, and its window. */
let n = 0
async function visitor(kept = {}) {
  const box = new Map(Object.entries(kept))
  globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => { box.set(k, String(v)) }, removeItem: (k) => { box.delete(k) }, get length() { return box.size }, key: (i) => [...box.keys()][i] ?? null }
  globalThis.window = new EventTarget()
  globalThis.document = { hidden: false }
  state.say = { slow: 0 }
  const it = await import(`data:text/javascript;base64,${Buffer.from(`${code}\n//${n += 1}`).toString('base64')}`)
  return { ...it, box }
}
const until = async (what, yes) => { for (let i = 0; i < 300; i += 1) { if (yes()) return; await new Promise((r) => setTimeout(r, 10)) } assert.fail(`waited for: ${what}`) }
const ready = async (it) => { it.start(); await until('ready', () => it.mineNow().phase === 'ready') }
const run = (more = {}) => ({ kind: 'submit', lang: 'python', version: '3.13', verdict: 'accepted', passed: 9, total: 9, ms: 12.34, memory: 18.5, tests: [], stopped: false, ...more })

test('a new guest asks only for what is the same for everybody', async () => {
  state.heard.length = 0
  const it = await visitor()
  await ready(it)
  assert.deepEqual(state.heard.map((h) => [h.path, h.key]), [['/counts', false]])
  assert.equal(it.box.has('sid-ytdl-key'), false, 'no key is made only to ask')
})

test('a star shows at once, and its number is the one of the server', async () => {
  state.others.stars = { a: 4 }
  const it = await visitor()
  await ready(it)
  state.say = { slow: 60 }
  it.star('a')
  assert.equal(it.mineNow().pressed.a, true)
  state.others.stars.a = 7 // three others pressed in the same moment
  await until('the answer', () => !('a' in it.mineNow().pressed))
  assert.equal(it.mineNow().counts.stars.a, 8)
  assert.ok('a' in it.mineNow().stars)
  state.others.stars = {}
})

test('two people at the same moment make two', async () => {
  const one = await visitor()
  await ready(one); one.star('b')
  await until('the first', () => 'b' in one.mineNow().stars)
  const two = await visitor()
  await ready(two); two.star('b')
  await until('the second', () => 'b' in two.mineNow().stars)
  assert.equal(two.mineNow().counts.stars.b, 2)
  two.star('b', false)
  await until('taken away', () => !('b' in two.mineNow().stars))
  assert.equal(two.mineNow().counts.stars.b, 1)
})

test('pressing fast ends at the last wish, with no more requests than needed', async () => {
  const it = await visitor()
  await ready(it)
  state.say = { slow: 30 }; state.heard.length = 0
  for (let i = 0; i < 7; i += 1) it.star('c')
  await until('quiet', () => !('c' in it.mineNow().pressed))
  assert.ok('c' in it.mineNow().stars)
  assert.ok(state.heard.length <= 2, `${state.heard.length} requests`)
})

test('a star that could not be kept goes back and says why', async () => {
  const it = await visitor()
  await ready(it)
  state.say = { refuse: 'RATE_MINUTE' }; it.star('d')
  await until('the sentence', () => it.mineNow().trouble.d)
  assert.equal('d' in it.mineNow().pressed, false); assert.match(it.mineNow().trouble.d, /Try again/)
  state.say = { down: true }; it.star('d')
  await until('no connection', () => /Not saved/.test(it.mineNow().trouble.d ?? ''))
})

test('what was solved before is taken along once, and what is deleted stays deleted', async () => {
  const it = await visitor({ 'algo-progress': JSON.stringify({ solved: { a: 111, b: 222, gone: 5 }, last: null, lang: 'java', work: false }) })
  state.heard.length = 0
  await ready(it)
  await until('taken along', () => Object.keys(it.mineNow().solved).length === 2)
  assert.equal(it.mineNow().solved.a.at, 111, 'with the day it was solved')
  const put = () => state.heard.filter((h) => h.path === '/mine/solved').length
  assert.equal(put(), 1)
  await until('remembered', () => JSON.parse(it.box.get('algo-progress')).told > 0)
  assert.equal(JSON.parse(it.box.get('algo-progress')).lang, 'java')
  await it.again(); assert.equal(put(), 1, 'not a second time')
  await it.api.deleteMine(['solved']); await it.again()
  assert.deepEqual([put(), Object.keys(it.mineNow().solved)], [1, []])
})

test('what the server does not know yet is told again until it does', async () => {
  const DAY = 86_400_000, kept = (it) => JSON.parse(it.box.get('algo-progress')), put = () => state.heard.filter((h) => h.path === '/mine/solved').map((h) => h.body.solved.map((s) => s.slug))
  const it = await visitor({ 'algo-progress': JSON.stringify({ solved: { a: 111, gone: Date.now() - 15 * DAY }, lang: 'java' }) }), when = Date.now()
  it.progress.markSolved('new'); state.heard.length = 0
  await ready(it)
  await until('told', () => kept(it).told > 0)
  assert.deepEqual([put(), kept(it).later, Object.keys(it.mineNow().solved)], [[['a', 'gone', 'new']], ['new'], ['a']], 'after two weeks a question is gone, and not new')
  // The next visit, and the server knows it by now. Nothing of the older ones is told a second time.
  const next = await visitor(Object.fromEntries(it.box))
  known.set('new', known.get('a')); state.heard.length = 0
  await ready(next)
  await until('solved there too', () => 'new' in next.mineNow().solved)
  assert.deepEqual([put(), kept(next).later], [[['new']], []])
  assert.ok(next.mineNow().solved.new.at >= when, 'with the time it was solved')
  await next.api.deleteMine(['solved']); await next.again()
  assert.deepEqual([put().length, Object.keys(next.mineNow().solved)], [1, []], 'and what is deleted stays deleted')
  known.delete('new')
})

test('a run of a question that the server does not know yet waits, and is saved when it does', async () => {
  const it = await visitor()
  await ready(it)
  it.keepRun('new', run(), 'x = 1')
  await until('refused', () => it.mineNow().fresh[0].not)
  assert.equal(it.mineNow().fresh[0].not, 'later')
  await it.again(); await until('refused again', () => !it.mineNow().fresh[0].going)
  assert.deepEqual([it.mineNow().fresh[0].not, it.mineNow().fresh[0].id], ['later', null])
  known.set('new', known.get('a'))
  await it.again(); await until('saved', () => it.mineNow().fresh[0].id)
  assert.equal((await it.api.getRun(it.mineNow().fresh[0].id)).code, 'x = 1')
  assert.equal(it.mineNow().fresh[0].not, null)
  known.delete('new')
})

test('a run is there at once and saved after it', async () => {
  const it = await visitor()
  await ready(it)
  assert.equal(it.keepRun('e', run({ verdict: 'Wrong answer', passed: 2, kind: 'submit', tests: [{ name: 'one', group: 'sample', status: 'right' }, { name: 'large', group: 'hidden', status: 'wrong' }] }), 'print(1)'), undefined)
  assert.deepEqual([it.mineNow().fresh[0].verdict, it.mineNow().fresh[0].failed, it.mineNow().tried.e.runs], ['wrong-answer', { name: 'large', group: 'hidden' }, 1])
  await until('saved', () => it.mineNow().fresh[0].id)
  it.keepRun('e', run({ kind: 'run' }), 'x')
  assert.equal('e' in it.mineNow().solved, false, 'a press of Run solves nothing')
  it.keepRun('e', run(), 'x')
  assert.deepEqual(['e' in it.mineNow().solved, 'e' in it.mineNow().tried], [true, false])
  await until('all saved', () => it.mineNow().fresh.every((r) => r.id))
  const { runs, total } = await it.api.listRuns({ slug: 'e' })
  assert.deepEqual([total, runs[0].verdict, 'code' in runs[0]], [3, 'accepted', false])
  assert.equal((await it.api.getRun(runs[2].id)).code, 'print(1)')
  await it.api.deleteRun(runs[2].id); await it.api.deleteRun(runs[2].id) // twice is no fault
  assert.equal((await it.api.listRuns({ slug: 'e' })).total, 2)
})

test('a run as run/judge.js gives it, and as the server tells it again', async () => {
  const it = await visitor()
  await ready(it)
  const tests = (...status) => status.map((s, i) => ({ name: `test ${i}`, group: i ? 'hidden' : 'sample', status: s, ms: 1, memory: null, limit: 1000, ...(s === 'slow' && { fault: 'slow' }), ...(s === 'error' && { fault: 'error', text: 'name b is not defined', line: 4 }) }))
  const cases = [
    ['wrong', 'wrong-answer', { passed: 1, total: 2, tests: tests('right', 'wrong') }, null], ['time', 'time-limit', { passed: 1, total: 2, tests: tests('right', 'slow') }, null],
    ['memory', 'memory-limit', { passed: 0, total: 1, tests: tests('memory') }, null], ['error', 'runtime-error', { passed: 1, total: 2, tests: tests('right', 'error') }, 'Line 4: name b is not defined'],
    ['compile', 'compile-error', { passed: 0, total: 2, tests: [], fault: { fault: 'compile', text: "expected ';' on line 7", line: 7 } }, "expected ';' on line 7"], ['output', 'output-limit', { passed: 0, total: 1, tests: tests('loud') }, null], ['accepted', 'accepted', {}, null],
  ]
  for (const [said, id, more, error] of cases) {
    it.keepRun('e', run({ lang: 'js', verdict: said, memory: 12.25, ...more }), `// ${said}`)
    const fresh = it.mineNow().fresh[0]
    assert.deepEqual([fresh.verdict, fresh.error, it.memorySaid(fresh.memory)], [id, error, 'about 20 MB'], said)
    await until(`${said} saved`, () => it.mineNow().fresh[0].id)
    const back = await it.api.getRun(it.mineNow().fresh[0].id)
    assert.deepEqual([back.verdict, back.error, back.lang, it.memorySaid(back.memory), it.langSaid(back.lang)], [id, error, 'js', 'about 20 MB', 'JavaScript'], `${said}, from the server`)
  }
  for (const verdict of ['stopped', 'unknown']) it.keepRun('e', run({ verdict }), 'x')
  assert.equal(it.mineNow().fresh.length, cases.length, 'a try with an input of their own, or a stopped one, is not in the history')
  assert.deepEqual([(await it.api.listRuns({ lang: 'js' })).total, (await it.api.listRuns({ lang: 'python' })).total], [cases.length, 0])
  await it.again(); assert.deepEqual(it.mineNow().solved.e.langs, ['js'], 'solved in the language as the lists call it')
})

test('nothing that goes wrong with a run reaches the page', async () => {
  const it = await visitor()
  await ready(it)
  for (const odd of [null, undefined, {}, { verdict: null }, run({ stopped: true }), run({ tests: null, ms: NaN })]) it.keepRun('a', odd, null)
  assert.equal(it.mineNow().fresh.length, 1)
  state.say = { down: true }; it.keepRun('a', run(), 'y')
  await until('not saved yet', () => it.mineNow().fresh[0].not === 'away')
  state.say = {}; globalThis.window.dispatchEvent(new Event('online'))
  await until('saved after it', () => it.mineNow().fresh[0].id)
})

test('one that our own judge has written down is not sent a second time', async () => {
  const it = await visitor()
  await ready(it); state.heard.length = 0
  it.keepRun('a', run({ id: 'from-the-judge' }), 'z')
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(state.heard.filter((h) => h.method === 'POST').length, 0)
  assert.equal(it.mineNow().fresh[0].by, 'judge')
})

test('an older server, and none', async () => {
  const it = await visitor()
  state.say = { old: true }; it.start()
  await until('old', () => it.mineNow().phase === 'old')
  it.keepRun('a', run(), 'z'); assert.equal(it.mineNow().fresh.length, 1)
  const off = await visitor()
  state.say = { down: true }; off.start()
  await until('away', () => off.mineNow().phase === 'away')
  state.say = {}; await off.again(); assert.equal(off.mineNow().phase, 'ready')
})

test('the words', async () => {
  const it = await visitor()
  assert.deepEqual(['Wrong answer', 'wrong_answer', 'Time Limit Exceeded', 'time-limit', 'accepted', 'Compile error'].map(it.verdictId), ['wrong-answer', 'wrong-answer', 'time-limit', 'time-limit', 'accepted', 'compile-error'])
  assert.deepEqual([null, 0.4, 12.6, 999.6, 1234, 12_345].map(it.timeSaid), [null, 'under 1 ms', '12 ms', '999 ms', '1.23 s', '12.3 s'])
  // What was stopped has no time, what came to its end too late has one
  const off = await visitor(), late = (fault, ms) => run({ lang: 'js', verdict: 'time', ms, passed: 1, tests: [{ name: 'one', group: 'sample', status: 'right', ms: 4 }, { name: 'two', group: 'sample', status: 'slow', fault, ms }] })
  state.say = { down: true }; off.start(); await until('away', () => off.mineNow().phase === 'away'); state.say = {}
  off.keepRun('a', late('cut', 3100), 'x'); off.keepRun('a', late('slow', 2400), 'x'); assert.deepEqual(off.mineNow().fresh.map((r) => [r.verdict, r.ms]), [['time-limit', 2400], ['time-limit', null]])
  // One table for the result beside the editor and for the history
  assert.deepEqual(it.VERDICTS.map((v) => [it.verdictId(v.short), it.verdictId(v.name), it.verdictSaid(v.short), v.tone]), it.VERDICTS.map((v) => [v.id, v.id, v.name, v.id === 'accepted' ? 'good' : 'bad']))
  assert.deepEqual([undefined, 'stopped', 'unknown'].map(it.verdictSaid), ['Not run', 'Stopped', 'It ran'])
  const timed = 'timed in the browser, not on our server'
  assert.deepEqual([{ by: 'browser', lang: 'js', ms: 3 }, { by: 'browser', lang: 'cpp', ms: 3 }, { by: 'judge', lang: 'python', ms: 3 }, { by: 'browser', lang: 'js', ms: null }, { by: 'browser', where: 'service', lang: 'java', ms: 3 }, { by: 'browser', where: 'here', lang: 'python', ms: 3 }, { lang: 'js', ms: 3 }].map(it.whereTimed), [timed, null, null, null, null, timed, null])
  assert.deepEqual([['cpp', 'gcc15-23'], ['c', 'gcc15-17'], ['python', 'pypy3.12'], ['python', '3.14'], ['js', '24'], ['js', null], ['rust', '2024'], ['csharp', '14']].map((v) => it.versionSaid(...v)),
    ['C++23, GCC 15', 'C17, GCC 15', 'PyPy 3.12', 'Python 3.14', 'JavaScript, Node.js 24', 'JavaScript', 'Rust 2024', 'C# 14'])
  assert.deepEqual([null, 0, 40_000, 9.97 * it.MB, 41.1 * it.MB, 50 * it.MB, 251 * it.MB, 256 * it.MB, 300 * it.MB, 509 * it.MB].map(it.memorySaid), [null, 'under 10 MB', 'under 10 MB', 'under 10 MB', 'about 50 MB', 'about 50 MB', 'about 256 MB', 'about 256 MB', 'about 300 MB', 'about 510 MB'])
  const noon = new Date(2027, 0, 5, 12).getTime()
  assert.deepEqual([0, 61e3, 3 * 3600e3, 20 * 3600e3].map((ago) => it.whenSaid(noon - ago, false, noon).split(',')[0]), ['just now', '1 minute ago', 'today', 'yesterday'])
  assert.deepEqual([it.daySaid(noon, noon), it.daySaid(noon - 864e5, noon), it.daySaid(noon - 6 * 864e5, noon)], ['Today', 'Yesterday', 'Wednesday, 30 December 2026'])
})
