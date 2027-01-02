// The page's side of our own judge (src/algorithms/run) against a server that plays all
// that can happen: a line, a connection that breaks, a restart, refusals, no answer.
//
//   node scripts/test-judge-line.mjs                 the played server
//   JUDGE=http://127.0.0.1:<port> node scripts/test-judge-line.mjs    a few presses against a real one, see sid-be/tests/judge/stack.mjs
//
// Needs Chrome and Playwright.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const PORT = +process.env.PORT || 3278, THERE = process.env.JUDGE, BE = THERE ?? `http://localhost:${PORT + 1}`
const raw = { name: 'raw', setup(b) {
  b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: new URL(a.path.replace('?raw', ''), `file:///${a.importer.replaceAll('\\', '/')}`).pathname.slice(1), namespace: 'raw' }))
  b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({ contents: readFileSync(decodeURIComponent(a.path), 'utf8'), loader: 'text' }))
} }
const { outputFiles } = await build({
  stdin: { contents: `import { judge, answerOf } from './src/algorithms/run/judge.js'; import { faultSaid, verdictSaid } from './src/algorithms/run/words.js'; import { languagesNow, loadLanguages, queueNow } from './src/algorithms/run/languages.js'; import { eventsIn } from './src/algorithms/run/line.js'; import { sameAnswer } from './src/algorithms/code/values.js'; import { testsOf } from './src/algorithms/code/tests.js'; import it from './src/algorithms/problems/hashing/pair-with-given-sum.js'; import signs from './src/algorithms/problems/range-queries/is-the-product-of-a-range-negative.js'; Object.assign(window, { signs: { slug: 'is-the-product-of-a-range-negative', ...signs }, judge, answerOf, faultSaid, verdictSaid, languagesNow, loadLanguages, queueNow, eventsIn, sameAnswer, testsOf, problem: { slug: 'pair-with-given-sum', ...it } })`, resolveDir: process.cwd() },
  bundle: true, write: false, format: 'iife', plugins: [raw], define: { 'import.meta.env': JSON.stringify({ VITE_BE_URL: BE }) },
})
const home = createServer((q, r) => { r.setHeader('Content-Type', q.url === '/bundle.js' ? 'text/javascript' : 'text/html'); r.end(q.url === '/bundle.js' ? outputFiles[0].text : '<!doctype html><title>line</title><script src="/bundle.js"></script>') }).listen(PORT)

/* ── The played server ── */
const V = (id, name, more) => ({ id, name, versions: [{ id: `${id}-new`, name: `${name} new`, default: true }, { id: `${id}-old`, name: `${name} old`, default: false }], ready: true, ...more })
const ALL = { ready: true, languages: [V('python', 'Python'), V('js', 'JavaScript'), V('cpp', 'C++'), V('rust', 'Rust'), V('c', 'C'), { id: 'kotlin', name: 'Kotlin', ready: false, versions: [] }], queue: { waiting: 2, running: 1, slots: 2 } }
let play = {}, log = []
const MIB = 1048576, sleep = (ms) => new Promise((go) => { setTimeout(go, ms) })
const be = createServer(async (q, r) => {
  let body = ''
  for await (const x of q) body += x
  const path = q.url.replace(/^\/api/, ''), cors = { 'Access-Control-Allow-Origin': q.headers.origin ?? '*', 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'X-Client-Key, X-Player, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, DELETE' }
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); return r.end() }
  log.push({ method: q.method, path, body: body && JSON.parse(body), key: q.headers['x-client-key'], player: q.headers['x-player'] })
  const json = (status, data) => { r.writeHead(status, { ...cors, 'Content-Type': 'application/json' }); r.end(JSON.stringify(data)) }
  const no = ({ status = 503, ...more }) => json(status, { status: false, ...more })
  if (path.startsWith('/judge') && play.old) { r.writeHead(404, cors); return r.end('<h1>Not here</h1>') }
  if (path === '/judge/languages') return json(200, { status: true, data: play.languages ?? ALL })
  const refused = typeof play.refuse === 'function' ? play.refuse(body && JSON.parse(body)) : play.refuse
  if (path === '/judge/runs') return refused ? no(refused) : json(202, { status: true, data: { id: 'R'.repeat(22), position: play.at ?? 2, estimateMs: 4000 } })
  if (q.method === 'DELETE') return json(200, { status: true, data: { stopped: true } })
  if (path.startsWith('/judge/runs/')) {
    const after = +new URL(path, 'http://x').searchParams.get('after') || 0, turn = (play.streams = (play.streams ?? 0) + 1)
    if (play.gone) return no({ status: 404, code: 'NOT_FOUND', message: 'This run is not here any more.' })
    r.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream' })
    r.write(': hello\n\n')
    for (const e of play.events(turn)) {
      if (e === 'cut') { await sleep(40); return r.destroy() }
      if (e === 'end') return r.end()
      if (typeof e === 'number') { await sleep(e); continue }
      const { seq: id, ...data } = e
      if (id && id <= after) continue
      const text = `${id ? `id: ${id}\n` : ''}event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`
      r.write(text.slice(0, 9)); await sleep(3); r.write(text.slice(9)) // a frame never comes in one piece
    }
    return r.end()
  }
  if (path === '/code/run') return play.service ? json(200, { status: true, data: typeof play.service === 'function' ? play.service(log.at(-1).body.code) : play.service }) : no({ code: 'SANDBOX_PAUSED', message: 'The compiler service rests.' })
  return no({ status: 404, code: 'NOT_FOUND', message: path })
})
if (!THERE) be.listen(PORT + 1)

