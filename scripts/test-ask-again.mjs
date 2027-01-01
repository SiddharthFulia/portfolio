// A lookup without an answer is asked twice more, quietly, and what is sent goes out once. And how
// long the one who follows a job waits for a server that is away: node --test scripts/test-ask-again.mjs
// The real src/api/request.js and src/lib/jobWatcher.js, with a clock and a server of our own.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const made = await build({
  stdin: { contents: "export * from './src/api/request.js'; export { watchJob } from './src/lib/jobWatcher.js'", resolveDir: ROOT }, bundle: true, write: false, format: 'esm', platform: 'node',
  define: { 'import.meta.env.VITE_BE_URL': '"http://api.test"' },
  plugins: [{ name: 'no-vault', setup(b) { b.onResolve({ filter: /VaultContext$/ }, (a) => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export const requireVaultUnlock = async () => false' })) } }],
})
const heard = {}, window = { addEventListener: (name, fn) => { heard[name] = fn }, dispatchEvent() {} }
const connection = { onLine: true }
Object.defineProperty(globalThis, 'navigator', { value: connection, configurable: true })
Object.assign(globalThis, { window, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } })
const { get, post, del, patch, watchJob } = await import(`data:text/javascript;base64,${Buffer.from(made.outputFiles[0].text).toString('base64')}`)

const json = (status, body, headers) => new Response(JSON.stringify(body), { status, headers })
const nobody = () => { throw new TypeError('Failed to fetch') }, gateway = (status = 502) => () => new Response('<html><h1>502 Bad Gateway</h1></html>', { status })
/** Runs `work` with a clock that only moves when everybody waits. Gives the times at which something was asked. */
async function timed(t, answer, work) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 0 })
  const asked = []
  globalThis.fetch = async (url, { method, signal } = {}) => { asked.push(Date.now()); signal?.throwIfAborted(); return answer(Date.now(), asked.length, { url, method, signal }) }
  let over = false, result
  const task = Promise.resolve().then(work).then((data) => { result = { data } }, (error) => { result = { error } }).finally(() => { over = true })
  const turn = async () => { for (let i = 0; i < 12; i += 1) await new Promise((go) => setImmediate(go)) }
  for (await turn(); !over && Date.now() < 120_000;) { t.mock.timers.tick(50); await turn() }
  await task
  t.mock.timers.reset()
  return { asked, ...result }
}
const near = (asked, ...want) => { assert.equal(asked.length, want.length, `asked at ${asked}`); want.forEach((ms, i) => assert.ok(Math.abs(asked[i] - ms) <= ms * 0.12 + 50, `asked at ${asked}, wanted near ${want}`)) }
const goneFor = (ms, how = nobody) => (now) => (now < ms ? how() : json(200, { data: 'here' }))

test('away for a moment: nobody hears of it', async (t) => {
  for (const how of [nobody, gateway(502), gateway(503), gateway(504)]) {
    const { asked, data } = await timed(t, goneFor(600, how), () => get('/list', { page: 1 })); assert.equal(data?.data, 'here'); near(asked, 0, 700)
  }
  const late = await timed(t, goneFor(1500), () => get('/list')); assert.equal(late.data?.data, 'here'); near(late.asked, 0, 700, 2200)
})

test('away for longer: three times, then it says so', async (t) => {
  for (const gone of [5000, 20_000]) {
    const silent = await timed(t, goneFor(gone), () => get('/list')); near(silent.asked, 0, 700, 2200); assert.equal(silent.error.message, 'Failed to fetch')
    const front = await timed(t, goneFor(gone, gateway()), () => get('/list')); near(front.asked, 0, 700, 2200); assert.equal(front.error.status, 502); assert.equal(front.error.message, 'Request failed: 502')
  }
})

test('what the server says itself stays what it is', async (t) => {
  for (const answer of [
    json(503, { status: false, code: 'NOT_AVAILABLE', message: 'Likes are not available right now.' }), json(503, { retryAfterMs: 60_000 }), json(502, { message: 'The source did not answer.' }),
    new Response('', { status: 503, headers: { 'Retry-After': '30' } }), json(500, {}), json(404, { message: 'Job not found' }), json(429, { message: 'Too many' }), json(200, { data: 1 }),
  ]) assert.equal((await timed(t, () => answer.clone(), () => get('/list'))).asked.length, 1, `${answer.status}`)
  const { error } = await timed(t, () => json(503, { message: 'The line is full right now.' }), () => get('/list')); assert.equal(error.message, 'The line is full right now.')
})

test('a server that goes while it answers: RESTARTED is asked again, and only that', async (t) => {
  const last = () => json(503, { status: false, code: 'RESTARTED', message: 'The server had to restart before this was finished. Please send it once more.', data: null, retryAfterMs: 15_000 }, { 'Retry-After': '15' })
  const { asked, data } = await timed(t, goneFor(600, last), () => get('/list')); assert.equal(data?.data, 'here'); near(asked, 0, 700)
  const gone = await timed(t, last, () => get('/list')); near(gone.asked, 0, 700, 2200); assert.match(gone.error.message, /^The server had to restart/)
  for (const code of ['RESTARTING', 'BUSY', 'NOT_AVAILABLE']) assert.equal((await timed(t, () => json(503, { code, message: 'Not now.', retryAfterMs: 60_000 }), () => get('/list'))).asked.length, 1, code)
  for (const send of [() => post('/job', { a: 1 }), () => patch('/job', { a: 1 }), () => del('/job')]) assert.equal((await timed(t, last, send)).asked.length, 1, 'what is sent goes out once')
})

