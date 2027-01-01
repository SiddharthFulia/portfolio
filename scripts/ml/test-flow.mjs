// Is everything between the page and the places where a run happens right? No browser and no server of ours:
// the client talks to a small one in here. node scripts/ml/test-flow.mjs
//   ML_README=<path>   the contract of the server, for the check that no code of it is without words
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../..', import.meta.url)), src = (p) => join(root, 'src', p)
let good = 0, bad = 0
const ok = (what, yes, more = '') => { if (yes) good += 1; else { bad += 1; console.log(`RED  ${what}${more === '' ? '' : `: ${typeof more === 'string' ? more : JSON.stringify(more)}`}`) } }
const same = (what, a, b) => ok(what, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`)
const code = async (act) => { try { await act(); return null } catch (e) { return e.code ?? e.message } }

/* ── A server that does what it is told ── */
const asked = []
let answer = () => ({ status: 404 })
const server = createServer(async (req, res) => {
  const parts = []
  for await (const part of req) parts.push(part)
  const one = { method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(parts) }
  asked.push(one)
  const { status = 200, json, text, headers = {}, drop, stream } = answer(one, asked.length) ?? {}
  if (drop) { req.socket.destroy(); return }
  res.writeHead(status, { 'Content-Type': stream ? 'text/event-stream' : 'application/json', ...headers })
  if (stream) { for (const bit of stream) { res.write(bit); await new Promise((go) => { setTimeout(go, 4) }) } if (!one.headers['x-stay']) res.destroy(); return }
  res.end(text ?? JSON.stringify(json ?? {}))
})
await new Promise((go) => { server.listen(0, '127.0.0.1', go) })

/* ── The code of the page, as one piece ── */
globalThis.window = globalThis
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true })
globalThis.addEventListener ??= () => {}
globalThis.removeEventListener ??= () => {}
const online = (yes) => Object.defineProperty(globalThis, 'navigator', { value: { onLine: yes }, configurable: true })
online(true)
globalThis.noFiles = () => ({})
const { outputFiles } = await build({
  stdin: { contents: ['api/ml.js', 'ml/ui/run/pack.js', 'ml/ui/run/remote.js', 'ml/ui/run/revive.js', 'ml/ui/flow/need.js', 'ml/ui/flow/fmt.js', 'ml/ui/flow/score.js', 'ml/ui/flow/words.js', 'ml/ui/run/speed.js'].map((p) => `export * from ${JSON.stringify(src(p))}`).join('\n'), resolveDir: root },
  bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'],
  define: { 'import.meta.env': JSON.stringify({ VITE_BE_URL: `http://127.0.0.1:${server.address().port}` }), 'import.meta.glob': 'noFiles' },
  banner: { js: `import { createRequire as __r } from 'node:module'; const require = __r(${JSON.stringify(join(root, 'package.json'))});` },
})
const it = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replaceAll('from "react"', `from ${JSON.stringify(import.meta.resolve('react'))}`)).toString('base64')}`)

/* ── Words: none is missing, and each is one that may stand there ── */
const README = [process.env.ML_README, join(root, '../sid-be/services/ml/README.md'), join(root, '../ml-be/services/ml/README.md')].find((p) => p && existsSync(p))
const KNOWN = 'CLIENT_KEY VALIDATION UNFIT FORBIDDEN NOT_FOUND NO_MODEL TOO_SLOW NO_RESULT OTHER_FILE NOT_WANTED NOT_NOW OVER TOO_LARGE TOO_BIG SUM RATE_MINUTE RATE_DAY TIME_USED PIECES_USED TOO_MANY GPU_OFF QUEUE_FULL BUSY NOT_AVAILABLE FULL DISK_FULL FAILED MEMORY TIMEOUT BAD_NUMBERS HOT GPU_LOST WAITED LEFT INTERRUPTED'.split(' ')
const part = README ? readFileSync(README, 'utf8').split('\n## Codes')[1]?.split('\n## ')[0] : null
const codes = part ? [...new Set([...part.matchAll(/`([A-Z][A-Z_]{2,})`/g)].map((m) => m[1]))] : KNOWN
ok('the codes of the contract are found', codes.length >= KNOWN.length, codes)
for (const c of new Set([...codes, ...KNOWN])) ok(`${c} has words`, Object.hasOwn(it.WORDS, c))
const files = (dir) => readdirSync(src(dir)).filter((f) => /\.jsx?$/.test(f)).map((f) => [f, readFileSync(join(src(dir), f), 'utf8')])
for (const dir of ['api', 'ml/core', 'ml/data', 'ml/ui/run', 'ml/ui/flow']) {
  for (const [name, text] of files(dir)) {
    if (dir === 'api' && name !== 'ml.js') continue
    for (const [, c] of text.matchAll(/(?:\bcode: |\bnot\(|MlError\()'([A-Za-z_]+)'/g)) ok(`${c} of ${dir}/${name} has words`, Object.hasOwn(it.WORDS, c))
  }
}
for (const [c, w] of Object.entries(it.WORDS)) {
  const { title, say, ways } = it.wordsFor({ code: c, data: { rows: 40000 } }), text = `${title} ${say} ${ways.map((x) => x.label).join(' ')}`
  ok(`${c} says something`, title?.length > 3 && say?.length > 12 && title.length <= 60, text)
  ok(`${c} has a way out`, ways.length > 0 && ways.every((x) => x.label), ways)
  ok(`${c} is written plainly`, !/[—–]|\b(?:simply|just|powerful|seamless|database|storage|undefined|null)\b|\$|\bNaN\b/i.test(text), text)
  if (w.own) ok(`${c} lets the better sentence speak`, it.wordsFor({ code: c, message: 'The sentence of the server.' }).say === 'The sentence of the server.')
}
const given = (type, known) => { const line = README && readFileSync(README, 'utf8').split('\n').find((l) => l.startsWith(`| \`${type}\` |`)); return [...new Set([...known, ...(line?.match(/`why: [^`]*`|why: [^`]*`/)?.[0].matchAll(/'(\w+)'/g) ?? [])].map((m) => (typeof m === 'string' ? m : m[1])))] }
for (const why of given('run.queued', ['new', 'slice', 'late', 'restart', 'resumed', 'moved', 'busy', 'room'])) ok(`waiting because of '${why}' is known`, Object.hasOwn(it.QUEUED, why) && !/[—–$]|\b(?:simply|just)\b/i.test(it.QUEUED[why] ?? ''))
for (const why of given('run.paused', ['late', 'away', 'visitor', 'time', 'card'])) ok(`a rest because of '${why}' is known`, Object.hasOwn(it.PAUSED, why) && !/[—–$]|\b(?:simply|just)\b/i.test(it.PAUSED[why].say))
for (const c of ['FULL', 'TOO_LARGE', 'DISK_FULL']) ok(`a model that was not kept (${c}) has a sentence`, /^The result is complete/.test(it.NOT_KEPT[c]) && !/[—–$]|\b(?:simply|just|storage|database|undefined)\b/i.test(it.NOT_KEPT[c]))
ok('a code nobody knows still gets words', it.wordsFor({ code: 'NEVER_SEEN' }).ways.length > 0)
for (const why of ['DAMAGED', 'JSON', 'QUOTE', 'FORMAT', 'BINARY', 'LOCKED', 'PACKED', 'EXCEL', 'BOMB', 'EMPTY', 'NOT_A_TABLE', 'UNEVEN', 'SPACE']) { const w = it.wordsFor({ code: 'input', reason: why, message: 'Row 7 is broken.' }); ok(`a file with ${why}: the sentence of the reader, and a way that helps`, w.say === 'Row 7 is broken.' && /file|space/.test(w.title) && !w.ways.some((x) => x.id === 'settings') && w.ways.some((x) => x.id === 'pick' && x.label === 'Choose another file'), w) }
for (const why of ['COLUMN', 'KIND', 'NO_ROWS', undefined]) ok(`a table that does not fit (${why}) still leads to the settings`, it.wordsFor({ code: 'input', reason: why, message: 'x' }).ways[0].id === 'settings')
ok('the reason of the file reader counts', it.wordsFor({ code: 'input', reason: 'OTHER', message: 'x' }).ways[0].id === 'pick')
for (const [name, text] of files('ml/ui/flow')) ok(`no lonely $ in ${name}`, !/\$(?![{/)])/.test(text.replace(/\/(?:[^/\n\\]|\\.)+\/[a-z]*/g, '')), text.match(/.{0,30}\$(?![{/)]).{0,20}/)?.[0])

/* ── Numbers as bytes ── */
for (const type of ['f64', 'f32', 'u8']) {
  for (const name of ['', 'é', 'four', 'a name with ü']) {
    const X = [1, 2, 3, 4, 5, 6], y = [0, 1, 1], bytes = it.pack({ n: 3, d: 2, type, y: true, name }, X, y), back = it.unpack(bytes.buffer)
    ok(`${type} there and back (${name})`, [...back.X].join() === X.join() && [...back.y].join() === y.join() && back.head.name === name && back.X.byteOffset % 8 === 0)
  }
}
ok('a gap stays a gap', Number.isNaN(it.unpack(it.pack({ n: 1, d: 2, type: 'f64' }, [NaN, 1]).buffer).X[0]))
const flat = await it.squeeze(new Uint8Array(100_000)), noise = await it.squeeze(crypto.getRandomValues(new Uint8Array(60_000)))
ok('what gets smaller is squeezed', flat.gzip && flat.bytes.length < 1000); ok('what does not stays', !noise.gzip && noise.bytes.length === 60_000)

/* ── The order ── */
const rows = (n, d) => ({ X: Float64Array.from({ length: n * d }, (_, i) => i % 7), y: Float64Array.from({ length: n }, (_, i) => i % 2), n, d, classes: ['a', 'b'], columns: [], target: null })
const base = { slug: 'k-means', params: { k: 3 }, seed: 1, where: 'server', request: 'x' }
same('few numbers go as JSON', it.wordsOf({ ...base, data: rows(4, 2) }).run.data.x.length, 8)
const pack = it.unpack(it.wordsOf({ ...base, data: rows(3000, 4) }).bytes.buffer); ok('more of them as a pack', pack.head.run.model === 'k-means' && pack.head.type === 'f64' && pack.y.length === 3000)
ok('many of them with half the digits', it.unpack(it.wordsOf({ ...base, data: rows(200_000, 7) }).bytes.buffer).head.type === 'f32')
let big; try { it.wordsOf({ ...base, data: rows(400_000, 9) }) } catch (e) { big = e } ok('too many say how many would go', big?.code === 'TOO_LARGE' && big.data.rows > 190_000 && big.data.rows < 200_000, big?.data)
same('a sample set goes by its name', it.wordsOf({ ...base, from: { set: 'moons', rows: 500, seed: 2, noise: 0.1 }, data: rows(4, 2) }).run.data, { set: 'moons', rows: 500, seed: 2, noise: 0.1 })
same('a saved table as well', it.wordsOf({ ...base, dataset: 'abc', recipe: { target: 'y' } }).run.data, { dataset: 'abc', recipe: { target: 'y' } })

/* ── What comes back ── */
const frames = it.framesOf({ phase: 'train', step: 4, of: 9, say: 'four', views: { v: 1 }, points: [{ step: 2, loss: 3 }, { step: 4, loss: 1 }] })
ok('points become frames', frames.length === 2 && frames[0].values.loss === 3 && !frames[0].say && frames[1].say === 'four' && frames[1].views.v === 1)
ok('an earlier point has no phase of its own', frames[0].phase === undefined && frames[1].phase === 'train')
const whole4 = [{ phase: 'a', step: 1, of: 2, views: { v: 1 } }, { phase: 'b', step: 2, of: 2, say: 'x' }]; same('whole frames stay as they are', it.framesOf({ frames: whole4, step: 2, of: 2, points: [{ step: 1 }, { step: 2 }] }), whole4)
ok('a word without points is a frame', it.framesOf({ phase: 'p', step: 1, of: 2, say: 'x' }).length === 1)
ok('a report from before the first step is none', it.framesOf({ phase: null, step: 0, of: 0, points: [] }).length === 0 && it.framesOf({ phase: 'a', step: 0, of: 0, say: 'x' }).length === 1)
same('curves become frames', it.framesOfCurves({ step: [0, 5], loss: [2, null] }).map((f) => f.values), [{ loss: 2 }, {}])
const result = it.revive({ rows: { train: null, test: [1, 2] }, held: { predictions: [1, null], proba: null }, seen: null })
ok('lists are numbers in a row again', result.rows.train === null && result.rows.test instanceof Int32Array && Number.isNaN(result.held.predictions[1]) && result.held.proba === null)

/* ── What fits where ── */
const model = { needs: { rows: [10, 200_000] }, where: ['browser', 'server', 'gpu'], ways: [{ id: 'a' }], cost: ({ n, d }) => ({ ops: n * n * d, bytes: n * d * 8 }) }, on = { server: { on: true, running: 0, waiting: 0 }, gpu: { on: true, waiting: 0 } }
const places = (job, status = on, m = model) => it.placesFor({ slug: 'x', columns: 10, params: {}, way: 'a', ...job }, m, status, 3e8)
ok('a small job fits everywhere', places({ rows: 1000 }).every((p) => p.can))
const much = places({ rows: 199_000 })[1]; ok('too much work offers the rows that fit', much.code === 'TOO_BIG' && much.fit.rows > 50_000 && places({ rows: much.fit.rows })[1].can, much)
ok('what the server says counts more than what we think', places({ rows: 100_000 }, { ...on, limits: { server: { ops: 1e9, memory: 3e8, plan: 2e8, cells: 2e7, runMs: 1000 } } })[1].code === 'TOO_BIG')
ok('a card that is off says so', places({ rows: 1000 }, { ...on, gpu: { on: false } })[2].code === 'GPU_OFF')
ok('no time left says so', places({ rows: 1000 }, { ...on, you: { secondsLeft: { server: 0, gpu: 9 } } })[1].code === 'TIME_USED')
ok('no answer leaves this browser', (([here, server]) => here.can && !server.can)(places({ rows: 1000 }, { error: { code: 'AWAY' } })))
ok('too few rows', places({ rows: 5 })[0].code === 'UNFIT'); ok('a model of this browser only', places({ rows: 50 }, on, { ...model, where: ['browser'] })[1].code === 'NO_MODEL')
ok('a large file as a sample', places({ rows: 5e7, file: {}, bytes: 4e9 })[0].sample > 0); ok('or in pieces', places({ rows: 5e7, file: {}, bytes: 4e9 }, on, { ...model, stream: {} })[0].streams)
{ const lots = { rows: 13_840_000, columns: 39, file: {}, bytes: 1e9 }, three = { ...model, ways: [{ id: 'a' }, { id: 'once' }], stream: { passes: ({ way }) => (way === 'once' ? [1, 1] : [1, 20, 3]) } }, day = (gb, job = {}) => places({ ...lots, ...job }, { ...on, you: { secondsLeft: { server: 9, gpu: 9 }, pieceBytesLeft: gb * 1024 ** 3 } }, three), [here, there, card] = day(4)
  ok('a file that is more than is left for today says so before it is read', here.can && [there, card].every((p) => !p.can && p.code === 'PIECES_USED' && /sent 3 times, about 6\.2 GB in all\. You have 4 GB left/.test(p.say)), there); ok('with one pass it fits', day(4, { way: 'once' })[1].can); ok('and with more for the day', day(8)[1].can)
  ok('near the limit the exact count decides', day(5.9)[1].can); ok('a server that says nothing about it is asked', places(lots, on, three)[1].can); const say = (job) => day(24, job).map((p) => p.say), slow = ' On a slow line that can take long. In this browser nothing has to be sent.'
  same('a file says how much is sent, and that a slow line takes long', say().slice(1), Array(2).fill(`The file is sent there piece by piece, at most 6.2 GB in 3 passes. The file itself is not kept.${slow}`)); ok('this browser sends nothing and says so', say()[0] === 'Reads the file piece by piece. It stays on this device.')
  same('one pass is not counted', say({ way: 'once', rows: 4e6 })[1], 'The file is sent there piece by piece, at most 610 MB. The file itself is not kept.'); ok('the slow line is named above 2 GB, not below', !say({ rows: 4.4e6 })[1].includes(slow) && say({ rows: 4.6e6 })[1].includes(slow), [say({ rows: 4.4e6 })[1], say({ rows: 4.6e6 })[1]]); ok('the exact count corrects it', say({ rows: 11_000_000 })[1].includes('at most 4.9 GB in 3'), say({ rows: 11_000_000 })[1])
  ok('a file has no time made from the cost of training in memory', day(24).every((p) => p.can && p.need.ms === null)); ok('a table and a sample of a large file keep theirs', [places({ rows: 1000 }), places(lots, on, { ...three, stream: undefined })].every((l) => l.every((p) => p.need.ms > 0)))
  { const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), kept = {}; Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v } }, configurable: true }); const run = { cost: { ops: 1e11 }, ms: 1000 }, first = it.speed()
    it.learnSpeed({ ...run, stream: { passes: 5 } }); ok('a run from a file teaches no speed', it.speed() === first); it.learnSpeed(run); ok('a run from a table does', it.speed() > first)
    const learned = (v) => { kept['sid-ml-speed'] = JSON.stringify({ browser: v, server: 1e6, gpu: 1.6e8 }); return it.speed() }, some = await Promise.all(['k-means', 'neural-network', 'gradient-boosting'].map(async (slug) => ({ slug, m: (await import(pathToFileURL(src(`ml/models/${slug}/model.js`)).href)).default })))
    const about = ({ slug, m }, v) => it.placeFor('browser', { slug, rows: 1000, columns: 4, classes: 2, way: m.ways?.[0]?.id, params: {} }, m, null, v).need.ms
    for (const one of some) ok(`${one.slug}: a speed learned from the old, too high costs makes no time shorter than the quickest computer needs`, about(one, learned(1e7)) > 0 && Math.abs(about(one, learned(1e7)) / (about(one, 8e5) * 8e5 / 3e6) - 1) < 1e-9, [about(one, learned(1e7)), about(one, 8e5)])
    same('what was kept is believed inside its bounds only', [1e7, 1e6, 10, -5, null, 'x'].map(learned), [3e6, 1e6, 5e4, 8e5, 8e5, 8e5]); kept['sid-ml-speed'] = '{'; ok('and not at all when it is torn', it.speed() === 8e5); delete kept['sid-ml-speed']
    it.learnSpeed({ cost: { ops: 1e15 }, ms: 100 }); const quick = it.speed(); delete kept['sid-ml-speed']; it.learnSpeed({ cost: { ops: 2e6 }, ms: 1e7 }); same('one strange run moves it no further than to the bounds', [quick, it.speed()].map(Math.round), [1_680_000, 500_000])
    learned(1e7); for (let i = 0; i < 6; i++) it.learnSpeed({ cost: { ops: 1.5e9 }, ms: 1000 }); ok('a few ordinary runs set an old value right', it.speed() < 1.6e6 && it.speed() > 1.5e6, it.speed()); Object.defineProperty(globalThis, 'localStorage', was) }
  ok('passes are those of the way', there.need.passes === 3 && day(4, { way: 'once' })[1].need.passes === 1) }
const told = (job, m) => places({ rows: 1000, ...job }, on, m).map((p) => p.say ?? ''), sends = /are sent there/, [hereOwn, thereOwn, cardOwn] = told({})
ok('rows that go along are spoken of', /stay on this device/.test(hereOwn) && sends.test(thereOwn) && sends.test(cardOwn) && /columns/.test(thereOwn) && /name of the table/.test(thereOwn), thereOwn)
ok('also when they are a sample', told({ from: { rows: 9000 } }).slice(1).every((t) => sends.test(t))); ok('a set of this site is sent by its name', told({ from: { set: 'moons' } }).every((t) => t === ''))
const drawn = places({ rows: 5e6, file: {}, bytes: 4e8 })[1]; ok('a sample of a file goes along, and fits in one sending', sends.test(drawn.say) && /fair sample/.test(drawn.say) && drawn.sample * 11 * 4 <= it.LIMITS.pack, drawn)
ok('a file in pieces is sent too', /is sent there/.test(told({ file: {} }, { ...model, stream: {} })[1]))

/* ── The server and the card let a run in by its time: the page says the same before it is sent ── */
{ // the status as the server gave it on 1 Jan 2027, after a few runs
  const PACE = { server: { startMs: 600, stepMs: 1e-6, mostMs: 510_000, models: { 'k-means': { stepMs: 1e-8, mostMs: 255_000 }, 'neural-network': { stepMs: 5.29e-7, mostMs: 255_000 } } }, gpu: { startMs: 5000, stepMs: 7e-8, mostMs: 6_000_000, models: {} } }
  const limits = { server: { runMs: 300_000, streamMs: 900_000, ops: 507_922_341_544, cells: 2e7, memory: 314_572_800, plan: 209_715_200 }, gpu: { runMs: 600_000, streamMs: 1_800_000, ops: 85_642_857_142_857, cells: 2e8, memory: 3_221_225_472 } }
  const today = { server: { on: true, waiting: 0, running: false, estimateMs: 0, pace: PACE.server }, gpu: { on: true, busy: null, waiting: 0, running: false, models: null, pace: PACE.gpu }, limits }, before = { server: { ...today.server, pace: undefined }, gpu: { ...today.gpu, pace: undefined }, limits: { ...limits, server: { ...limits.server, ops: 3e11 } } }
  const even = { task: 'regression', needs: { rows: [10, 1e6] }, where: ['browser', 'server', 'gpu'], ways: [{ id: 'a' }], params: [{ id: 'rounds', def: 1, min: 1, max: 1000 }], cost: ({ n, params }) => ({ ops: n * 1e7 * params.rounds, bytes: 0 }) }
  const at = (rows, job = {}, status = today, m = even) => places({ rows, from: { set: 's' }, ...job }, status, m), ms = (p) => Math.round(p.need.ms)
  same('the time is that of the steps of the rows that are learned from, and a start', at(10_000).slice(1).map(ms), [80_600, 10_600]); same('of all rows when none are held back', ms(at(10_000, {}, today, { ...even, split: 'none' })[1]), 100_600)
  same('a model the server has seen has its own pace', ms(at(10_000, { slug: 'k-means' })[1]), 1400); same('and no benefit of the doubt', [at(60_000)[1].can, at(60_000, { slug: 'neural-network' })[1].can, at(61_000, { slug: 'neural-network' })[1].can], [true, true, false])
  const long = at(100_000)[1]; same('too long: the sentence of the server', [long.code, long.say, long.fit], ['TOO_BIG', 'That would take about 13 min, and a training on the server may take 5 min. Fewer rows or rounds help: with these settings 63,000 rows fit.', { rows: 63_000 }]); ok('what is offered fits', at(63_000)[1].can)
  ok('and so does what lies between it and the wall', at(63_600)[1].can && !at(63_700)[1].can && at(63_600)[1].most.rows === 63_600)
  ok('a little too long: the scores need some time too', /^That would take about 4 min\. Of the 5 min a training on the server may take, its scores need some too\. Fewer rows or rounds help/.test(at(62_000, { slug: 'neural-network' })[1].say), at(62_000, { slug: 'neural-network' })[1].say)
  ok('no number of rows helps', /may take 5 min\. Smaller settings help\.$/.test(at(5000, { params: { rounds: 1000 } }, today, { ...even, needs: { rows: [1000, 1e6] } })[1].say))
  const may = at(50_000)[1]; ok('let in although it may be too long: said, and no fault', may.can && may.cut && /It may need longer than 5 min\. Then it ends there, with what it has learned by then\.$/.test(may.say) && !at(30_000)[1].cut && at(50_000)[0].cut === false, may)
  const light = { ...even, cost: () => ({ ops: 1, bytes: 0 }) }; same('the server holds the numbers twice, the card once', [1_100_000, 1_250_000].map((n) => at(n, {}, today, { ...light, needs: { rows: [1, 1e7] } }).slice(1).map((p) => p.can)), [[true, true], [false, true]])
  ok('and says how much that is', /^It would need 210 MB of memory, and one run may take 200 MB\. With these settings 1,100,000 rows fit\.$/.test(at(1_250_000, {}, today, { ...light, needs: { rows: [1, 1e7] } })[1].say), at(1_250_000, {}, today, { ...light, needs: { rows: [1, 1e7] } })[1].say)
  same('a server from before decides by the steps', [at(37_000, {}, before)[1].can, at(38_000, {}, before)[1].can, ms(at(10_000, {}, before)[1]) > 0], [true, false, true]); ok('and says so', /on the server/.test(at(38_000, {}, before)[1].say) && at(38_000, {}, before)[1].fit.rows === 37_000, at(38_000, {}, before)[1].say)
  same('while nobody has answered yet the usual pace counts', [at(10_000, {}, null)[1].can, ms(at(10_000, {}, null)[1]), at(100_000, {}, null)[1].can], [true, 120_600, false]); ok('no answer, and a server that is off', at(10_000, {}, { error: { code: 'AWAY' } })[1].code === 'AWAY' && at(10_000, {}, { ...today, server: { ...today.server, on: false } })[1].code === 'NOT_AVAILABLE')
  ok('the rows decide nothing for a file in pieces', at(1e9, { from: undefined, file: {}, bytes: 1e10 }, today, { ...even, stream: {} })[1].can)

  // Is the server's own code there? Then every model is asked of both: each sample set that it can take, at its usual and its largest size
  const plan = README && join(README, '../plan.js'), load = (p) => import(pathToFileURL(p).href), { paces } = plan && existsSync(join(README, '../pace.js')) ? await load(join(README, '../pace.js')) : {}
  if (paces?.server.shown) {
    const { planFor } = await load(plan), { sets } = await load(src('ml/data/index.js')), now = { ...today, server: { ...today.server, pace: paces.server.shown() }, gpu: { ...today.gpu, pace: paces.gpu.shown() } }
    for (const slug of readdirSync(src('ml/models')).filter((s) => !s.startsWith('_') && existsSync(src(`ml/models/${s}/model.js`)))) {
      const m = (await load(src(`ml/models/${slug}/model.js`))).default, other = []; let n = 0
      if (!m.needs || !m.where?.includes('server')) continue
      for (const set of sets) for (const rows of new Set([set.rows, set.made ? Math.min(set.rowsTo, 2e7 / set.columns) : set.rows].map((r) => Math.min(Math.floor(r), m.needs.rows[1])))) for (const where of ['server', 'gpu']) {
        if (set.only || !m.where.includes(where) || rows < m.needs.rows[0] || set.columns < (m.needs.features?.[0] ?? 1) || set.columns > (m.needs.features?.[1] ?? 1e9)) continue
        const job = { slug, rows, columns: set.columns, classes: set.classes, params: {}, way: m.ways?.[0]?.id, from: { set: set.id } }, page = it.placeFor(where, job, m, now), what = { kind: 'set', rows, columns: set.columns, classes: set.classes }
        const there = await planFor({ model: slug, where, way: job.way, params: {}, look: false }, { kind: 'known', what }, { on: true }).catch((e) => e); n++
        if (page.can === there instanceof Error || (page.can && there.ops && Math.abs(page.need.ms / paces[where].guess(slug, there.ops) - 1) > 0.1) || (!page.can && (page.code !== there.code || (page.fit?.rows ?? 0) !== there.more.data.rows))) other.push(`${where}, ${set.id} with ${rows} rows: ${page.say ?? page.need.ms} instead of ${there.message ?? paces[where].guess(slug, there.ops)}`)
      }
      ok(`${slug}: page and server say the same`, !other.length, `${other.length} of ${n}, ${other[0]}`)
    }
  } else console.log('The code of the server is not there, so its answers are not compared.')
}

/* ── Sizes and times ── */
same('sizes', [0, 2048, 242 * 1048576, 3.8 * 1073741824].map(it.size), ['0 bytes', '2 KB', '242 MB', '3.8 GB'])
same('times', [400, 24_000, 180_000, 7_800_000].map(it.time), ['0.4 s', '24 s', '3 min', '2 h 10 min'])
same('estimates', [200, 4200, 21_000, 68_000, 170_000].map(it.about), ['under 1 s', 'about 4 s', 'about 20 s', 'about 1 min', 'about 3 min'])
same('many', [1333, 1.24e6, 4.8e7].map(it.many), ['1,333', '1.2 million', '48 million'])
ok('a moment ago', it.when(Date.now() - 2000) === 'a moment ago')

/* ── The one score in the list of saved work ── */
same('a score that everybody knows', it.scoreOf({ scores: { test: { accuracy: 0.955 } } }), { key: 'accuracy', label: 'Accuracy', text: '95.5%' })
ok('one of the model alone waits for its name', it.scoreOf({ scores: { test: { noise: 0.25 } } }).label === null); same('and is written as the model says', it.scoreOf({ scores: { test: { noise: 0.25 } } }, { noise: { label: 'Rows in no group', better: 'down', form: 'percent' } }), { key: 'noise', label: 'Rows in no group', text: '25%' })
same('a name that is missing is made of words', it.scoreOf({ scores: { train: { meanSurprise: -1.234 } } }, {}), { key: 'meanSurprise', label: 'Mean surprise', text: '−1.23' }); ok('no scores, no number', it.scoreOf({ scores: null }) === null && it.scoreOf({ scores: { test: { a: null } } }) === null)

/* ── A file that is more than one day allows: refused at the order, nothing rests ── */
{ const at = (data) => it.wordsFor({ code: 'PIECES_USED', message: 'm', data }).say; ok('a refused order says how much it is, and not that a run rests', /would send 6\.1 GB, and 4(\.0)? GB are left/.test(at({ bytes: 6573497280, left: 4294967296 })) && !/rests/.test(at({ bytes: 6573497280, left: 4294967296 })), at({ bytes: 6573497280, left: 4294967296 })); ok('in the middle of a run it rests', /The run rests/.test(at(null))) }

/* ── Requests ── */
const turn = (...list) => { asked.length = 0; let i = 0; answer = () => list[Math.min(i++, list.length - 1)] }
turn({ json: { data: { runs: 1 } } }); same('an answer', await it.getStatus(), { runs: 1 }); ok('the key travels in the header only', asked[0].headers['x-client-key']?.length >= 24 && !asked[0].url.includes(asked[0].headers['x-client-key']))
for (const [status, body, c] of [[429, { code: 'TIME_USED', message: 'm', retryAfterMs: 5000 }, 'TIME_USED'], [413, null, 'TOO_LARGE'], [500, null, 'SERVER'], [418, null, 'UNKNOWN']]) { turn({ status, ...(body ? { json: body } : { text: '<html>' }) }); let e; try { await it.getRun('a') } catch (x) { e = x } ok(`${status} is ${c}`, e?.code === c && (!body || e.retryAfterMs === 5000), e?.code) }
turn({ status: 502, text: '' }, { status: 502, text: '' }, { json: { data: { run: { id: 'r' } } } }); ok('a server that starts is asked again', (await it.newRun({ run: { request: 'q', data: { x: [123.456] } } })).id === 'r' && asked.length === 3)
ok('every time with the same order', new Set(asked.map((a) => JSON.parse(a.body).request)).size === 1); ok('rows are never in an address', asked.every((a) => !/123/.test(a.url)))
turn({ status: 503, json: { code: 'QUEUE_FULL', message: 'm' } }); ok('a refusal is not asked again', await code(() => it.newRun({ run: {} })) === 'QUEUE_FULL' && asked.length === 1)
turn({ status: 404, json: { code: 'NOT_FOUND', message: 'm' } }); ok('what is gone counts as deleted', (await it.deleteRun('x')).deleted)
turn({ drop: true }); ok('no answer', await code(() => it.stopRun('x')) === 'AWAY' && asked.length === 3); online(false); ok('no connection', await code(() => it.pauseRun('x')) === 'OFFLINE'); online(true)
turn({ json: { data: { taken: true } } }); await it.putPiece('run', 0, 7, new Uint8Array(9), { gzip: true, check: 'abcd1234' }); ok('a piece', asked[0].url.endsWith('/runs/run/pieces/0/7') && asked[0].headers['x-piece-sum'] === 'abcd1234' && asked[0].headers['content-encoding'] === 'gzip' && asked[0].headers['content-length'] === '9')
ok('an order number has 22 characters, each time others', /^[\w-]{22}$/.test(it.orderId()) && it.orderId() !== it.orderId())
ok('pauses grow, and never exactly alike', it.pauseOf(5) > it.pauseOf(0) && it.pauseOf(30) <= 20_000 && it.pauseOf(3) !== it.pauseOf(3))

/* ── Following ── */
const say = (seq, type, more = {}) => `data: ${JSON.stringify({ ...(seq ? { seq } : {}), type, ...more })}\n\n`
const follow = (list, stop = Infinity) => new Promise((go) => {
  asked.length = 0
  const got = [], links = []; let n = 0
  answer = () => list[Math.min(n++, list.length - 1)]
  const end = (how) => { run.stop(); go({ got, links, how, urls: asked.map((a) => a.url) }) }
  const run = it.followRun('abc', { onEvent: (e) => { got.push(e); if (['run.done', 'run.failed', 'run.stopped'].includes(e.type) || got.length >= stop) end('over') }, onLink: (l) => links.push(l), onGone: (e) => end(e.code) })
})
const whole = say(1, 'run.queued', { position: 2 }) + say(0, 'run.place', { position: 1 }) + say(2, 'run.started') + say(3, 'run.progress', { say: 'größer' }) + say(4, 'run.done')
const bytes = Buffer.from(whole), bits = []; for (let i = 0; i < bytes.length; i += 23) bits.push(bytes.subarray(i, i + 23))
const cut = await follow([{ stream: bits }]); ok('events come whole out of torn pieces', cut.got.map((e) => e.type).join() === 'run.queued,run.place,run.started,run.progress,run.done' && cut.got[3].say === 'größer', cut.got)
const twice = await follow([{ stream: [say(1, 'run.started'), say(2, 'run.progress')] }, { stream: [say(2, 'run.progress'), say(3, 'run.done')] }]); ok('after a drop it goes on, nothing twice', twice.got.map((e) => e.seq).join() === '1,2,3' && /after=2$/.test(twice.urls[1]), twice)
const gone = await follow([{ status: 404, json: { code: 'NOT_FOUND', message: 'm' } }]); ok('a run that is gone ends it', gone.how === 'NOT_FOUND' && gone.urls.length === 1)
const back = await follow([{ status: 502, text: '' }, { status: 502, text: '' }, { stream: [say(1, 'run.done')] }]); ok('a server that restarts does not', back.how === 'over' && back.links.includes('lost'), back)
{ const from = Date.now(), full = await follow([{ status: 503, json: { code: 'BUSY', message: 'm', retryAfterMs: 900 } }, { stream: [say(1, 'run.done')] }]); ok('when all streams are taken it says so, and comes back when it was told to', full.how === 'over' && full.links.join() === 'full,open' && full.urls.length === 2 && Date.now() - from >= 900, [full.links, full.urls.length, Date.now() - from]) }
same('a turn is promised only over a line that stands', [['open', 1000], ['open', 60_000], ['open', null], ['full', 1000], ['full', 60_000], ['lost', 1000]].map(([link, left]) => /^Your turn comes|not known yet/.test(it.turnIn(left, link)) && it.turnIn(left, link) !== it.LINK[link]), [true, true, true, false, false, false]); same('without one the page says that it tries again', it.turnIn(1000, 'full'), it.LINK.full)
ok('what is said meanwhile promises nothing about the run', ['lost', 'full'].every((l) => /This page tries again by itself\.$/.test(it.LINK[l]) && !/run goes on|[—–]/.test(it.LINK[l])))

/* ── Sending the pieces of a file: the reader and the line are played ── */
globalThis.playedReader = () => ({ result: Promise.resolve({ file: { rows: 600 }, whole: 6000 }), ask: async ({ pass, part }) => ({ piece: { bytes: new Uint8Array(1000), gzip: true, check: `${pass}${part}`, rows: 100, size: 1000 } }), drop() {}, pause() {}, resume() {}, stop() {} })
const sender = await build({ entryPoints: [src('ml/data/send.js')], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', plugins: [{ name: 'played', setup(b) { b.onLoad({ filter: /pieces-client\.js$/ }, () => ({ contents: 'export const handle = (...all) => globalThis.playedReader(...all)' })) } }] })
const { sendRun } = await import(`data:text/javascript;base64,${Buffer.from(sender.outputFiles[0].text).toString('base64')}`)
const real = performance.now.bind(performance), rest = (ms) => new Promise((go) => { setTimeout(go, ms) }); let skew = 0; performance.now = () => real() + skew
const feedOf = (want, pass = 0, part = 0) => ({ pass, part, parts: 6, passes: 2, want }), six = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]], no = (c, more) => Object.assign(new Error(c), { code: c, ...more })
const play = (put) => { const line = { puts: [], errors: [], now: 0, most: 0, reports: [] }; line.run = sendRun({ runId: 'r', from: {}, put: async (id, pass, n, bytes, how) => { line.puts.push(`${pass}/${n}`); line.now++; line.most = Math.max(line.most, line.now); try { return await put(`${pass}/${n}`, how, line) } finally { line.now-- } } }, { onReport: (r) => line.reports.push(r), onError: (e) => line.errors.push(e) }); return line }
const hangs = (key, { signal }) => new Promise((go, not) => { signal.addEventListener('abort', () => not(no('AWAY'))) })
{ const l = play(async () => { await rest(5) }); l.run.want(feedOf(six)); await rest(160); ok('each piece is sent once, in order', l.puts.join() === six.map((p) => p.join('/')).join(), l.puts); ok('at most four at a time', l.most > 1 && l.most <= 4, l.most)
  l.run.learned([[0, 0], [0, 1], [0, 2]]); await rest(130); ok('the report counts what was learned', l.reports.at(-1).piece === 3 && l.reports.at(-1).rows === 300 && l.reports.at(-1).passes === 2, l.reports.at(-1)); l.run.stop(true); ok('and is full at the end', l.reports.at(-1).phase === 'done' && l.reports.at(-1).piece === 6 && l.reports.at(-1).pass === 1, l.reports.at(-1)) }
{ const l = play(async () => {}), left = () => l.reports.at(-1).msLeft; l.run.want(feedOf(six)); await rest(160); const waits = left(); skew += 60_000; l.run.learned([[0, 0]]); await rest(160); const first = left(); skew += 2000; l.run.learned([[0, 1]]); await rest(160)
  ok('the wait before the first piece is no work: no time is said before the second one, and then that of the pieces', waits === null && first === null && left() > 20_000 && left() < 100_000, [waits, first, left()])
  l.run.want(feedOf(six)); await rest(160); const anew = [left()]; skew += 60_000; l.run.learned([[0, 0]]); await rest(160); anew.push(left()); skew += 2000; l.run.learned([[0, 1]]); await rest(160); ok('nor is it when the run begins anew', anew.every((x) => x === null) && left() > 20_000 && left() < 100_000, [anew, left()]); l.run.stop() }
{ let n = 0; const l = play(async () => { if (n++ < 2) throw no('SUM') }); l.run.want(feedOf([[0, 0]])); await rest(60); ok('a damaged piece is sent again', l.puts.length === 3 && !l.errors.length, l.puts); l.run.stop() }
{ const l = play(async () => { throw no('SUM') }); l.run.want(feedOf([[0, 0]])); await rest(60); ok('but not for ever', l.puts.length === 4 && l.errors[0]?.code === 'SUM', l.puts) }
{ const l = play(async (key) => { if (key === '0/0') throw no('NOT_WANTED', { data: { feed: feedOf([[1, 2]], 1, 2) } }) }); l.run.want(feedOf([[0, 0]])); await rest(120); ok('after a refusal it waits', l.puts.join() === '0/0', l.puts); await rest(480); ok('and then sends the newest wish', l.puts.join() === '0/0,1/2' && !l.errors.length, l.puts); l.run.stop() }
{ const l = play(async (key) => { if (key === '0/0') throw no('NOT_WANTED', { retryAfterMs: 60_000, data: { feed: feedOf([]) } }) }); l.run.want(feedOf([[0, 0]])); await rest(60); ok('no wish, no piece', l.puts.length === 1); l.run.want(feedOf([[0, 1]])); await rest(40); ok('a new wish counts before the time that was named', l.puts.join() === '0/0,0/1', l.puts); l.run.stop() }
{ let n = 0; const l = play(async () => { if (!n++) throw no('BUSY', { status: 503, retryAfterMs: 400 }) }); l.run.want(feedOf([[0, 0]])); await rest(200); l.run.want(feedOf([[0, 0], [0, 1]])); await rest(150); ok('a server that is busy is left alone for the time it names', l.puts.length === 1, l.puts); await rest(800); ok('and asked again after it', l.puts.length === 3, l.puts); l.run.stop() }
{ const l = play(async () => { throw no('OVER', { status: 410 }) }); l.run.want(feedOf(six)); await rest(60); ok('a run that is over ends it without a word', l.puts.length === 1 && !l.errors.length) }
{ const l = play(async () => { throw no('UNFIT') }); l.run.want(feedOf(six)); await rest(60); ok('a file that does not fit is said', l.errors.length === 1 && l.errors[0].code === 'UNFIT' && l.puts.length === 1) }
{ const l = play(hangs); l.run.want(feedOf(six)); await rest(40); skew += 16_000; l.run.pause('late'); await rest(20); const [e] = l.errors; ok('a line on which nothing arrives is named at once', e?.code === 'TOO_SLOW' && e.data.bytes === 1000 && e.data.ms > 15_000 && l.errors.length === 1 && l.now === 0, l.errors); ok('with a sentence that is true', /1,?000 bytes|1 KB/.test(it.WORDS.TOO_SLOW.say({ data: e.data })) && /after 16 seconds/.test(it.WORDS.TOO_SLOW.say({ data: e.data })), it.WORDS.TOO_SLOW.say({ data: e.data })) }
{ const l = play((key, how, line) => (line.puts.length > 1 ? hangs(key, how) : null)); l.run.want(feedOf(six)); await rest(40); skew += 16_000; l.run.pause('late'); await rest(20); ok('a run that has learned something rests instead', !l.errors.length && l.now === 0, l.errors)
  const n = l.puts.length; await rest(80); ok('and sends nothing while it rests', l.puts.length === n); l.run.want(feedOf(six.slice(1), 0, 1)); ok('not even for a new wish', l.puts.length === n); l.run.resume(); await rest(40); ok('then it goes on with the piece that was given up', l.puts.length > n && l.puts[n] === l.puts[1], l.puts); l.run.stop() }
{ const l = play(hangs); l.run.want(feedOf(six)); await rest(40); skew += 16_000; l.run.pause(); await rest(20); ok('a pause of the visitor is no fault of the line', !l.errors.length && l.now === 0); l.run.stop() }
performance.now = real

/* ── The place in a run ── */
{
  const engine = { name: 'engine', setup(b) { b.onResolve({ filter: /engine\.js$|redesign.motion$/ }, () => ({ path: 'engine', namespace: 'fake' })); b.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({ contents: 'export const startRun = (job, ears) => { globalThis.ears = ears; return { stop() {}, end() {} } }; export const findRun = null, still = () => false' })) } }
  const made = await build({ stdin: { contents: `export { Training } from ${JSON.stringify(src('ml/ui/run/training.js'))}`, resolveDir: root }, bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'], define: { 'import.meta.env': '{}', 'import.meta.glob': 'noFiles' }, plugins: [engine] })
  let next = null; globalThis.requestAnimationFrame = (f) => { next = f; return 1 }; globalThis.cancelAnimationFrame = () => { next = null }
  const { Training } = await import(`data:text/javascript;base64,${Buffer.from(made.outputFiles[0].text.replaceAll(/from ?"react"/g, `from ${JSON.stringify(import.meta.resolve('react'))}`)).toString('base64')}`)
  let time = performance.now()
  const t = new Training(), ticks = (n, gap = 900) => { for (let i = 0; i < n && next; i++) { const f = next; next = null; f(time += gap) } }
  t.start({}); t.setSeen(true); ticks(3)
  same('before the first step the run stands at its beginning', [t.at, t.playing], [0, true])
  globalThis.ears.onFrames([{ step: 0, of: 40 }, { step: 1 }, { step: 2 }])
  same('the first steps begin there', [t.at, t.count], [0, 3]); ticks(1, 1000); ok('and it plays on by itself', t.at > 0, t.at)
  ticks(6); t.stop(); ticks(6); globalThis.ears.onFrames([{ step: 3 }, { step: 4 }]); globalThis.ears.onDone({ stopped: 'user' }); ticks(8)
  same('after a stop it plays to the last step that was still on its way, and ends', [t.at, t.count, t.playing, t.state], [4, 5, false, 'stopped'])
}

server.closeAllConnections(); server.close()
console.log(`${bad ? `${bad} red, ` : ''}${good} checks are green${README ? '' : ' (without the contract of the server: its codes as they were on 1 Jan 2027)'}`)
process.exit(bad ? 1 : 0)
