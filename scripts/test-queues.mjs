// What a visitor orders is carried out once, however often it is sent: node --test scripts/test-queues.mjs
// The real src/lib/order.js with a clock and a server of our own, the real post() on top of it, and
// every place of src/ that sends something. In Chrome: scripts/test-queues-browser.mjs
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { placesIn, wrongWith } from './queues/places.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url)), KEY = /^[A-Za-z0-9_-]{16,64}$/
const store = new Map()
globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v) }, removeItem: (k) => { store.delete(k) } }
/** As after the page was loaded anew: only the storage is left. */
const fresh = async () => import(`../src/lib/order.js?${Math.random()}`)
const json = (status, body) => new Response(JSON.stringify(body), { status })
const nobody = () => { throw new TypeError('Failed to fetch') }, gateway = () => new Response('<h1>502</h1>', { status: 502 })
/** A server: `answers` one after the other, the last one stays. Keeps the keys it got. */
function server(...answers) {
  const keys = []
  const send = async (headers) => { keys.push(headers['Idempotency-Key']); return answers[Math.min(keys.length, answers.length) - 1]() }
  return { keys, send }
}
const ok = () => json(200, { data: { jobId: 'a' } })
const quick = { waits: [1, 1, 1], chance: () => 0, knows: async () => true }
const clear = () => store.clear()

test('a key is what the server takes, and another one each time', async () => {
  const { newKey } = await fresh(), all = new Set(Array.from({ length: 500 }, newKey))
  assert.equal(all.size, 500); for (const key of all) { assert.match(key, KEY); assert.match(`room_${key}`, /^room_[a-z0-9_]{4,60}$/i) }
})

test('after an answer a press is a new order, also with the same settings', async () => {
  clear(); const { order } = await fresh()
  for (const answer of [ok, () => json(400, { message: 'No.' }), () => json(409, { code: 'ORDER_OTHER' }), () => json(410, { code: 'ORDER_GONE', message: 'Deleted.' }), () => json(429, {}), () => json(503, { code: 'RESTARTING', message: 'One moment.', retryAfterMs: 60_000 })]) {
    const s = server(answer); await order('/a', 'x', s.send, quick); await order('/a', 'x', s.send, quick)
    assert.equal(s.keys.length, 2, 'an answer is never asked for again'); assert.notEqual(s.keys[0], s.keys[1])
  }
  assert.equal(store.size, 0, 'nothing stays behind')
})

test('a server that was away gets the same order again, under the same key', async () => {
  for (const lost of [nobody, gateway, () => json(503, { code: 'RESTARTED', message: 'Bye.' })]) {
    clear(); const { order } = await fresh(), s = server(lost, ok)
    assert.equal((await order('/a', 'x', s.send, quick)).status, 200); assert.equal(s.keys.length, 2); assert.equal(s.keys[0], s.keys[1]); assert.equal(store.size, 0)
  }
})

test('an answer that breaks off in the middle is none', async () => {
  clear(); const { order } = await fresh()
  const half = () => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"da')); c.error(new TypeError('cut')) } }))
  const s = server(half, ok); assert.deepEqual(await (await order('/a', 'x', s.send, quick)).json(), { data: { jobId: 'a' } }); assert.equal(s.keys[0], s.keys[1])
})

test('a server from before is never sent anything twice', async () => {
  clear(); const { order } = await fresh(), s = server(nobody)
  const how = { ...quick, knows: async () => false }
  await assert.rejects(order('/a', 'x', s.send, how), TypeError); assert.equal(s.keys.length, 1)
  await assert.rejects(order('/a', 'x', s.send, how), TypeError); assert.notEqual(s.keys[0], s.keys[1], 'a press is a press, as ever')
  const t = server(gateway); assert.equal((await order('/a', 'y', t.send, how)).status, 502); assert.equal(t.keys.length, 1)
})

test('it is asked each time whether the server keeps keys: it can have gone back', async () => {
  clear(); const { order } = await fresh(), s = server(nobody); let asked = 0
  await assert.rejects(order('/a', 'x', s.send, { ...quick, knows: async () => { asked += 1; return asked < 2 } }), TypeError)
  assert.equal(s.keys.length, 2); assert.equal(asked, 2)
})

test('it has an end: three times at most, and not at all while nobody answers', async () => {
  clear(); const { order } = await fresh(), s = server(nobody)
  await assert.rejects(order('/a', 'x', s.send, quick), TypeError); assert.equal(s.keys.length, 3)
  const t = server(nobody); let asked = 0
  await assert.rejects(order('/a', 'z', t.send, { ...quick, knows: async () => { asked += 1; return null } }), TypeError); assert.equal(t.keys.length, 1); assert.equal(asked, 3)
})

