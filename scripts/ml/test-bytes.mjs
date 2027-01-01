// How much goes over the line, and how much to the disk? Counted for a run with a large file: nothing is sent that was not asked for, and what
// never changes is written once. The server and the disk are played in here. node scripts/ml/test-bytes.mjs
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deserialize, serialize } from 'node:v8'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../..', import.meta.url)), src = (p) => join(root, 'src', p), MB = 1048576
let good = 0, bad = 0
const ok = (what, yes, more = '') => { if (yes) good += 1; else { bad += 1; console.log(`RED  ${what}${more === '' ? '' : `: ${typeof more === 'string' ? more : JSON.stringify(more)}`}`) } }
const rest = (ms) => new Promise((go) => { setTimeout(go, ms) }), until = async (f, ms = 30_000) => { for (const t = Date.now(); Date.now() - t < ms; await rest(10)) if (f()) return true; return false }

/* ── A disk that counts ── */
const disk = { bytes: 0, stores: new Map(), version: 0, full: false, held: false } // full: nothing fits any more. held: a tab of an older version has it open
const ask = (act) => { const r = {}; queueMicrotask(() => { r.result = act(); r.onsuccess?.() }); return r }
const storeOf = (name) => { const all = disk.stores.get(name); return {
  put(v, key) { if (disk.full) return {}; const b = serialize(v); disk.bytes += b.length; return ask(() => { all.set(key ?? v.id, b) }) },
  get: (key) => ask(() => (all.has(key) ? deserialize(all.get(key)) : undefined)), getAll: () => ask(() => [...all.values()].map((b) => deserialize(b))), delete: (key) => ask(() => { all.delete(key) }),
} }
const db = { objectStoreNames: { contains: (n) => disk.stores.has(n) }, createObjectStore: (n) => disk.stores.set(n, new Map()), transaction(names, mode) { const t = { objectStore: storeOf, error: new Error('QuotaExceededError') }; setTimeout(() => (disk.full && mode === 'readwrite' ? t.onabort?.() : t.oncomplete?.()), 1); return t }, close() {} }
globalThis.indexedDB = { open(name, version) { const r = { result: db }; setTimeout(() => { if (version > disk.version && disk.held) { r.onblocked?.(); return } if (version > disk.version) { disk.version = version; r.onupgradeneeded?.() } r.onsuccess?.() }, 1); return r } }