test('a slow failure, a time limit, no connection, a page that was left: once', async (t) => {
  const wait = (ms) => new Promise((go) => setTimeout(go, ms))
  assert.equal((await timed(t, async () => { await wait(3100); return gateway(504)() }, () => get('/list'))).asked.length, 1, 'it took too long')
  const over = await timed(t, () => { throw new DOMException('signal timed out', 'TimeoutError') }, () => get('/list', {}, { timeout: 6000 })); assert.equal(over.asked.length, 1); assert.equal(over.error.name, 'TimeoutError')
  connection.onLine = false; assert.equal((await timed(t, nobody, () => get('/list'))).asked.length, 1); connection.onLine = true
  heard.pagehide(); assert.equal((await timed(t, nobody, () => get('/list'))).asked.length, 1); heard.pageshow(); assert.equal((await timed(t, nobody, () => get('/list'))).asked.length, 3, 'back on the page')
  assert.equal((await timed(t, nobody, () => get('/list', {}, { once: true }))).asked.length, 1, 'who asks at intervals hears at once')
})

test('a call that was ended asks no more, and ends at once', async (t) => {
  const stop = new AbortController(); let end
  const { asked, error } = await timed(t, nobody, () => { setTimeout(() => stop.abort(), 300); return get('/list', {}, { signal: stop.signal }).finally(() => { end = Date.now() }) })
  assert.equal(asked.length, 1); assert.equal(error.name, 'AbortError'); assert.ok(end <= 350, `after ${end} ms`)
})

test('what is sent goes out once', async (t) => {
  for (const send of [() => post('/job', { a: 1 }), () => patch('/job', { a: 1 }), () => del('/job')]) for (const how of [nobody, gateway(502), gateway(503)]) assert.equal((await timed(t, how, send)).asked.length, 1)
})

/* ── Who follows a job ── */
const follow = (lookup, more = {}) => new Promise((done) => {
  const seen = []; watchJob('j', { pollMs: 1500, fetchStatus: lookup, onUpdate: (job) => { seen.push(job.status); if (job.status === 'completed') done({ seen, at: Date.now() }) }, onError: (message, kind) => done({ seen, message, kind, at: Date.now() }), ...more })
})
const status = (how) => get('/status/j', {}, how).then((r) => r.data)
const done = (now) => json(200, { data: { status: now > 25_000 ? 'completed' : 'processing' } })

test('following a job: 25 seconds without an answer are nothing, 30 are enough', async (t) => {
  delete globalThis.window.EventSource
  for (const how of [nobody, gateway(502)]) {
    const back = await timed(t, (now) => (now > 1000 && now < 26_000 ? how() : done(now)), () => follow(status)); assert.equal(back.data.seen.at(-1), 'completed'); assert.ok(back.asked.length <= 12, `${back.asked.length} questions in 26 s`)
    const gone = await timed(t, how, () => follow(status)); assert.equal(gone.data.kind, 'fetch'); assert.ok(gone.data.at >= 30_000 && gone.data.at < 35_000, `gave up after ${gone.data.at} ms`); assert.equal(gone.data.message, 'The server did not answer. Try again in a moment.')
    assert.ok(gone.asked.length >= 6 && gone.asked.length <= 12, `${gone.asked.length} questions`); gone.asked.slice(1).forEach((at, i) => assert.ok(at - gone.asked[i] >= 1450, 'never two at once'))
  }
})

test('following a job: an answer in between begins the 30 seconds anew', async (t) => {
  const { data } = await timed(t, (now) => (now < 20_000 || (now > 24_500 && now < 46_000) ? nobody() : json(200, { data: { status: now > 46_000 ? 'completed' : 'processing' } })), () => follow(status)); assert.equal(data.seen.at(-1), 'completed')
})

test('following a job: when the stream is back it asks at once, for what it has missed', async (t) => {
  const streams = []
  globalThis.window.EventSource = globalThis.EventSource = class { constructor() { this.readyState = 1; this.on = {}; streams.push(this) } addEventListener(name, fn) { this.on[name] = fn } close() { this.readyState = 2 } }
  const { data, asked } = await timed(t, (now) => json(200, { data: { status: now > 5000 ? 'completed' : 'processing' } }), () => { setTimeout(() => streams[0].onopen(), 100); setTimeout(() => { streams[0].readyState = 0; streams[0].onerror() }, 4000); setTimeout(() => streams[0].onopen(), 6000); return follow(status) })
  assert.deepEqual(data.seen, ['processing', 'completed']); assert.equal(asked.length, 2, `asked at ${asked}`); assert.ok(data.at < 6400)
  delete globalThis.EventSource
})