test('without an answer the next press means the same order, also after loading anew', async () => {
  clear(); const how = { ...quick, knows: async () => null }, s = server(nobody, nobody, ok, ok)
  const a = await fresh(); await assert.rejects(a.order('/a', 'x', s.send, how)); await assert.rejects(a.order('/a', 'x', s.send, how))
  const b = await fresh(); await b.order('/a', 'x', s.send, how)
  assert.equal(new Set(s.keys).size, 1); assert.equal(s.keys.length, 3)
  await b.order('/a', 'x', s.send, how); assert.notEqual(s.keys[3], s.keys[0], 'answered: the next one is new')
})

test('another setting, another file and another address are other orders', async () => {
  clear(); const { order, markOf } = await fresh(), how = { ...quick, knows: async () => null }, s = server(nobody)
  const file = (name, lastModified) => new File(['same size'], name, { lastModified, type: 'video/mp4' })
  for (const [path, what] of [['/a', 'x'], ['/a', 'y'], ['/b', 'x'], ['/a', file('a.mp4', 1)], ['/a', file('b.mp4', 1)], ['/a', file('a.mp4', 2)], ['/a', ['x', 'of 1']], ['/a', ['x', 'of 2']]]) await assert.rejects(order(path, what, s.send, how))
  assert.equal(new Set(s.keys).size, 8); assert.equal(markOf('/a', file('a.mp4', 1)), markOf('/a', file('a.mp4', 1)))
})

test('a second click while the first is under way is the same order, and a third one after it is not', async () => {
  clear(); const { order } = await fresh(); let first
  const s = server(() => new Promise((go) => { first = () => go(ok()) }), () => json(409, { code: 'ORDER_BUSY', retryAfterMs: 1 }), ok)
  const a = order('/a', 'x', s.send, quick), b = order('/a', 'x', s.send, quick)
  await new Promise((go) => setTimeout(go, 20)); first(); await a; assert.equal((await b).status, 200)
  assert.equal(new Set(s.keys).size, 1); await order('/a', 'x', s.send, quick); assert.notEqual(s.keys.at(-1), s.keys[0])
})

test('whoever comes late with a key that has its answer doesn\'t bring it back', async () => {
  clear(); const { order } = await fresh(); let fail
  const s = server(ok), late = server(() => new Promise((_, no) => { fail = () => no(new DOMException('', 'TimeoutError')) }))
  const b = order('/a', 'x', late.send, quick); await new Promise((go) => setTimeout(go, 5))
  await order('/a', 'x', s.send, quick); fail(); await assert.rejects(b)
  await order('/a', 'x', s.send, quick); assert.equal(s.keys[0], late.keys[0]); assert.notEqual(s.keys[1], s.keys[0])
})

test('still being taken in: it waits as told, and not for ever', async () => {
  clear(); const { order } = await fresh(), busy = () => json(409, { code: 'ORDER_BUSY', retryAfterMs: 400 }); let at = 0
  const s = server(busy, busy, ok); assert.equal((await order('/a', 'x', s.send, quick)).status, 200); assert.equal(s.keys.length, 3)
  const t = server(busy); assert.equal((await order('/a', 'y', t.send, { ...quick, patience: 1000, now: () => (at += 500) })).status, 409); assert.ok(t.keys.length < 4); assert.equal(store.size, 1, 'the next press means the same')
})

test('it waits at least a moment and at most five seconds before it asks a busy server again', async () => {
  clear(); const { order } = await fresh(), busy = (ms) => () => json(409, { code: 'ORDER_BUSY', retryAfterMs: ms }), real = globalThis.setTimeout, waited = []
  globalThis.setTimeout = (fn, ms) => { waited.push(ms); return real(fn, 0) }
  try { await order('/a', 'x', server(busy(1), busy(1e9), busy(undefined), ok).send, quick) } finally { globalThis.setTimeout = real }
  assert.deepEqual(waited, [300, 5000, 1000])
})

test('an answer that isn\'t ours is given back at once, and the next press means the same', async () => {
  clear(); const { order } = await fresh(), s = server(() => new Response('<h1>500</h1>', { status: 500 }), ok)
  assert.equal((await order('/a', 'x', s.send, quick)).status, 500); assert.equal(s.keys.length, 1); await order('/a', 'x', s.send, quick); assert.equal(s.keys[0], s.keys[1])
  const t = server(() => new Response('', { status: 503, headers: { 'Retry-After': '30' } })); assert.equal((await order('/a', 'y', t.send, quick)).status, 503); assert.equal(t.keys.length, 1, 'with a time to come back it has spoken')
})