/* ── A server with a line and a window, as in services/ml/window.js of sid-be, only quicker ── */
const PARTS = 12, PASSES = 3, SIZE = 40_000, ALL = PARTS * PASSES, LINE = 3600
const s = { next: 0, here: new Set(), places: 0, status: 'queued', ears: new Set(), kept: [], seq: 0, wish: '', saidAt: 0, sent: 0, puts: 0, refused: 0, lost: 0, unasked: 0, rests: 0, way: 0 }
const pair = (k) => [Math.floor(k / PARTS), k % PARTS], open = () => s.places > 0
const feed = () => (open() ? { want: Array.from({ length: Math.min(ALL, s.next + s.places) - s.next }, (_, i) => s.next + i).filter((k) => !s.here.has(k)).map(pair), pass: pair(s.next)[0], part: pair(s.next)[1], parts: PARTS, passes: PASSES, window: {}, until: null } : null)
const say = (type, fields = {}, stored = true) => { const e = `data: ${JSON.stringify({ ...(stored ? { seq: ++s.seq } : {}), type, at: Date.now(), ...fields })}\n\n`; if (stored) s.kept.push(e); for (const r of s.ears) r.write(e) }
const shout = () => { const f = feed(), wish = JSON.stringify(f?.want); if (!f || (wish === s.wish && Date.now() - s.saidAt < 250)) return; s.wish = wish; s.saidAt = Date.now(); say('run.feed', f, false) }
const close = () => { s.lost += s.here.size + s.way; s.here.clear(); s.places = 0; s.shutAt = Date.now() }
const inLine = async (why) => { s.status = 'queued'; say('run.queued', { why, position: 2 }); await rest(LINE); if (s.status !== 'queued') return; s.places = 4; shout(); await rest(60); if (s.status !== 'queued') return; s.status = 'running'; s.places = 16; say('run.started', { attempt: 1, goesOn: true }); shout() }
/** A slow line: others learn for a moment while the next pieces come, and the window stays open. */
const standAside = async () => { s.aside = { on: true, at: seen.length, way: s.way, torn: 0 }; s.status = 'queued'; say('run.queued', { why: 'late', position: 1, inLine: 2 }); say('run.place', { position: 1, inLine: 2 }, false); shout(); await rest(150); s.aside.on = false; s.aside.to = seen.length; s.status = 'running'; say('run.started', { attempt: 1, goesOn: true }) }
const learn = setInterval(() => {
  if (open()) shout()
  if (s.status !== 'running' || !s.here.delete(s.next)) return
  s.next++; say('run.progress', { step: s.next, of: ALL, pieces: [pair(s.next - 1)], points: [{ step: s.next, loss: 1 }] })
  if (s.next === ALL) { s.status = 'done'; close(); say('run.done', { run: {}, result: { scores: { train: {}, test: null } } }) } else if (s.next === 24 && s.rests < 2) { s.rests = 2; close(); inLine('slice') } else if (s.next > 24 && s.way && !s.aside) standAside()
}, 12)
const server = createServer(async (req, res) => {
  const end = (status, data, code) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(code ? { code, message: code, data } : { data })) }
  const run = () => ({ id: 'r', model: 'x', where: 'server', status: s.status, feed: feed() })
  if (req.method === 'PUT') {
    const [pass, part] = req.url.split('/').slice(-2).map(Number), k = pass * PARTS + part, size = Number(req.headers['content-length']), asks = () => open() && k >= s.next && k < s.next + s.places && !s.here.has(k)
    s.puts++; s.sent += size
    if (!asks()) { if (open() && k < s.next + s.places) { s.unasked++; req.resume(); end(200, { taken: false, have: true }); return } if (Date.now() - s.shutAt < 300) s.lost++; /* it was on the road when the place was taken */ s.refused++; req.resume(); end(409, { feed: feed() }, 'NOT_WANTED'); return }
    res.on('close', () => { if (!res.writableFinished && s.aside?.on) s.aside.torn++ })
    s.way++; for await (const b of req) void b; await rest(15); s.way--
    if (!asks()) { s.refused++; end(409, { feed: feed() }, 'NOT_WANTED'); return }
    s.here.add(k); end(200, { taken: true }); shout(); return
  }
  const body = []; for await (const b of req) body.push(b)
  if (req.url.includes('/events')) { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); for (const e of s.kept) res.write(e); s.ears.add(res); s.wish = ''; shout(); return }
  if (req.url.endsWith('/pause')) { s.status = 'paused'; close(); say('run.paused', { why: 'visitor' }); end(200, { run: run() }); return }
  if (req.url.endsWith('/resume')) { s.print = JSON.parse(Buffer.concat(body).toString() || '{}'); inLine('resumed'); end(200, { run: run() }); return }
  if (req.method === 'POST') { inLine('new'); end(202, { run: run() }); return }
  end(404, null, 'NOT_FOUND')
})
await new Promise((go) => { server.listen(0, '127.0.0.1', go) })