const browser = await chromium.launch({ channel: 'chrome' }), page = await (await browser.newContext()).newPage()
page.on('pageerror', (e) => say(false, 'an error on the page', e.message))
let bad = 0
const say = (ok, name, text = '') => { if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${name.padEnd(52)} ${text}`) }
/** One press, with everything the page was told meanwhile. Each begins with a fresh page, so nothing is known yet. */
const press = async (ask, { stopAfter, fresh = true } = {}) => {
  if (fresh) await page.goto(`http://localhost:${PORT}/`)
  log = []
  return page.evaluate(async ([ask, stopAfter]) => {
    const lines = [], seen = [], stop = new AbortController(), begin = performance.now()
    if (stopAfter) setTimeout(() => stop.abort(), stopAfter)
    const out = await judge({ problem, signal: stop.signal, onLine: (l) => lines.push(l), onTest: (i, t, n) => seen.push([i, t, n]), ...ask })
    return { out, lines, seen, ms: performance.now() - begin, said: out.fault ? faultSaid(out.fault, ask.lang) : '', verdict: verdictSaid(out.verdict), frames: document.querySelectorAll('iframe').length }
  }, [ask, stopAfter])
}
const PY = 'def find_pair(nums, target):\n    return []', JS = 'function findPair(nums, target) { const at = new Map(); for (let i = 0; i < nums.length; i++) { if (at.has(target - nums[i])) return [at.get(target - nums[i]), i]; at.set(nums[i], i) } return [] }'
const T = (turn, n, name, group, status, more) => ({ seq: turn * 1000 + 2 + n, type: 'test', n, name, group, status, ms: 3.2, memory: 12 * MIB, limit: 1000, ...more })