test('whoever has left, stopped or lost the connection sends nothing again', async () => {
  clear(); const { order } = await fresh(), s = server(nobody)
  await assert.rejects(order('/a', 'x', s.send, { ...quick, useless: () => true })); assert.equal(s.keys.length, 1)
  let asked = 0, gone = false; const knows = async () => { asked += 1; return true }
  await assert.rejects(order('/a', 'v', s.send, { ...quick, knows, useless: () => true })); assert.equal(asked, 0, 'nobody is there to wait for')
  const from = Date.now(); await assert.rejects(order('/a', 'u', s.send, { ...quick, knows, waits: [300], useless: () => true })); assert.ok(Date.now() - from < 150, 'and so it says so at once')
  setTimeout(() => { gone = true }, 5); await assert.rejects(order('/a', 'w', s.send, { ...quick, knows, waits: [40], useless: () => gone })); assert.equal(asked, 0, 'left while it waited')
  const ctl = new AbortController(), t = server(nobody), going = order('/a', 'y', t.send, { ...quick, waits: [5000], signal: ctl.signal }); setTimeout(() => ctl.abort(), 10)
  await assert.rejects(going, { name: 'AbortError' }); assert.equal(t.keys.length, 1)
  const late = server(() => { throw new DOMException('', 'TimeoutError') }); await assert.rejects(order('/a', 'z', late.send, quick), { name: 'TimeoutError' }); assert.equal(late.keys.length, 1)
})

test('a key lasts half an hour, and only the last thirty are kept', async () => {
  clear(); const how = { ...quick, knows: async () => null }, s = server(nobody); let at = 1e12
  const { order } = await fresh(), go = (what) => assert.rejects(order('/a', what, s.send, { ...how, now: () => at }))
  await go('x'); at += 29 * 60_000; await go('x'); at += 31 * 60_000; await go('x'); assert.equal(s.keys[0], s.keys[1]); assert.notEqual(s.keys[1], s.keys[2])
  for (let i = 0; i < 40; i += 1) await go(`n${i}`); assert.equal(Object.keys(JSON.parse(store.get('sid-orders'))).length, 30)
})

test('without storage, or with nonsense in it, the order still goes out', async () => {
  const real = globalThis.sessionStorage, how = { ...quick, knows: async () => null }
  const mark = (await fresh()).markOf('/a', 'x')
  for (const broken of [{ getItem: () => JSON.stringify({ [mark]: { key: 7, at: Date.now() } }), setItem() {}, removeItem() {} }, { getItem: () => JSON.stringify({ [mark]: { key: 'k'.repeat(22), at: 'soon' } }), setItem() {}, removeItem() {} }, undefined, { getItem() { throw new Error('no') }, setItem() { throw new Error('full') }, removeItem() { throw new Error('no') } }, { getItem: () => '{"a":5,"b":{"key":7}}', setItem() {}, removeItem() {} }, { getItem: () => 'nonsense', setItem() {}, removeItem() {} }]) {
    globalThis.sessionStorage = broken; const { order } = await fresh(), s = server(nobody, ok, ok)
    await assert.rejects(order('/a', 'x', s.send, how)); assert.equal((await order('/a', 'x', s.send, how)).status, 200); assert.equal(s.keys[0], s.keys[1], 'as long as the page lives'); assert.match(s.keys[0], KEY); assert.doesNotMatch(s.keys[0], /^k+$/)
  }
  globalThis.sessionStorage = real
})

test('what is kept says nothing about what was ordered', async () => {
  clear(); const { order } = await fresh(); await assert.rejects(order('/a', 'my secret cat', server(nobody).send, { ...quick, knows: async () => null }))
  assert.match(store.get('sid-orders'), /^\{"\w+":\{"key":"[\w-]+","at":\d+\}\}$/)
})