/* ── The code of the page; only the worker that reads the file is played ── */
globalThis.window = globalThis
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true })
globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {}
globalThis.noFiles = () => ({})
globalThis.played = {
  handle: ({ type }) => ({ result: Promise.resolve(type === 'open' ? { file: { rows: ALL * 100, parts: PARTS, print: { size: 1, modified: 1, sum: 'a' } }, recipe: { target: { classes: ['no', 'yes'] } }, stats: {}, whole: PARTS * SIZE } : null), ask: async ({ pass, part }) => ({ piece: { bytes: new Uint8Array(SIZE), gzip: true, check: `${pass}${part}`, rows: 100, size: SIZE } }), drop() {}, pause() {}, resume() {}, stop() {} }),
  surveyFile: () => ({ result: Promise.resolve(played.survey), drop() {} }),
  startStream: (slug, from, options, ears) => { played.run = { from, options, ears }; return { pause() { played.onPause?.(ears) }, resume() {}, stop() {}, drop() {} } },
  printOf: async (file) => file.print, samePrint: (a, b) => (a.sum === b.sum ? 'same' : 'other'),
}
const { outputFiles } = await build({
  stdin: { contents: ['ml/ui/run/remote.js', 'ml/ui/run/here.js', 'ml/ui/run/kept.js'].map((p) => `export * from ${JSON.stringify(src(p))}`).join('\n'), resolveDir: root },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', define: { 'import.meta.env': JSON.stringify({ VITE_BE_URL: `http://127.0.0.1:${server.address().port}` }), 'import.meta.glob': 'noFiles' },
  plugins: [{ name: 'played', setup(b) {
    b.onLoad({ filter: /pieces-client\.js$/ }, () => ({ contents: 'export const handle = (...a) => played.handle(...a)' }))
    b.onLoad({ filter: /run[\\/]stream\.js$/ }, () => ({ resolveDir: src('ml/ui/run'), contents: `import * as send from ${JSON.stringify(process.env.ML_SEND ?? src('ml/data/send.js'))}; export const sender = async () => send; export const reader = async () => played` }))
  } }],
})
const load = (n) => import(`data:text/javascript;base64,${Buffer.from(`${outputFiles[0].text}\n// ${n}`).toString('base64')}`), it = await load(0)

/* ── Over the line ── */
const seen = [], ears = { onRemote: (c) => seen.push(c), onReport() {}, onFrames() {}, onClear() {}, onDone: () => { ears.done = true }, onError: (e) => { ears.error = e } }
const run = it.startRemote({ slug: 'x', where: 'server', large: { id: 'm', rows: 1, seed: 1 }, params: {}, seed: 1, name: 'n' }, ears)
ok('it begins', await until(() => s.next >= 10), s); await run.hold(); await rest(40); const before = s.puts
await rest(700); ok('nothing is sent while it rests', s.puts === before, `${before} ${s.puts}`); disk.stores.get('runs').clear(); disk.stores.get('facts').clear(); await run.goOn(); ok('it goes on with the print of its file, also when the browser has lost what it kept', JSON.stringify(s.print).includes('"sum":"a"'), s.print); await rest(LINE - 100); ok('and nothing while it waits in the line', s.puts === before && s.status === 'queued', `${before} ${s.puts} ${s.status}`)
ok('the page knows the names of the classes before the first picture', seen.findIndex((c) => c.classes?.join() === 'no,yes') < seen.findIndex((c) => c.status === 'running') && seen.some((c) => c.classes)); ok('it goes on and ends', await until(() => ears.done || ears.error, 40_000) && !ears.error, ears.error?.message); clearInterval(learn)
ok('while others learn because its line is slow, what is on its way goes on', s.aside?.way > 0 && s.aside.torn === 0, s.aside); { const then = seen.slice(s.aside?.at, s.aside?.to); ok('for the visitor it still runs, and the page is told why it takes longer', then.some((c) => c.slow) && !then.some((c) => c.status && c.status !== 'running') && !then.some((c) => c.position), then.map((c) => [c.status, c.position, c.slow])) }
const whole = ALL * SIZE, factor = s.sent / (PARTS * SIZE)
ok('each byte of the file goes out once for each pass, and once more what the server threw away when the run lost its place', s.sent <= whole + s.lost * SIZE, { factor, puts: s.puts, lost: s.lost })
ok('that is less than one window each time', s.sent <= whole + 2 * 16 * SIZE, factor); ok('nothing that it has already', s.unasked === 0, s.unasked); ok('refused are only those that were on their way', s.refused <= 8, s.refused)
console.log(`     line: ${factor.toFixed(2)} times the file for ${PASSES} passes, with a pause and a place given back; ${s.puts} pieces, ${s.lost} thrown away, ${s.refused} refused`)
{ s.kept.length = s.seq = 0; s.ears.clear(); const said = [], point = (step) => say('run.progress', { step, of: 9, points: [{ step, loss: 1 }] })
  it.startRemote({ slug: 'x', where: 'server', large: { id: 'm', rows: 1, seed: 1 }, params: {}, seed: 1, name: 'n' }, { ...ears, onRemote: (c) => c.status && said.push(c.status), onDone: () => said.push('done'), onError: (e) => said.push(e.code) }); await until(() => s.ears.size, 3000)
  say('run.started'); point(1); await until(() => said.includes('running'), 3000); say('run.stopping', { within: 5000 }); point(2); await rest(80); ok('a run that was told to stop does not learn again when late news comes', said.at(-1) === 'stopping', said); say('run.stopped', { run: {}, result: null }); await rest(80); ok('and then it is over', said.slice(-2).join() === 'over,done', said) }
server.closeAllConnections(); server.close()

/* ── To the disk: ten minutes in this browser ── */
{ const look = played.surveyFile, held = []; played.surveyFile = () => ({ result: new Promise(() => {}), drop() {}, pause() { held.push('pause') } }); const states = [], young = await it.startHere({ slug: 'x', file: { name: 'a.csv' }, params: {}, seed: 1, name: 'n' }, { ...ears, onRemote: (c) => states.push(c.status) }); await young.hold()
  ok('a run that only looks through its file does not say that it rests', !held.length && !states.includes('paused'), states); played.surveyFile = look }
const sample = new Float64Array(3 * MB); sample[7] = 42; played.survey = { print: { size: 9, modified: 9, sum: 'f' }, n: 5, sample: { X: sample } }
disk.bytes = 0
let id = null; const here = await it.startHere({ slug: 'x', file: { name: 'f.csv', print: played.survey.print }, params: {}, seed: 1, auto: true, name: 'n' }, { ...ears, onRemote: (c) => { id ??= c.id } })
await until(() => played.run && disk.bytes > 20 * MB, 3000); const first = disk.bytes; ok('the look at the file is kept as soon as it is made', first >= 24 * MB && first < 25 * MB, first)
played.run.ears.onSettled({ marks: new Float64Array(5000) }); await rest(20); const marks = disk.bytes - first; ok('what it settled is kept without the rows', marks < 0.2 * MB, marks)
let step = 0; const start = disk.bytes, KEEP = 200_000, aside = (i) => ({ held: { X: { $a: 'f32', b: 'r'.repeat(Math.min(i, 4) * 0.75 * MB) } } }) // rows for the scores: they grow in the first pass, here until the fourth time
for (let i = 1; i <= 30; i++) { for (let k = 0; k < 100; k++) played.run.ears.onFrames([{ phase: 'train', step: ++step, of: 3000, values: { loss: 1 / step, rate: 0.1 } }]); played.run.ears.onKeep({ at: [0, i], model: 'm'.repeat(KEEP), kept: aside(i) }); await rest(6) }
const rows = 0.75 * MB * (1 + 2 + 3 + 4), minute = (disk.bytes - start - rows) / 10; ok('the rows for the scores are written only while they grow', minute > 0 && disk.bytes - start < rows + 30 * (KEEP + 200_000), disk.bytes - start)
 ok('every 20 seconds only what changed', minute <= 3 * (KEEP + 200_000), minute)
console.log(`     disk: ${(first / MB).toFixed(1)} MB once, then ${(minute / MB).toFixed(2)} MB a minute, ${((3 * KEEP) / MB).toFixed(2)} of it the model`)
const back = await it.keptRun(id); ok('all of it is found again', back.from.survey.sample.X[7] === 42 && back.from.settled.marks.length === 5000 && back.keep.at[1] === 30 && back.keep.kept.held.X.b.length === 3 * MB && back.curve.length > 100, Object.keys(back.from))
ok('and that its place was left to us', back.options.auto === true, back.options)
const list = await it.keptRuns(); ok('the list does without the rows', list.length === 1 || list.every((e) => !e.from?.survey), list.length)
const was = disk.bytes, again = await it.startHere({ slug: 'x', where: 'browser', name: 'n' }, { ...ears, onRemote() {} }, back); await again.goOn({ name: 'f.csv', print: back.print }); played.run.ears.onKeep({ at: [1, 0], model: 'm' }); await rest(20)
ok('going on another day does not write it again', disk.bytes - was < 0.5 * MB, disk.bytes - was); ok('and begins where it was', played.run.options.resume.at[1] === 30 && played.run.options.resume.kept.held.X.b.length === 3 * MB && played.run.from.survey.sample.X[7] === 42)
await it.keepRun({ ...(await it.keptRun(id)) }); again.stop(); await rest(20); ok('a run that is ended leaves nothing behind', !disk.stores.get('facts').size && ![...disk.stores.get('runs').keys()].includes(id), [...disk.stores.get('facts').keys()])

/* ── A rest is only said when it is written down ── */
const begin = async (from, mine = it, job = { slug: 'x', large: { id: 'm', rows: 1, seed: 1 }, params: {}, seed: 1, name: 'n' }) => { const l = { said: [], id: null }; l.run = await mine.startHere(job, { ...ears, onRemote: (c) => { l.id ??= c.id; l.said.push(c) } }, from); await rest(30); return l }, newest = (l, key) => l.said.findLast((c) => key in c)?.[key]
{ const l = await begin(); ok('a run with made rows is there from its beginning', disk.stores.get('runs').has(l.id))
  played.onPause = (e) => setTimeout(() => { e.onKeep({ at: [0, 9], model: 'x' }); e.onRest() }, 60); const held = l.run.hold(); await rest(30); ok('while the worker ends its piece it does not rest yet', newest(l, 'status') !== 'paused'); await held
  ok('and then what it has learned is there', newest(l, 'status') === 'paused' && deserialize(disk.stores.get('runs').get(l.id)).keep.at[1] === 9, l.said)
  await l.run.goOn(); played.onPause = (e) => e.onRest(); await l.run.hold(); ok('also in a phase with nothing new to write', newest(l, 'status') === 'paused'); l.run.stop(); await rest(10) }

/* ── No room, and a store of an older version ── */
{ const l = await begin(); disk.full = true; played.run.ears.onKeep({ at: [0, 1], model: 'x' }); await rest(20); ok('a full disk is said', newest(l, 'unkept') === true); const n = l.said.length
  played.run.ears.onKeep({ at: [0, 2], model: 'x' }); await rest(20); ok('once', l.said.length === n); ok('and the run goes on', newest(l, 'status') !== 'over' && !ears.error); played.onPause = (e) => e.onRest(); await l.run.hold(); ok('it can rest', newest(l, 'status') === 'paused'); await l.run.goOn()
  disk.full = false; played.run.ears.onKeep({ at: [0, 3], model: 'x' }); await rest(20); ok('with room again it is taken back', newest(l, 'unkept') === false && deserialize(disk.stores.get('runs').get(l.id)).keep.at[1] === 3); l.run.stop(); await rest(10) }
const old = { id: 'here-old', where: 'browser', slug: 'x', name: 'old.csv', print: played.survey.print, from: { recipe: { target: 'a' }, survey: played.survey, settled: { marks: [1] } }, options: { params: {}, seed: 1 }, keep: { at: [0, 5], model: 'x', kept: { held: 1 } }, curve: [{ phase: 'train', step: 1, of: 2, values: { loss: 1 } }], at: Date.now() }
disk.stores = new Map([['runs', new Map([[old.id, serialize(old)]])]]); disk.version = 1
{ disk.held = true; const shut = await load(1), t0 = Date.now(), l = await begin(null, shut); ok('a store that an old tab holds does not stop a run', Date.now() - t0 < 500 && newest(l, 'unkept') === true && played.run.ears); ok('asking for a run gives an answer', await Promise.race([shut.keptRun(old.id).then(() => true), rest(500).then(() => false)])); ok('and the list too', Array.isArray(await shut.keptRuns()))
  disk.held = false; played.run.ears.onKeep({ at: [0, 1], model: 'x' }); await rest(120); ok('once that tab is closed it works', newest(l, 'unkept') === false); l.run.stop(); await rest(10) }
disk.stores = new Map([['runs', new Map([[old.id, serialize(old)]])]]); disk.version = 1
{ const fresh = await load(2), kept = await fresh.keptRun(old.id); ok('a run of version 1 is found whole', kept.from.survey.sample.X[7] === 42 && kept.keep.at[1] === 5 && kept.keep.kept.held === 1 && (await fresh.keptRuns()).length === 1)
  const l = await begin(kept, fresh, { slug: 'x', where: 'browser', name: 'old.csv' }); await l.run.goOn({ name: 'old.csv', print: old.print }); ok('and goes on where it was', played.run.options.resume.at[1] === 5 && played.run.from.survey.sample.X[7] === 42)
  played.run.ears.onKeep({ at: [0, 6], model: 'y', kept: { held: 1 } }); await rest(20); const now = deserialize(disk.stores.get('runs').get(old.id)); ok('from then on it is kept the new way', !now.from.survey && now.keep.at[1] === 6 && disk.stores.get('facts').size === 3, [...disk.stores.get('facts').keys()]) }

/* ── A class that comes late in the file: the names are those of the run, not of its beginning. With the real worker ── */
{ const { serve } = await import('../../src/ml/data/pieces-worker.js'), out = [], port = { postMessage: (m) => out.push(m) }, N = 30_000
  serve(port, async (slug) => (await import(`../../src/ml/models/${slug}/model.js`)).default)
  const rows = Array.from({ length: N }, (_, i) => { const k = i > N * 0.8 && i % 3 === 0 ? 2 : i % 2; return `${(k * 3 + ((i * 7919) % 1000) / 1000).toFixed(3)},${((i * 104729) % 1000) / 1000},${['pear', 'apple', 'fig'][k]}` }), file = new File([`size,weight,kind\n${rows.join('\n')}\n`], 'fruit.csv', { lastModified: 1 })
  port.onmessage({ data: { type: 'train', id: 'late', slug: 'logistic-regression', from: { file, recipe: { target: 'kind' } }, options: { params: {}, seed: 1 } } })
  await until(() => out.some((m) => ['result', 'error'].includes(m.type)), 40_000); const end = out.find((m) => ['result', 'error'].includes(m.type)), names = out.find((m) => m.type === 'opened')?.classes
  ok('all three classes are named', names?.slice().sort().join() === 'apple,fig,pear', end?.message ?? names); ok('before the first frame', out.findIndex((m) => m.type === 'opened') < out.findIndex((m) => m.type === 'frames')); ok('in the order of the result', end?.type === 'result' && names.join() === (end.result.data?.classes ?? []).join(), end?.result && [names, end.result.data?.classes])
  played.run = null; const l = await begin(); played.run.ears.onOpen(names); ok('and the page hears them', newest(l, 'classes') === names); l.run.stop() }

console.log(`${bad ? `${bad} red, ` : ''}${good} checks are green`)
process.exit(bad ? 1 : 0)