if (!THERE) {
  await page.goto(`http://localhost:${PORT}/`)
  /* ── small things ── */
  const cut = await page.evaluate(() => { const text = ': hi\n\nid: 1001\nevent: a\ndata: {"a":"ä\\n"}\n\nevent: b\r\ndata: {"b":2}\r\n\r\nid: 7\ndata: {broken\n\n'; return [1, 2, 3, 7, 500].map((n) => { const read = eventsIn(), all = []; for (let i = 0; i < text.length; i += n) all.push(...read(text.slice(i, i + n))); return JSON.stringify(all) }) })
  say(new Set(cut).size === 1 && cut[0] === '[{"id":1001,"data":{"a":"ä\\n"}},{"data":{"b":2}}]', 'events in pieces of any size', cut[0])
  const long = await page.evaluate(() => { const big = Array.from({ length: 200000 }, (_, i) => [i]), t = performance.now(), no = ['any order', 'any order inside', 'any order inside too'].map((same) => sameAnswer({ same, call: { takes: {}, gives: 'int[][]' } }, big, [[1], [2]])); return { no, ms: performance.now() - t } })
  say(long.no.every((x) => !x) && long.ms < 60, 'an answer of 200,000 entries is wrong at once', `${long.ms.toFixed(1)} ms`)

  /* ── languages ── */
  const langs = () => page.evaluate(async () => { const before = languagesNow(); return { before, now: await loadLanguages(), queue: queueNow() } })
  const of = (list, id) => list.find((l) => l.id === id)
  play = {}
  let l = await langs()
  say(of(l.before, 'js').where === 'here' && of(l.before, 'cpp').where === 'service' && of(l.before, 'rust').soon && !of(l.before, 'rust').ready, 'languages before the server has answered')
  say(of(l.now, 'js').where === 'server' && of(l.now, 'js').run === 'here' && of(l.now, 'rust').ready && !of(l.now, 'rust').soon && of(l.now, 'rust').versions.length === 2 && of(l.now, 'kotlin').soon && of(l.now, 'go').soon && l.queue.slots === 2, 'languages of the server')
  say(!log.at(-1).key && !log.at(-1).player, 'asking for the languages says nothing about who asks')
  await page.goto(`http://localhost:${PORT}/`); play = { old: true }; l = await langs()
  say(of(l.now, 'cpp').where === 'service' && of(l.now, 'rust').soon && of(l.now, 'python').ready, 'a server without a judge')
  await page.goto(`http://localhost:${PORT}/`); play = { languages: { ...ALL, ready: false } }; l = await langs()
  say(of(l.now, 'cpp').where === 'service' && !of(l.now, 'rust').ready && !of(l.now, 'rust').soon && of(l.now, 'js').where === 'here', 'a judge that is not there for now')

  /* ── a whole press ── */
  const done = (more) => ({ seq: 1999, type: 'done', kind: 'submit', lang: 'rust', version: 'rust-new', verdict: 'wrong', passed: 1, total: 3, ms: 7.5, memory: 12 * MIB, compileMs: 1500, stopped: false, tests: [
    { name: 'Sample 1', group: 'sample', status: 'right', ms: 3.2, memory: 12 * MIB, limit: 1000, got: [2, 5], want: [2, 5], output: 'hello' }, { name: 'Random 1', group: 'hidden', status: 'wrong', ms: 7.5, memory: 12 * MIB, limit: 1000 }, { name: 'Random 2', group: 'hidden', status: 'skipped', ms: null, memory: null, limit: 1000 }], ...more })
  const usual = [{ type: 'queued', position: 2, estimateMs: 3000 }, 60, { type: 'queued', position: 1, estimateMs: 900 }, 40, { seq: 1001, type: 'compiling', total: 3 }, 30, T(1, 0, 'Sample 1', 'sample', 'right', { got: [2, 5], want: [2, 5], output: 'hello' }), T(1, 1, 'Random 1', 'hidden', 'wrong', { ms: 7.5 }), done(), 30, { type: 'saved', id: 'K1' }]
  play = { events: () => usual }
  let r = await press({ lang: 'rust', version: 'rust-old', kind: 'submit', code: 'fn x() {}' })
  say(JSON.stringify(r.lines) === JSON.stringify([{ stage: 'queued', position: 2, estimateMs: 4000 }, { stage: 'queued', position: 2, estimateMs: 3000 }, { stage: 'queued', position: 1, estimateMs: 900 }, { stage: 'compiling' }]), 'the place in the line', `${r.lines.length} lines`)
  say(r.out.verdict === 'wrong' && r.out.id === 'K1' && r.out.where === 'server' && r.out.passed === 1 && r.out.total === 3 && r.out.compileMs === 1500 && Math.abs(r.out.memory - 12) < 0.01 && r.out.tests[0].printed === 'hello', 'the result', `${JSON.stringify({ ...r.out, tests: r.out.tests[0] }).slice(0, 700)} ${r.verdict}, ${r.out.memory} MB, ${Math.round(r.ms)} ms`)
  say(r.seen.length === 2 && r.seen[1][1].status === 'wrong' && r.seen[1][1].input === undefined && r.seen[0][1].input !== undefined && r.seen[0][2] === 3, 'tests come one after the other, hidden ones without input')
  const sent = log.find((x) => x.method === 'POST')
  say(sent.key?.length >= 24 && sent.player === '1' && JSON.stringify(Object.keys(sent.body).sort()) === '["code","kind","lang","slug","state","version"]' && sent.body.version === 'rust-old' && !log.some((x) => x.path.includes('fn')), 'what is sent', JSON.stringify(sent.body))

  r = await press({ lang: 'c', kind: 'run', own: [{ name: 'Own 4', input: { nums: [1, 2], target: 3 } }], code: 'int x;' })
  const own = log.find((x) => x.method === 'POST').body
  say(own.kind === 'run' && own.own.length === 1 && own.own[0].target === 3 && own.only === undefined, 'a Run with an own input')
  play = { events: () => [{ seq: 1001, type: 'compiling', total: 1 }, { seq: 1999, type: 'done', verdict: 'unknown', passed: 0, total: 1, ms: 1, memory: null, compileMs: 1, tests: [{ name: 'Your input 1', group: 'own', status: 'unknown', ms: 1, memory: null, limit: 1000, got: [0, 1] }] }] }
  r = await press({ lang: 'c', kind: 'run', only: ['Own 4'], own: [{ name: 'Own 3', input: { nums: [1], target: 3 } }, { name: 'Own 4', input: { nums: [1, 2], target: 3 } }], code: 'int x;' })
  const alone = log.find((x) => x.method === 'POST').body
  say(alone.only.length === 0 && alone.own.length === 1 && r.out.tests[0].name === 'Own 4' && r.out.tests[0].input.target === 3 && r.out.id === undefined && r.ms < 1200, 'only one own input, and an end without a word about the history', `${Math.round(r.ms)} ms`)
  play = { events: () => [done({ tests: [{ name: 'Random 1', group: 'hidden', status: 'wrong', ms: 1, memory: 1, limit: 1000, got: [1, 2], wantCut: { text: '[1,2,3', long: 9000 } }] })] }
  r = await press({ lang: 'c', kind: 'submit', only: ['Random 1'], open: true, code: 'int x;' })
  const one = log.find((x) => x.method === 'POST').body
  say(one.kind === 'run' && one.only[0] === 'Random 1' && one.open === true && r.out.tests[0].got.length === 2 && r.out.tests[0].input !== undefined && r.out.tests[0].wantCut === '[1,2,3', 'one hidden test, open')

  /* ── trouble on the way ── */
  play = { events: (turn) => (turn === 1 ? [...usual.slice(0, 7), 'cut'] : turn === 2 ? ['cut'] : usual) }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.verdict === 'wrong' && r.seen.length === 2 && r.lines.filter((x) => x.stage === 'again').length === 2 && log.filter((x) => x.path.includes('after=1002')).length === 2, 'the connection breaks twice', `${r.seen.length} tests told, ${Math.round(r.ms)} ms`)
  play = { events: () => [{ seq: 1001, type: 'compiling', total: 3 }, T(1, 0, 'Sample 1', 'sample', 'right'), { type: 'queued', position: 1, estimateMs: 1000, again: true }, { seq: 2001, type: 'compiling', total: 3, again: true }, T(2, 0, 'Sample 1', 'sample', 'right'), T(2, 1, 'Random 1', 'hidden', 'wrong'), done({ seq: 2999 }), { type: 'saved', id: null }] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.seen.map((x) => x[0]).join() === '0,0,1' && r.lines.some((x) => x.again && x.stage === 'queued') && r.out.id === undefined, 'the server begins anew')
  play = { events: () => [{ seq: 1001, type: 'compiling', total: 3 }, T(1, 0, 'Sample 1', 'sample', 'right'), { seq: 2001, type: 'compiling', total: 3, again: true }, T(2, 0, 'Sample 1', 'sample', 'right'), T(2, 1, 'Random 1', 'hidden', 'wrong'), done({ seq: 2999 }), { type: 'saved', id: null }] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.seen.map((x) => x[0]).join() === '0,0,1' && r.lines.some((x) => x.again && x.stage === 'compiling'), 'it begins anew without a place in the line')
  play = { events: () => [{ seq: 1001, type: 'compiling', total: 3 }, 5000] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' }, { stopAfter: 400 })
  for (let i = 0; i < 20 && !log.some((x) => x.method === 'DELETE'); i++) await sleep(50) // nobody waits for it on the page
  say(r.out.stopped && r.out.verdict === 'stopped' && r.ms < 700 && log.some((x) => x.method === 'DELETE' && x.path.endsWith('R'.repeat(22))), 'Stop', `${Math.round(r.ms)} ms`)

  /* ── refused ── */
  const FULL = { code: 'FULL', message: 'The line is full right now. Try again in a minute.' }
  play = { refuse: FULL }
  r = await press({ lang: 'js', kind: 'submit', code: JS })
  say(r.out.verdict === 'accepted' && r.out.where === 'here' && r.out.instead === FULL.message && r.out.total > 8 && r.lines.at(-1).stage === 'running' && r.out.id === undefined, 'full: JavaScript goes on in the browser', `${r.out.passed} of ${r.out.total}, slowest ${r.out.ms?.toFixed(2)} ms, ${Math.round(r.ms)} ms in all`)
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.verdict === null && r.said === FULL.message, 'full: Rust has to wait', r.said)
  play = { refuse: { status: 429, code: 'RATE_MINUTE', message: 'That was a lot at once.', retryAfterMs: 20000 } }
  r = await press({ lang: 'cpp', kind: 'submit', code: 'x' })
  say(r.said === 'That was a lot at once. Try again in 20 seconds.', 'too many presses', r.said)
  play = { refuse: { code: 'NOT_READY', message: 'Nothing runs right now.' }, service: { stdout: '', stderr: '', compile_output: 'Line 1: error: nonsense', problems: [], ended: 'compile', note: '', exit_code: 1, runtime_ms: 5, language: 'cpp' } }
  r = await press({ lang: 'cpp', kind: 'run', code: 'nonsense' })
  say(r.out.where === 'service' && r.out.verdict === 'compile' && r.out.instead, 'not ready: C++ goes to the service of today', r.said)
  play = { refuse: { status: 400, code: 'VALIDATION', field: 'code', message: 'The code could not be read.' } }
  r = await press({ lang: 'js', kind: 'submit', code: JS })
  say(r.out.verdict === null && r.said === 'The code could not be read.', 'refused for good reasons: nothing else is tried')
  play = { events: () => [{ seq: 1001, type: 'compiling', total: 3 }, { seq: 1999, type: 'failed', code: 'BROKEN', message: 'Our server could not finish this run, and it was not your code. Please press again.' }] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.verdict === null && /not your code/.test(r.said) && r.lines.length === 2, 'the server could not finish it', r.said)
  r = await press({ lang: 'js', kind: 'submit', code: JS })
  say(r.out.verdict === 'accepted' && r.out.where === 'here' && r.lines.at(-1).again, 'the same with JavaScript: the browser does it')
  // Page and server have different versions of a question. The server of this test counts the state as the real one does.
  const OTHER = { status: 409, code: 'QUESTION', message: "This question is not the same on the page and on the server right now. Please load the page again. If that doesn't help, try again in a few minutes." }
  const { stateOf } = await import('../src/algorithms/code/state.js'), { default: ours } = await import('../src/algorithms/problems/hashing/pair-with-given-sum.js')
  const has = (there) => (body) => (!there || body.state !== stateOf(there, body.lang) ? OTHER : null)
  play = { refuse: has(ours), events: () => usual }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.where === 'server' && r.out.verdict === 'wrong' && /^\w+\.1000\.256$/.test(log.find((x) => x.method === 'POST').body.state), 'the same question on both sides', log.find((x) => x.method === 'POST').body.state)
  const CASES = { 'the server has a newer one': { refuse: has({ ...ours, examples: ours.examples.slice(1) }) }, 'the page has a newer one': { refuse: has({ ...ours, time: 3000 }) }, 'the server does not know it': { refuse: has(null) }, 'it changed while the press waited': { events: () => [{ type: 'queued', position: 1, estimateMs: 900 }, 40, { seq: 1999, type: 'failed', code: OTHER.code, message: OTHER.message }] } }
  for (const [name, now] of Object.entries(CASES)) {
    play = { ...now, service: { stdout: '', stderr: '', compile_output: 'Line 1: error: nonsense', problems: [], ended: 'compile', note: '', exit_code: 1, runtime_ms: 5, language: 'cpp' } }
    for (const [lang, code] of [['js', JS], ['rust', 'x'], ['cpp', 'x']]) {
      r = await press({ lang, kind: 'submit', code })
      if (lang === 'js') say(r.out.verdict === 'accepted' && r.out.where === 'here' && !r.out.fault && r.out.total > 8 && r.out.instead === 'The page and our server have different versions of this question right now.', `${name}: JavaScript runs in the browser`, `${r.out.passed} of ${r.out.total}`)
      else if (lang === 'cpp') say(r.out.verdict === 'compile' && r.out.where === 'service' && r.out.instead === 'The page and our server have different versions of this question right now.', `${name}: C++ goes to the outside service`, r.out.instead)
      else say(r.out.verdict === null && r.said === OTHER.message && r.out.where === null, `${name}: ${lang} is told so`, r.said.slice(0, 74))
    }
  }
  play = { gone: true }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.said.startsWith('This run is not here any more.') && r.ms < 1500, 'the run is gone', r.said)
  play = { old: true }
  r = await press({ lang: 'go', kind: 'run', code: 'x' })
  say(r.out.fault.fault === 'later', 'a server without a judge, and Go', r.said)
  play = { old: true }
  r = await press({ lang: 'cpp', kind: 'run', code: 'x' })
  say(r.out.where === 'service' && r.said.includes('rests'), 'a server without a judge, and C++', r.said)

  // Two tests of this problem come down to the same size there. Each has to keep its own answer and a name of its own.
  play = { old: true, service: (code) => ({ stdout: `@${code.match(/line\("@(\w+)"\)/)?.[1]}\n`, stderr: '', exit_code: 1, runtime_ms: 5, language: 'java' }) }
  await page.goto(`http://localhost:${PORT}/`)
  const apart = await page.evaluate(async () => {
    const ask = { problem: signs, lang: 'java', code: signs.approaches.at(-1).code.java, open: true }, { tests } = await judge({ ...ask, kind: 'submit' }), wrong = []
    for (const t of tests) if (JSON.stringify(await answerOf(signs, { name: 'x', group: 'own', input: t.input })) !== JSON.stringify(t.want)) wrong.push(t.name)
    const twin = tests.find((t) => / \(2\)$/.test(t.name)), one = twin && await judge({ ...ask, only: [twin.name] })
    return { names: tests.map((t) => t.name), wrong, twin: twin?.name, same: one?.tests.length === 1 && JSON.stringify(one.tests[0].input) === JSON.stringify(twin.input) && JSON.stringify(one.tests[0].want) === JSON.stringify(twin.want) }
  })
  say(apart.names.length > 15 && new Set(apart.names).size === apart.names.length && !apart.wrong.length, 'tests made smaller for the service keep their own answers and names', `${apart.names.length} tests, wrong: ${apart.wrong.join(', ') || 'none'}`)
  say(apart.twin && apart.same, 'one of them alone', apart.twin)

  /* ── mistakes ── */
  play = { events: () => [{ seq: 1001, type: 'compiling', total: 3 }, { seq: 1999, type: 'done', verdict: 'compile', passed: 0, total: 3, ms: null, memory: null, compileMs: 90, tests: [], error: "Line 2: expected ';'", line: 2 }] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.fault.line === 2 && r.out.verdict === 'compile', 'it does not compile', r.said)
  play = { events: () => [{ seq: 1999, type: 'done', verdict: 'compile', passed: 0, total: 3, ms: null, memory: null, compileMs: 15000, tests: [], error: 'The compiler took too long and was stopped.', why: 'time' }] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.verdict === 'compile' && /took too long.*Try again/.test(r.said) && !/does not compile/.test(r.said), 'the compiler gave up', r.said)
  play = { events: () => [{ seq: 1999, type: 'done', verdict: 'compile', passed: 0, total: 3, ms: null, memory: null, compileMs: 90, tests: [], error: 'cannot find function', ours: true }] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.fault.fault === 'missing', 'the function is not there', r.said)
  play = { events: () => [done({ tests: [{ name: 'Sample 1', group: 'sample', status: 'slow', ms: 1300, memory: 5, limit: 1000, fault: { fault: 'slow' } }] })] }
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  const slow = await page.evaluate((t) => faultSaid(t, 'rust'), r.out.tests[0])
  say(slow === 'It took longer than the 1 second it may take: about 1.3 seconds.', 'too slow', slow)
  const ended = await page.evaluate((t) => faultSaid({ ...t, ms: 4820, fault: 'cut' }, 'rust'), r.out.tests[0])
  say(ended === 'It took longer than the 1 second it may take, so it was stopped. Is there a loop that never ends?', 'stopped, so nobody knows how long', ended)
  // What the server says about JavaScript and Python has the words of a run in the browser.
  play = { events: () => [{ seq: 1999, type: 'done', verdict: 'compile', passed: 0, total: 3, ms: null, memory: null, compileMs: 90, tests: [], error: "SyntaxError: Unexpected token ')'", line: 2 }] }
  r = await press({ lang: 'js', kind: 'submit', code: JS })
  say(r.said === "This cannot be read in line 2: Unexpected token ')'" && r.out.verdict === 'compile', 'a slip in JavaScript', r.said)
  play = { events: () => [done({ tests: [{ name: 'Sample 1', group: 'sample', status: 'error', ms: 0, memory: 5, limit: 1000, fault: { fault: 'missing' } }] })] }
  r = await press({ lang: 'js', kind: 'submit', code: 'const x = 1' })
  say(r.out.tests[0].fault === 'missing' && r.out.tests[0].ms === null && !r.out.fault, 'no function in JavaScript, and no time', `${r.out.tests[0].status} ${r.out.tests[0].ms}`)

  /* ── no server needed ── */
  play = { refuse: FULL }
  r = await press({ lang: 'js', kind: 'run', code: JS, own: [{ name: 'Own 1', input: { nums: [5, 5], target: 10 } }] })
  say(r.out.verdict === 'accepted' && r.out.where === 'here' && log.length === 0 && r.out.tests.at(-1).got.join() === '0,1' && r.out.tests.at(-1).want.join() === '0,1', 'JavaScript runs the samples without asking anybody', `${r.out.passed} of ${r.out.total} in ${Math.round(r.ms)} ms`)
  play = { events: () => usual }
  r = await press({ lang: 'js', kind: 'run', code: JS, version: 'js-old' }, { fresh: false })
  const first = log.filter((x) => x.method === 'POST').length
  say(first === 0, 'an older version, before the server has said which there are', 'it runs here')
  await page.evaluate(() => loadLanguages())
  r = await press({ lang: 'js', kind: 'run', code: JS, version: 'js-old' }, { fresh: false })
  say(log.some((x) => x.method === 'POST' && x.body.version === 'js-old'), 'an older version, chosen from the list', 'it runs on the server')
  const answer = await page.evaluate(async () => { const t = testsOf(problem, 'submit').at(-1), x = await answerOf(problem, t); return { name: t.name, x } })
  say(Array.isArray(answer.x), 'the right answer to a large test that has not run', `${answer.name}: ${JSON.stringify(answer.x)}`)

  be.close(); be.closeAllConnections()
  r = await press({ lang: 'rust', kind: 'submit', code: 'x' })
  say(r.out.verdict === null && r.ms < 3500 && /does not answer/.test(r.said), 'no server at all: Rust', r.said)
  r = await press({ lang: 'js', kind: 'submit', code: JS })
  say(r.out.verdict === 'accepted', 'no server at all: JavaScript', `${Math.round(r.ms)} ms`)
} else {
  for (const [lang, code, want] of [['js', JS, 'accepted'], ['python', PY, 'wrong'], ['js', 'function findPair() { for (;;) {} }', 'time'], ['js', 'function findPair( {', 'compile']]) {
    const r = await press({ lang, kind: 'submit', code })
    say(r.out.verdict === want && r.out.where === 'server', `${lang}: ${want}`, `${r.out.passed} of ${r.out.total}, ${r.out.ms} ms, ${r.out.memory?.toFixed(1)} MB, compiled in ${r.out.compileMs} ms, ${Math.round(r.ms)} ms in all, ${r.seen.length} tests told${r.said && `, ${r.said}`}`)
  }
}
await browser.close()
home.close(); home.closeAllConnections()
console.log(bad ? `\n${bad} not as they should be.` : '\nAll right.')
process.exit(bad ? 1 : 0)