/* ── post(), as the pages use it ─────────────────────── */
const made = await build({
  stdin: { contents: "export { post } from './src/api/request.js'", resolveDir: ROOT }, bundle: true, write: false, format: 'esm', platform: 'node', define: { 'import.meta.env.VITE_BE_URL': '"http://api.test"' },
  plugins: [{ name: 'no-vault', setup(b) { b.onResolve({ filter: /VaultContext$/ }, (a) => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export const requireVaultUnlock = async () => false' })) } }],
})
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
Object.assign(globalThis, { window: { addEventListener() {}, dispatchEvent() {} }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } })
const { post } = await import(`data:text/javascript;base64,${Buffer.from(made.outputFiles[0].text).toString('base64')}`)
async function through(path, body, options, { keeps = true, lost = 1 } = {}) {
  const sent = []
  globalThis.fetch = async (url, how = {}) => { if (url.endsWith('/api/health')) return json(200, { data: keeps === null ? {} : { orderKeys: keeps } }); sent.push(how.headers); if (sent.length <= lost) nobody(); return ok() }
  const error = await post(path, body, options).then(() => null, (e) => e)
  return { sent, error }
}
test('post() sends an order with a key and who orders, and again after a restart', async () => {
  clear(); const { sent, error } = await through('/api/image-enhance', { a: 1 }); assert.equal(error, null); assert.equal(sent.length, 2)
  assert.match(sent[0]['Idempotency-Key'], KEY); assert.equal(sent[0]['Idempotency-Key'], sent[1]['Idempotency-Key']); assert.match(sent[0]['X-Client-Key'], /^[\w-]{24,100}$/); assert.equal(sent[0]['X-Client-Key'], sent[1]['X-Client-Key'])
})
test('post() says who orders where nobody asked for it before, and gives an order the time the server may need', async (t) => {
  clear(); const given = []; t.mock.method(AbortSignal, 'timeout', (ms) => { given.push(ms); return new AbortController().signal })
  const { sent } = await through('/api/deepfake/generate', { a: 1 }, { timeout: 10_000 }, { lost: 0 }); assert.match(sent[0]['X-Client-Key'], /^[\w-]{24,100}$/); assert.deepEqual(given, [30_000])
  given.length = 0; await through('/api/deepfake/generate', {}, { timeout: 90_000 }, { lost: 0 }); await through('/api/summarize', {}, { timeout: 10_000 }, { lost: 0 }); assert.deepEqual(given, [90_000, 10_000])
})
test('post() sends everything else once and without a key, and an order once to a server from before', async () => {
  for (const path of ['/api/summarize', '/api/image-enhance/bulk', '/api/games/scores', '/api/cinema/render/5/cancel']) { const { sent, error } = await through(path, {}); assert.ok(error); assert.equal(sent.length, 1); assert.equal(sent[0]['Idempotency-Key'], undefined) }
  for (const keeps of [false, null]) { const { sent, error } = await through('/api/image-enhance', { a: 2 }, {}, { keeps }); assert.ok(error); assert.equal(sent.length, 1) }
})
test('post() tells two orders with the same body apart by what they are about', async () => {
  clear(); globalThis.navigator.onLine = false
  const key = async (of) => (await through('/api/cinema/7/render', {}, { of })).sent[0]['Idempotency-Key']
  const a = await key('one'); assert.equal(await key('one'), a); assert.notEqual(await key('two'), a); globalThis.navigator.onLine = true
})

/* ── Every place that sends something ────────────────── */
const inside = (dir) => readdirSync(`${ROOT}/${dir}`, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? inside(`${dir}/${e.name}`) : /\.jsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []))
test('every place that orders something does it with a key', () => {
  const places = placesIn(inside('src').map((f) => [f, readFileSync(`${ROOT}/${f}`, 'utf8')]))
  assert.ok(places.length > 120, `only ${places.length} places found: does the reader still understand the source?`); assert.deepEqual(wrongWith(places), [])
})
test('a new place without a key is found', () => {
  const look = (text, file = 'src/pages/New.jsx') => wrongWith(placesIn([[file, text]]))
  assert.match(look("fetch(`${BE}/api/lipsync`, { method: 'POST' })")[0], /without a key/)
  assert.match(look("const go = (path) => fetch(BE + path, { method: 'POST' }); go('/api/mesh/generate')")[0], /without a key/)
  assert.match(look("const x = new XMLHttpRequest(); x.open('POST', `${BE}/api/toolbox/jobs`)")[0], /without a key/)
  assert.match(look("import { post } from '../api/request'; post('/api/brand-new', {})")[0], /is on no list/)
  assert.match(look("fetch(somewhere(), { method: 'POST' })")[0], /can't be read/)
  assert.match(look("const go = () => call('POST', '/messages', { body })", 'src/api/swarm.js')[0], /without a key/)
  assert.deepEqual(look("import { post } from '../api/request'; post('/api/lipsync', {})"), [])
  assert.deepEqual(look("placeOrder('/api/lipsync', t, (key) => fetch(`${BE}/api/lipsync`, { method: 'POST', headers: key }))"), [])
  assert.match(look("placeOrder('/api/audio', t, (key) => fetch(`${BE}/api/lipsync`, { method: 'POST', headers: key }))")[0], /without a key/)
})
