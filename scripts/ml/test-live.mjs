// The live state of the places, the log of a run and the place that picks itself, without a browser and without a server of
// ours: node scripts/ml/test-live.mjs
//   The clock of the page runs ten times as quick in here, so a minute of listening takes six seconds. Quicker than that, a
//   busy computer can't keep up, and the page is right to lose patience with it. ML_QUICK=40 on an idle one.
//   ML_README=<path>   the contract of the server, for the check that no fact of its log is without words
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../..', import.meta.url)), src = (p) => join(root, 'src', p), QUICK = Number(process.env.ML_QUICK) || 10
let good = 0, bad = 0
const ok = (what, yes, more = '') => { if (yes) good += 1; else { bad += 1; console.log(`RED  ${what}${more === '' ? '' : `: ${typeof more === 'string' ? more : JSON.stringify(more)}`}`) } }
const same = (what, a, b) => ok(what, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`)
const pass = (ms) => new Promise((go) => { setTimeout(go, ms / QUICK) }) // ms of the page
const comes = async (act, ms = 3000) => { const end = Date.now() + ms; while (!act() && Date.now() < end) await new Promise((go) => { setTimeout(go, 5) }) } // what has to happen gets ms of this PC, however busy it is

/* ── A server that does what it is told ── */
const PLACES = { server: { on: true, running: 0, slots: 2, waiting: 0, estimateMs: 0 }, gpu: { on: true, running: 0, slots: 1, waiting: 0, estimateMs: 0, temperature: 40 }, you: { runsLeft: 50, waiting: 0 }, limits: { rows: 1 } }
let calls = {}, open = new Set(), how = {}
const reset = (next = {}) => { calls = {}; how = next; for (const s of open) s.end(); open.clear() }
const event = (type, fields) => `event: ${type}\ndata: ${JSON.stringify({ type, ...fields })}\n\n`
const tellAll = (type, fields) => { for (const s of open) s.write(event(type, fields)) }
const server = createServer(async (req, res) => {
  const parts = []; for await (const p of req) parts.push(p)
  const path = req.url.replace('/api/ml', ''), one = `${req.method} ${path.split('?')[0]}`, body = Buffer.concat(parts)
  calls[one] = (calls[one] ?? 0) + 1
  const json = (status, v) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)) }
  const more = how.answer?.(one, body, calls[one])
  if (more) return json(more.status ?? 200, more.status >= 400 ? more.json : { data: more.json })
  if (how.away) { req.socket.destroy(); return undefined }
  if (one === 'GET /status') { if (how.slow) await new Promise((go) => { setTimeout(go, how.slow / QUICK) }); return json(200, { data: PLACES }) }
  if (one === 'GET /live' && !['none', 'full', 'busy'].includes(how.live)) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.flushHeaders(); open.add(res); res.on('close', () => open.delete(res))
    if (how.live !== 'mute') res.write(event('live.status', PLACES) + (how.own ?? []).map((run) => event('live.run', { run })).join(''))
    return undefined
  }
  if (one === 'GET /live' && how.live === 'busy') return json(503, { code: 'BUSY', message: 'Too many people are watching right now.', retryAfterMs: how.wait ?? 30_000 })
  if (how.events && /\/events$/.test(one)) { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.write(how.events.map((e) => event(...e)).join('')); open.add(res); res.on('close', () => open.delete(res)); return undefined }
  if (how.live === 'full') return json(429, { code: 'RATE_MINUTE', message: 'Too many.', retryAfterMs: 5000 })
  return json(404, { code: 'NOT_FOUND', message: 'There is nothing here.' })
})
await new Promise((go) => { server.listen(0, '127.0.0.1', go) })

/* ── The code of the page, as one piece, with a quick clock ── */
const tab = { hidden: false, ears: {}, addEventListener(k, f) { (this.ears[k] ??= new Set()).add(f) }, removeEventListener(k, f) { this.ears[k]?.delete(f) }, hide(yes) { this.hidden = yes; this.ears.visibilitychange?.forEach((f) => f()) } }
globalThis.document = tab; globalThis.window = globalThis
const winEars = {}
globalThis.addEventListener = (k, f) => (winEars[k] ??= new Set()).add(f); globalThis.removeEventListener = (k, f) => winEars[k]?.delete(f)
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true })
const line = (yes) => { Object.defineProperty(globalThis, 'navigator', { value: { onLine: yes }, configurable: true }); winEars[yes ? 'online' : 'offline']?.forEach((f) => f()) }
line(true); globalThis.noFiles = () => ({})
const bundle = async (paths, clock = '', more = {}) => {
  const made = await build({
    stdin: { contents: paths.map((p) => `export * from ${JSON.stringify(src(p))}`).join('\n'), resolveDir: root },
    bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'], loader: { '.css': 'empty', '.png': 'empty' }, ...more,
    define: { 'import.meta.env': JSON.stringify({ VITE_BE_URL: `http://127.0.0.1:${server.address().port}` }), 'import.meta.glob': 'noFiles' },
    banner: { js: `import { createRequire as __r } from 'node:module'; const require = __r(${JSON.stringify(join(root, 'package.json'))});${clock}` },
  })
  return import(`data:text/javascript;base64,${Buffer.from(made.outputFiles[0].text.replaceAll(/from "(react[\w/-]*)"/g, (_, name) => `from ${JSON.stringify(import.meta.resolve(name))}`)).toString('base64')}`)
}
const CLOCK = `const setTimeout = (f, ms, ...a) => globalThis.setTimeout(f, ms / ${QUICK}, ...a); const Date = class extends globalThis.Date { static now() { return ${Date.now()} + (globalThis.Date.now() - ${Date.now()}) * ${QUICK} } };`
const it = await bundle(['api/ml.js', 'lib/player/card.js', 'ml/ui/flow/status.js', 'ml/ui/run/remote.js', 'ml/ui/run/engine.js'], CLOCK)
const plain = await bundle(['ml/ui/run/facts.js', 'ml/ui/run/waits.js', 'ml/ui/flow/log.js', 'ml/ui/flow/words.js', 'ml/ui/flow/need.js', 'ml/ui/flow/auto.js'])

/* ── One stream for a tab, and nothing is asked again and again ── */
{
  same('what changed is laid over what was known', it.laidOver({ server: { on: true, waiting: 2 }, gpu: { on: false }, limits: 1 }, { type: 'live.status', server: { waiting: 3 } }), { server: { on: true, waiting: 3 }, gpu: { on: false }, limits: 1 })
  reset({ own: [{ id: 'a', status: 'queued' }] })
  const heard = [], looks = []
  const stops = [it.followStatus(() => looks.push(it.statusNow())), it.followStatus(() => {}), it.followStatus(() => {}), it.followRuns((news) => heard.push(news))]
  await comes(() => heard.length > 1 && it.statusNow().server)
  same('five parts of a page open one stream', calls, { 'GET /live': 1 }); same('the whole state comes with it', [it.statusNow().server.slots, it.statusNow().limits.rows], [2, 1])
  same('a run that goes on is told after the opening', heard, [{ again: true }, { run: { id: 'a', status: 'queued' } }])
  for (let i = 0; i < 12; i++) { tellAll('live.status', { server: { waiting: i } }); await pass(5000) }
  same('a minute of listening asks for nothing more', calls, { 'GET /live': 1 }); same('each change arrived, and the rest stayed', [it.statusNow().server.waiting, it.statusNow().server.slots, it.statusNow().gpu.temperature, looks.length], [11, 2, 40, 13])
  tellAll('live.run', { run: { id: 'a', status: 'running' } }); tellAll('live.run', { id: 'a', gone: true }); await comes(() => heard.length > 3)
  same('runs are told one by one, and when they are deleted', heard.slice(2), [{ run: { id: 'a', status: 'running' } }, { id: 'a', gone: true }])
  tellAll('live.status', { server: { slots: 1, running: 1 } }); await comes(() => it.statusNow().server.slots === 1); const one = plain.atOnce(it.statusNow(), 'server'); tellAll('live.status', { server: { slots: 2 } }); await comes(() => it.statusNow().server.slots === 2)
  same('how many run at once changes as soon as the server says another number', [one, plain.atOnce(it.statusNow(), 'server')], ['Right now one run at a time works on the server.', 'Up to 2 runs work at the same time on the server.'])

  tab.hide(true); await pass(2000); same('a tab that is out of view for a moment keeps it', open.size, 1); await comes(() => !open.size); same('then it lets go', open.size, 0); await pass(60_000); same('and is silent', calls, { 'GET /live': 1 })
  tab.hide(false); await comes(() => open.size); await pass(1000); same('back in view it opens again, with one question', [open.size, calls], [1, { 'GET /live': 2 }])
  it.set({ ...it.who(), kind: 'player', id: 'p1' }); await comes(() => calls['GET /live'] === 3 && open.size === 1); same('somebody else has other runs: the stream is opened anew', [open.size, calls['GET /live']], [1, 3])
  for (const s of open) s.end(); await comes(() => calls['GET /live'] === 4 && open.size === 1); same('a stream that ends comes back', [open.size, calls], [1, { 'GET /live': 4 }])
  for (const stop of stops) stop(); await comes(() => !open.size); same('nobody looks: it is closed', open.size, 0); await pass(30_000); same('and nothing is asked', calls, { 'GET /live': 4 })
  ok('no ear stays behind', !tab.ears.visibilitychange?.size && !winEars.online?.size && !winEars.offline?.size)
}
/** What a page that looks for so long asks of a server like this. */
const look = async (kind, ms) => { reset(kind); const seen = [], stop = it.followStatus(() => seen.push(it.statusNow())); await pass(ms); const got = { calls: { ...calls }, seen, now: it.statusNow() }; stop(); await pass(3000); return got }
{
  const old = await look({ live: 'none' }, 60_000); ok('a server of before is asked every 12 seconds, as it was', old.calls['GET /live'] === 1 && old.calls['GET /status'] >= 4 && old.calls['GET /status'] <= 6 && old.now.server.on, old.calls)
  await pass(300_000)
  const full = await look({ live: 'full' }, 50_000); ok('too many streams: it asks for a minute instead, and then tries again', full.calls['GET /live'] === 1 && full.calls['GET /status'] >= 3 && full.now.server.on, full.calls)
  await pass(60_000)
  reset({ live: 'busy' }); const saw = [], said = [], ends = [it.followStatus(() => saw.push(it.statusNow())), it.followRuns((news) => said.push(news))]; await pass(20_000)
  ok('all streams are taken: it waits as long as the server says and asks meanwhile', calls['GET /live'] === 1 && calls['GET /status'] >= 1 && calls['GET /status'] <= 3 && it.statusNow().server.on && said.every((n) => n.again), calls)
  how = {}; await comes(() => open.size, 20_000); await pass(1000); const back = { ...calls }; same('then it has one, with one question', [open.size, back['GET /live']], [1, 2]); await pass(40_000); same('and asks no more', calls, back)
  how = { live: 'busy' }; for (const s of open) s.end(); await comes(() => calls['GET /live'] === 3); await pass(15_000); ok('a stream that the server ends for somebody else is not missed by anybody', calls['GET /live'] === 3 && calls['GET /status'] > back['GET /status'] && !saw.some((s) => s?.error), [calls, saw.filter((s) => s?.error).length])
  for (const end of ends) end(); how = {}; await pass(40_000)
  reset({ live: 'busy', wait: 21_000, slow: 6000 }); const over = it.followStatus(() => {}); await comes(() => calls['GET /status'] === 2, 20_000); how.live = undefined; await comes(() => open.size, 30_000); ok('a state that is answered while the wait runs out does not cost the stream', open.size === 1 && calls['GET /status'] <= 4, calls); over(); await pass(3000)
  const mute = await look({ live: 'mute' }, 60_000); ok('a line that holds the stream back is noticed', mute.calls['GET /live'] === 1 && mute.calls['GET /status'] >= 3 && mute.now.server.on, mute.calls)
  await pass(300_000)
  const away = await look({ away: true }, 60_000); ok('no server: said, and asked less and less', away.now.error?.code === 'AWAY' && Object.values(away.calls).reduce((a, b) => a + b, 0) < 20, away.calls)
  reset({}); const seen = [], stop = it.followStatus(() => seen.push(it.statusNow())); await comes(() => it.statusNow().server?.on, 6000); ok('when it is back the state is back', it.statusNow().server?.on === true, it.statusNow()); seen.length = 0
  for (const s of open) s.destroy(); how = { away: true }; await pass(6000); how = {}; await comes(() => open.size === 1); await pass(1000); ok('a server that is restarted within seconds is not called away', !seen.some((s) => s.error) && open.size === 1, seen.filter((s) => s.error).length)
  how = { away: true }; for (const s of open) s.destroy(); await comes(() => it.statusNow().error, 6000); ok('one that stays away is', it.statusNow().error?.code === 'AWAY'); how = {}; await pass(60_000)
  how = { away: true }; for (const s of open) s.destroy(); line(false); await comes(() => it.statusNow().error?.code === 'OFFLINE'); ok('no connection is said at once', it.statusNow().error?.code === 'OFFLINE', it.statusNow()); how = {}; line(true); await comes(() => it.statusNow().server?.on); ok('and the state is back with it', it.statusNow().server?.on === true); stop(); await pass(2000)
}

/* ── Waiting for the file ── */
{
  const part = (state, bytes = 0, pass = 0) => ({ phase: 'train', pass, piece: 3, bytes, bytesAll: 1e9, piecesNow: [{ pass, number: 4, state: 'sending' }, { pass, number: 3, state }] })
  /** `mb` of the file arrive in a second, and the next part is on its way for `away` ms of it. → the seconds at which it was said, and no more */
  const line = (away, mb, seconds, waits = plain.makeWaits(), from = 0, before = 0) => { const turns = []; let was = before > 0; for (let s = from; s < from + seconds; s++) for (const [at, state] of [[0, 'sending'], [away, 'released']]) { const now = waits(part(state, before + (s - from) * mb * 1e6), s * 1000 + at); if (now !== was) { turns.push([now, s]); was = now } } return turns }
  same('a quick line is not called slow, although the model always waits for it', [line(990, 14, 60), line(990, 2.5, 60), line(990, 1.5, 60)], [[], [], []]); same('a line that is no slower than the model is the reason for nothing', line(500, 0.5, 60), [])
  same('a slow one is, after a quarter of a minute', line(980, 0.7, 60), [[true, 15]])
  const both = plain.makeWaits(); line(980, 0.7, 30, both); same('a bit quicker is still slow', line(980, 2, 30, both, 30, 21e6), []); const then = line(980, 8, 30, both, 60, 81e6); ok('when the file is quick again it is no more said', then.length === 1 && then[0][0] === false && then[0][1] < 75, then)
  const long = plain.makeWaits(); same('one part that takes a minute is noticed without another report', [0, 14_000, 15_000].map((at) => long(part('sending'), at)), [false, false, true])
  const rest = plain.makeWaits(); rest(part('sending'), 0); rest(null, 20_000); same('a rest is no waiting', [21_000, 35_000, 36_000].map((at) => rest(part('sending'), at)), [false, false, true])
  const ahead = plain.makeWaits(); same('parts that are there are not waited for', [0, 5000, 20_000, 40_000].map((at) => ahead(part('released'), at)), [false, false, false, false])
  const turn = plain.makeWaits(); same('a new pass does not count backwards', [[0, 900e6, 0], [8000, 990e6, 0], [16_000, 80e6, 1]].map(([at, bytes, pass]) => turn(part('sending', bytes, pass), at)), [false, false, false])
  ok('what is said blames nobody', plain.WAITS === 'Your file is going out slowly right now, so the model waits for its next parts. The training goes on by itself.')
}

/* ── The order ── */
const order = async (job, answer, ms = 3000) => {
  reset({ answer }); const got = { remote: {}, errors: [], log: [] }, run = it.startRemote({ slug: 'k-means', params: {}, seed: 1, where: 'server', from: { set: 'moons', rows: 200 }, ...job }, { onRemote: (c) => Object.assign(got.remote, c), onError: (e) => got.errors.push(e.code), onFrames() {}, onDone() {}, onReport() {}, onClear() {}, onLog: (l) => got.log.push(...l) })
  await pass(ms); return { ...got, run }
}
const made = (where, more) => ({ json: { run: { id: 'r', where, status: 'queued', position: 2, inLine: 2, ...more } } }), sent = []
{
  const auto = await order({ auto: true }, (one, body) => { if (one === 'POST /runs') { sent.push(JSON.parse(body)); return made('gpu', { auto: true }) } if (/events/.test(one)) return { status: 404, json: { code: 'NOT_FOUND', message: 'm' } }; return null })
  same('Automatic orders where: auto, and the place comes from the server', [sent[0].where, auto.remote.where, auto.remote.auto], ['auto', 'gpu', true]); auto.run.end()
  sent.length = 0
  const old = await order({ auto: true, where: 'gpu' }, (one, body) => { if (one !== 'POST /runs') return /events/.test(one) ? { status: 404, json: { code: 'NOT_FOUND', message: 'm' } } : null; sent.push(JSON.parse(body)); return sent.length === 1 ? { status: 400, json: { code: 'VALIDATION', message: 'm', field: 'where' } } : made('gpu') })
  same('a server of before gets the place that was picked here, and the same order', [sent.map((s) => s.where), new Set(sent.map((s) => s.request)).size, old.remote.auto, old.remote.where], [['auto', 'gpu'], 1, false, 'gpu']); old.run.end()
  const other = await order({ auto: true }, (one) => (one === 'POST /runs' ? { status: 400, json: { code: 'VALIDATION', message: 'm', field: 'params' } } : null)); same('another fault in the order is told', [other.errors, calls['POST /runs']], [['VALIDATION'], 1])
  const busy = await order({}, (one, body, n) => { if (one === 'POST /runs') return n < 4 ? { status: 503, json: { code: 'BUSY', message: 'm', retryAfterMs: 3000 } } : made('server'); return /events/.test(one) ? { status: 404, json: { code: 'NOT_FOUND', message: 'm' } } : null }, 30_000); same('a server that is busy for a moment is asked again in silence', [calls['POST /runs'], busy.errors[0] ?? null, busy.remote.id], [4, 'NOT_FOUND', 'r'])
  const long = await order({}, (one) => (one === 'POST /runs' ? { status: 503, json: { code: 'BUSY', message: 'm', retryAfterMs: 9000 } } : null), 100_000); same('for up to two minutes', long.errors, []); await pass(60_000); same('then it is said', long.errors, ['BUSY'])
  const left = await order({}, (one) => (one === 'POST /runs' ? { status: 503, json: { code: 'BUSY', message: 'm', retryAfterMs: 5000 } } : null), 2000), n = calls['POST /runs']; left.run.stop(); await pass(40_000); same('whoever stops meanwhile is not ordered for any more', [calls['POST /runs'], left.errors], [n, []])
}

{
  const opened = async (run) => { reset({ answer: (one) => (one === 'GET /runs/r' ? { json: { run: { id: 'r', model: 'k-means', where: 'gpu', status: 'running', ...run } } } : null) }); const at = it.findRun('r'); await pass(500); return (await at).job }
  same('a run that is opened again knows whether its place was left to us', [(await opened({ auto: true })).auto, (await opened({ auto: false })).auto, (await opened({})).auto], [true, false, false])
}

/* ── A run that goes to the other place ── */
{
  const queued = (seq, where, why) => ['run.queued', { seq, where, why, position: 2, inLine: 2, estimateMs: 60_000 }]
  const went = await order({}, (one, body) => { if (one === 'POST /runs') { how.events = [queued(1, 'server', 'new')]; return made('server') } if (one === 'POST /runs/r/move') { sent.push(JSON.parse(body)); return made('gpu', { position: 1, inLine: 1 }) } return null })
  sent.length = 0; await comes(() => open.size && went.remote.position === 2); same('a run that waits is where it was ordered', [went.remote.where, went.remote.position], ['server', 2])
  await went.run.move('gpu'); same('after "Go to the card" it is there as soon as the server has said yes', [sent, went.remote.where, went.remote.position, went.remote.auto], [[{ where: 'gpu' }], 'gpu', 1, false])
  tellAll('run.place', { position: 1, inLine: 3, estimateMs: 9000 }); await comes(() => went.remote.inLine === 3); same('its place in the line says nothing about where', [went.remote.where, went.remote.inLine], ['gpu', 3])
  tellAll(...queued(2, 'gpu', 'moved')); tellAll('run.started', { seq: 3, attempt: 1 }); await comes(() => went.remote.status === 'running'); same('and it stays there when its turn comes', [went.remote.where, went.remote.status], ['gpu', 'running'])

  // The head of a run, drawn once with what the page knows of it.
  const fakes = { 'training.js': 'export const useRead = (t, pick) => pick(t)', ui: 'export const Button = ({ children }) => children' }
  const still = { name: 'still', setup(b) { b.onResolve({ filter: /\/run\/training\.js$|\/components\/ui$/ }, (f) => ({ path: f.path.split('/').at(-1), namespace: 'still' })); b.onLoad({ filter: /./, namespace: 'still' }, (f) => ({ contents: fakes[f.path] })) } }
  const { createElement } = await import(import.meta.resolve('react')), { renderToStaticMarkup } = await import(import.meta.resolve('react-dom/server')), { Running } = await bundle([], '', { plugins: [still], stdin: { contents: `export { default as Running } from ${JSON.stringify(src('ml/ui/studio/Running.jsx'))}`, resolveDir: root } })
  const head = (where, remote, state = 'running') => renderToStaticMarkup(createElement(Running, { run: { state, remote, count: 0, frames: [] }, job: { where, entry: { title: 'K-means' }, page: {}, data: null, task: 'clustering', rows: 333, d: 4, names: ['Length', 'Depth'], show: [0, 1] }, on: {} })).match(/<p class="ml-lead[^>]*>(.*?)<\/p>/)[1]
  same('the page says so above the run, also when it has learned', [head('server', { ...went.remote, status: 'queued', position: 2 }), head('server', { ...went.remote, loads: false }), head('server', { ...went.remote, status: 'over' }, 'done')].map((t) => t.match(/, on (.*)\.$/)?.[1]), Array(3).fill('the graphics card')); went.run.end()
  same('and a run that stays is where it was ordered', [head('server', { where: 'server', status: 'running' }), head('browser', null)].map((t) => t.match(/, (in|on) (.*)\.$/)?.[2]), ['the server', 'this browser'])

  // The sentence of the studio: where the run is while there is one, and after it what is picked.
  const shown = (picked, now = {}) => plain.placeShown({ picked, best: 'browser', ...now }), on = (ordered, at) => ({ busy: true, ordered, at })
  same('a place picked by hand, and the run has gone to the other one', [shown('server', on('server', 'server')), shown('server', on('server', went.remote.where)), shown('gpu', on('gpu', 'server'))], ['server', 'gpu', 'server'])
  same('with Automatic it has the place of the run too, also when that changes', [shown('auto', on('server', 'server')), shown('auto', on('server', 'gpu')), shown('auto', on('gpu', undefined))], ['server', 'gpu', 'gpu'])
  same('whoever picks another place while one runs sees that one', [shown('browser', on('server', 'gpu')), shown('gpu', on('server', 'server')), shown('server', on('gpu', 'gpu'))], ['browser', 'gpu', 'server'])
  same('after the run it is what was picked, or what Automatic would take', [shown('server', { ordered: 'server', at: 'gpu' }), shown('auto', { ordered: 'server', at: 'gpu' }), shown('gpu')], ['server', 'browser', 'gpu'])

  // How many are at work at once, as the server says it now.
  const says = (server, gpu) => ['server', 'gpu'].map((where) => plain.atOnce({ server, gpu }, where))
  same('the number belongs to the place where the run waits', says({ slots: 2, running: 2 }, { slots: 1, running: 1 }), ['Up to 2 runs work at the same time on the server.', 'Right now one run at a time works on the graphics card.'])
  same('a place less ends nobody: two at work are never called one', says({ slots: 1, running: 2 }, { slots: 1, running: 0 }), ['Up to 2 runs work at the same time on the server.', 'Right now one run at a time works on the graphics card.'])
  same('nothing is said that nobody knows', [...says({ slots: 0, running: 0 }, { on: true }), plain.atOnce(null, 'server'), plain.atOnce({ error: {} }, 'gpu')], [null, null, null, null])
}

/* ── The PC needs the memory of the card for something else ── */
{
  const now = { on: true, waits: 'memory' }, free = { on: true, waits: null }, why = (w, place, file, more) => plain.whyWaits({ why: w, ...more }, place, file)
  same('whoever waits there reads why, whatever had brought the run into the line', ['new', 'slice', 'late', 'resumed', 'moved'].map((w) => why(w, now, false, { auto: true })), Array(5).fill('Your training waits: the PC needs its memory for something else right now.'))
  same('a run that had begun begins again, and one with a file goes on', [why('room', now, false), why('room', free, false), why('room', now, true)], [plain.QUEUED.room, plain.QUEUED.room, plain.ROOM_FILE]); ok('and both say which', /begins again from the start\.$/.test(plain.QUEUED.room) && /goes on from what it has kept\.$/.test(plain.ROOM_FILE), [plain.QUEUED.room, plain.ROOM_FILE])
  same('without that it is as it was, also with a server of before', [why('new', free), why('busy', { on: true }), why('moved', undefined, false, { auto: true }), why('moved', undefined, false, { auto: false }), why('notKnown', null)], [null, plain.QUEUED.busy, plain.MOVED, null, null])
  ok('the log takes nobody else for the reason', !/somebody else/.test(plain.sayFact({ what: 'gave', why: 'room' })))

  // A run without a file: what was drawn goes when it begins anew, not before. One with a file keeps it.
  for (const goesOn of [false, true]) {
    let frames = 0, cleared = 0, remote = {}; reset({ answer: (one) => (one === 'POST /runs' ? made('gpu') : null), events: [['run.queued', { seq: 1, where: 'gpu', why: 'new', position: 1, inLine: 1, estimateMs: null }], ['run.started', { seq: 2, attempt: 1 }], ...[1, 2].map((step) => ['run.progress', { seq: 2 + step, step, of: 9, frames: [{ phase: 'step', step, values: { loss: 1 / step } }], ms: 10 + 3000 * (step - 1) }])] })
    const run = it.startRemote({ slug: 'k-means', params: {}, seed: 1, where: 'gpu', from: { set: 'moons', rows: 200 } }, { onRemote: (c) => Object.assign(remote, c), onError() {}, onFrames: (l) => { frames += l.length }, onDone() {}, onReport() {}, onClear: () => { cleared++ }, onLog() {} })
    await comes(() => frames === 2); const had = remote.left; tellAll('run.queued', { seq: 5, where: 'gpu', why: 'room', position: 1, inLine: 1, estimateMs: null }); await comes(() => remote.why === 'room'); const waits = [frames, cleared, remote.status, remote.estimateMs]
    tellAll('run.started', { seq: 6, attempt: 2, goesOn }); await comes(() => remote.status === 'running'); same(goesOn ? 'with a file what was drawn stays' : 'without a file the curve begins anew, and the rows are loaded again', [waits, cleared, remote.why, remote.loads, had, remote.left], [[2, 0, 'queued', null], goesOn ? 0 : 1, null, !goesOn, 21_000, null]); run.end()
  }
}

/* ── The facts of a run in this browser ── */
const lines = (act, more = {}) => { const out = []; let now = 1000; const facts = plain.makeFacts((l) => out.push(...l), { clock: () => now, ...more }); act(facts, (ms) => { now += ms }); return out }, what = (list) => list.map((l) => l.what).join()
{
  const frame = (step, phase = 'train') => ({ phase, step, of: 1000, values: { loss: 1 / (step + 1) } })
  const quick = lines((f, on) => { f.begin({ X: new Float64Array(20), y: new Float64Array(10), n: 10, d: 2 }); for (let i = 1; i <= 1000; i++) { f.frames([frame(i)]); on(4) } f.done({ ms: 4000, n: { test: 3 } }) }, { auto: true })
  ok('a thousand quick steps are a handful of lines', quick.length < 12 && quick.filter((l) => l.what === 'round').length === 5, what(quick)); same('from the first to the last', [quick[3].step, quick.at(-3).step, quick.at(-3).loss.toFixed(6)], [1, 1000, '0.000999'])
  same('and around them: order, data, phase, test, end', what(quick.filter((l) => l.what !== 'round')), 'ordered,loaded,phase,test,end'); same('the data as numbers only', quick[1], { at: 1000, what: 'loaded', rows: 10, columns: 2, bytes: 240 })
  ok('the time never goes back', quick.every((l, i) => !i || l.at >= quick[i - 1].at)); ok('nothing is said after the end', lines((f) => { f.begin(); f.stopped(); f.frames([frame(1)]); f.failed({ code: 'MEMORY' }) }).at(-1).status === 'stopped')
  const r = (pass, piece, more) => ({ phase: 'train', pass, passes: 2, piece, pieces: 10, rows: piece * 100, rowsAll: 1000, bytes: piece * 1e4, bytesAll: 1e5, memory: 5e6, rowsPerSecond: 900, ...more })
  const file = lines((f, on) => { f.begin(); f.looked(1000, 4, 1e5); for (let p = 0; p < 2; p++) for (let i = p ? 0 : 0; i <= 10; i++) { f.report(r(p, i)); on(300) } f.report({ phase: 'done', pass: 2, passes: 2 }); f.done({ ms: 6600, scored: { test: 200 } }) }), parts = file.filter((l) => l.what === 'piece')
  same('every part of a file is counted once, whatever is told together', [0, 1].map((p) => parts.filter((l) => l.pass === p + 1).reduce((a, l) => [a[0] + l.count, a[1] + l.rows, a[2] + l.bytes], [0, 0, 0])), [[10, 1000, 1e5], [10, 1000, 1e5]])
  ok('the use of this computer every five seconds', file.filter((l) => l.what === 'use').length === 1, what(file))
  const late = lines((f, on) => { f.report(r(0, 1)); on(300); f.report(r(0, 2)); on(100); f.report(r(0, 3)); on(200); f.frames([{ phase: 'train', step: 1, of: 4, values: { loss: 1 } }]); on(100); f.stopped() }, { resumed: true }); ok('what waited and is told late does not turn the time back', late.every((l, i) => !i || l.at >= late[i - 1].at) && late.at(-2).what === 'piece', late)
  const order = lines((f, on) => { f.begin(); for (let i = 1; i <= 4; i++) { f.report(r(0, i)); f.frames([{ phase: 'step', step: i, of: 4, values: { loss: 1 / i } }]); on(100) } f.report({ phase: 'score', pass: 2, passes: 2, piece: 1, pieces: 10 }); f.done({ ms: 400, scored: { test: 200 } }) }), at = (fits) => order.findLastIndex(fits), score = at((l) => l.phase === 'score')
  ok('what was learned before the check stands before it', score > at((l) => l.what === 'piece') && score > at((l) => l.what === 'round') && order.filter((l) => l.what === 'piece').reduce((n, l) => n + l.count, 0) === 4, order.map((l) => l.phase ?? l.what))
  const tree = lines((f) => { f.begin(); f.frames([['cut', 3, 0.06], ['leaf', 10, 0], ['leaf', 10, 0], ['ask', 10, 0], ['done', 10, 0]].map(([phase, step, loss]) => ({ phase, step, of: 36, values: { loss } }))); f.done({ ms: 9, scored: { test: 67 } }) }).filter((l) => l.what === 'round').map((l) => l.step); same('several pictures of one step are one line', tree, [3, 10])
  const packed = lines((f, on) => { f.begin(); for (const phase of ['unpack', 'survey', 'measure', 'train', 'unpack']) { f.report({ phase, pass: 0, passes: 1, piece: 3, pieces: 9, rows: 30, rowsAll: 90, bytes: 3, bytesAll: 9 }); on(2000) } f.stopped() }); same('only what is learned is a part, not what is unpacked or looked through', [packed.filter((l) => l.what === 'piece').length, packed.filter((l) => l.what === 'phase').map((l) => l.phase).join()], [1, 'unpack,survey,measure,train'])
  const again = lines((f, on) => { f.report(r(1, 6)); on(2000); f.report(r(1, 8)); on(100); f.kept([new Float64Array(4)]); f.gave('visitor'); on(5000); f.goesOn(); f.report(r(1, 10)); f.stopped() }, { resumed: true })
  same('a run that goes on counts from where it was', again.filter((l) => l.what === 'piece').reduce((a, l) => a + l.count, 0), 4); same('a rest: kept, gave its place, goes on', what(again.filter((l) => ['kept', 'gave', 'slot'].includes(l.what))), 'kept,gave,slot')
  same('a file that is broken further down is not called a table that does not fit', plain.sayFact(lines((f) => f.failed({ code: 'input', reason: 'JSON' })).at(-1)), 'It broke off: this file can’t be used as it is')
  same('a fault ends it with its code, leaving is a stop', [lines((f) => f.failed({ code: 'MEMORY' })).at(-1).code, lines((f) => f.failed({ code: 'user' })).at(-1).status, lines((f) => f.done({ ms: 1, stopped: 'time' })).at(-1)], ['MEMORY', 'stopped', { at: 1000, what: 'end', status: 'done', ms: 1, code: 'time' }])
}

/* ── Every sentence of the log ── */
{
  const say = (f, more) => plain.sayFact(f, more), BAD = /[—–]|undefined|null|NaN|Infinity|\[object|\b(?:simply|just|database|storage)\b|\.$/
  const SAID = [
    [{ what: 'ordered', where: 'browser' }, 'Begins in this browser'], [{ what: 'ordered', where: 'browser', auto: true }, 'Begins in this browser, which Automatic chose'], [{ what: 'ordered', where: 'gpu' }, 'Ordered for the graphics card'], [{ what: 'ordered', where: 'server', auto: true }, 'Ordered for the server, which Automatic chose'],
    [{ what: 'line', position: 1, inLine: 1 }, 'Next in the line'], [{ what: 'line', position: 2, inLine: 2 }, 'Number 2 of 2 in the line'], [{ what: 'line', position: 1400, inLine: 2100 }, 'Number 1,400 of 2,100 in the line'], [{ what: 'line', position: 0 }, null],
    [{ what: 'moved', from: 'server', to: 'gpu' }, 'Went over from the server to the graphics card, where its turn comes sooner'],
    [{ what: 'slot', attempt: 1 }, 'Its turn has come'], [{ what: 'slot', attempt: 1 }, 'Begins', { where: 'browser' }], [{ what: 'slot', attempt: 2 }, 'Its turn has come again'], [{ what: 'slot', attempt: 2 }, 'Goes on', { where: 'browser' }], [{ what: 'phase', phase: 'done' }, null],
    [{ what: 'loaded', rows: 1, columns: 1, bytes: 1, ms: 3 }, 'Loaded 1 row and 1 column, 1 byte'], [{ what: 'loaded', rows: 143_700, columns: 13, bytes: 15e6, ms: 820 }, 'Loaded 143,700 rows and 13 columns, 14 MB, in 0.8 s'], [{ what: 'loaded' }, 'The data are loaded'],
    [{ what: 'piece', pass: 1, passes: 1, part: 1, parts: 1, rows: 1, bytes: 2048, ms: 20 }, 'Part 1 of 1 learned: 1 row, 2 KB, in 0.1 s'], [{ what: 'piece', pass: 2, passes: 3, part: 15, parts: 40, rows: 262_144, bytes: 12e6, ms: 900, count: 4 }, 'Pass 2 of 3, parts 12 to 15 of 40 learned: 262,144 rows, 11 MB, in 0.9 s'], [{ what: 'piece', part: 3 }, 'Part 3 learned: done'],
    [{ what: 'phase', phase: 'assign' }, 'Every row goes to its middle', { titles: { assign: 'Every row goes to its middle' } }], [{ what: 'phase', phase: 'nearestMiddle' }, 'Nearest middle'],
    [{ what: 'round', step: 0 }, 'Step 0'], [{ what: 'round', step: 1, of: 1, loss: 0.5, score: 1 }, 'Step 1 of 1, loss 0.5, 100% right'], [{ what: 'round', step: 1200, of: 9000, score: 0.99999 }, 'Step 1,200 of 9,000, 99.9% right'],
    [{ what: 'use', memory: 212e6, temperature: 61.4, load: 92, speed: 42_123 }, '202 MB of memory, 61 °C, 92% busy, 42,123 rows a second'], [{ what: 'use', load: 0, speed: 1 }, '0% busy, 1 row a second'], [{ what: 'use' }, null],
    [{ what: 'kept', bytes: 1.3e6 }, 'What it has learned so far is kept, 1.2 MB'], [{ what: 'kept' }, 'What it has learned so far is kept'], [{ what: 'test', rows: 1 }, 'Checked on 1 row it had not seen'], [{ what: 'test', rows: 28_740 }, 'Checked on 28,740 rows it had not seen'], [{ what: 'saved', bytes: 2048 }, 'The trained model is kept, 2 KB'],
    [{ what: 'end', status: 'done', ms: 812_000 }, 'Done after 14 min'], [{ what: 'end', status: 'done', ms: 0 }, 'Done'], [{ what: 'end', status: 'done', ms: 20 }, 'Done'], [{ what: 'end', status: 'stopped', ms: 4000 }, 'Stopped after 4 s'], [{ what: 'end', status: 'done', ms: 300_000, code: 'time' }, 'Ended early after 5 min, its time was up'], [{ what: 'somethingNew', at: 1 }, null],
  ]
  for (const [fact, text, more] of SAID) { same(`log: ${text ?? fact.what}`, say(fact, more), text); ok(`log: ${text} is plain`, !text || !BAD.test(text), text) }
  for (const why of ['visitor', 'slice', 'late', 'time', 'card', 'away', 'restart', 'busy', 'room', 'somethingNew']) ok(`log: gave its place because of ${why}`, say({ what: 'gave', why })?.length > 20 && !BAD.test(say({ what: 'gave', why })))
  for (const code of Object.keys(plain.WORDS)) ok(`log: failed with ${code}`, /^It broke off after 3 s: [^.]+$/.test(say({ what: 'end', status: 'failed', ms: 3000, code })) && !BAD.test(say({ what: 'end', status: 'failed', ms: 3000, code })), say({ what: 'end', status: 'failed', ms: 3000, code }))
  const reader = ['ml/data/pieces.js', 'ml/core/stream.js'].map((p) => readFileSync(src(p), 'utf8')).join('\n'), phases = new Set([...reader.matchAll(/phase(?:: | = |\()'(\w+)'/g)].map((m) => m[1]).filter((x) => x !== 'done'))
  ok('every phase of a file has words of its own', phases.size >= 5 && [...phases].every((x) => Object.hasOwn(plain.PHASE, x)), [...phases]); same('a packed file', say({ what: 'phase', phase: 'unpack' }), 'Unpacking the file')
  const README = [process.env.ML_README, join(root, '../sid-be/services/ml/README.md'), join(root, '../ml-be/services/ml/README.md')].find((p) => p && existsSync(p)), part = README && readFileSync(README, 'utf8')
  const known = new Set(SAID.map(([f]) => f.what).concat('gave')), names = part?.includes('run.log') ? [...new Set([...part.matchAll(/\|\s*`(ordered|line|moved|slot|loaded|piece|phase|round|use|gave|kept|test|saved|end)`/g)].map((m) => m[1]))] : []
  ok('every fact of the contract has a sentence and a group', names.every((n) => known.has(n)) && [...known].filter((n) => n !== 'somethingNew').every((n) => plain.groupOf({ what: n })), names); if (names.length < 10) console.log(`     (the contract names ${names.length} facts where it was looked for)`)
  const day = new Date(2027, 0, 1, 23, 59, 58).getTime(), text = plain.asText([{ at: day, what: 'slot', attempt: 1 }, { at: day + 1000, what: 'somethingNew' }, { at: day + 4000, what: 'end', status: 'done', ms: 4000 }], { title: 'K-means', where: 'server' })
  same('the text to keep: title, day, time, sentence, and the new day', text, 'K-means\n\n1 January 2027\n23:59:58  Its turn has come\n\n2 January 2027\n00:00:02  Done after 4 s\n')
}

/* ── The place that picks itself ── */
{
  const pace = { server: { startMs: 600, stepMs: 1e-6, mostMs: 510_000, models: {} }, gpu: { startMs: 5000, stepMs: 7e-8, mostMs: 6_000_000, models: {} } }
  const status = (server = {}, gpu = {}) => ({ server: { ...PLACES.server, pace: pace.server, ...server }, gpu: { ...PLACES.gpu, pace: pace.gpu, ...gpu }, limits: {} }), SPEED = 8e5
  // n rows cost n milliseconds in this browser
  const even = { needs: { rows: [10, 1e7] }, split: 'none', where: ['browser', 'server', 'gpu'], ways: [{ id: 'a' }], params: [], cost: ({ n }) => ({ ops: n * SPEED, bytes: n * 8 }) }
  const job = (ms, more) => ({ slug: 'x', rows: ms, columns: 4, params: {}, way: 'a', from: { set: 's' }, ...more }), pick = (ms, s = status(), { before, model = even, ...more } = {}) => plain.choose(plain.placesFor(job(ms, more), model, s, SPEED), before)
  const said = (a) => [a.where, a.say]
  same('a small table stays here, also when everything else is free', said(pick(2000)), ['browser', 'In this browser, about 2 s. Nothing has to be sent and there is no line.'])
  for (const s of [null, { error: { code: 'AWAY' } }, status({ on: false }, { on: false }), status({ waiting: 150, estimateMs: 2e7 }, { waiting: 150, estimateMs: 2e7 })]) ok('whatever the lines are like', pick(19_000, s).where === 'browser')
  const far = pick(720_000); same('much work goes where it is done first, and says the time of both', [far.where, far.can, /^On the graphics card, about 45 s\. This browser would need about 12 min\.$/.test(far.say)], ['gpu', true, true]); ok(`(${far.say})`, true)
  const swift = { pace: { ...pace.server, stepMs: 1e-7 } }, atWork = { waiting: 3, running: 1, estimateMs: 90_000 }; same('with the card at work the server may be sooner', said(pick(120_000, status(swift, atWork))), ['server', 'On the server, about 10 s. This browser would need about 2 min.']); same('and when it is no quicker than this browser, nothing is sent', said(pick(120_000, status({}, atWork))), ['browser', 'In this browser, about 2 min. Elsewhere it would not be done much sooner.'])
  same('a wait counts', /with the wait/.test(pick(720_000, status({ on: false }, { waiting: 1, running: 1, estimateMs: 60_000 })).say), true)
  const long = pick(5_000_000, status({ waiting: 99, running: 2, estimateMs: 3_600_000 }, { waiting: 99, running: 1, estimateMs: 1_500_000 })); same('over ten minutes of waiting: this browser first', [long.where, /It can begin at once\. Elsewhere the wait is about 25 min\.$/.test(long.say)], ['browser', true])
  const needs = (gpu, server = { on: false }) => { const s = status(server, gpu), [, , card] = plain.placesFor(job(720_000), even, s, SPEED); return [card.state.word, card.wait.ms, pick(720_000, s).where] }
  same('the PC needs its memory: the card is not free, nobody can say how long, and Automatic goes elsewhere', needs({ waits: 'memory', slots: 0, estimateMs: null }), ['Busy with other work', null, 'browser']); same('also while somebody is still at work there', needs({ waits: 'memory', busy: 'ml', running: 1, estimateMs: null }), ['Busy with other work', null, 'browser'])
  same('a wait that nobody can say is never none', needs({ estimateMs: null }), ['Not free right now', null, 'browser']); same('and when the memory is back the card is free', needs({ waits: null, estimateMs: 0 }), ['Free now', 0, 'gpu']); same('a server of before that tells no wait', needs({ estimateMs: undefined }), ['Free now', 0, 'gpu'])
  same('nobody can say how long: this browser', said(pick(720_000, status({ on: false }, { waiting: 2, estimateMs: null }))), ['browser', 'In this browser, about 12 min. It can begin at once. The wait elsewhere is not known.'])
  const big = { ...even, cost: ({ n }) => ({ ops: n * SPEED, bytes: n > 1e5 ? 2e9 : n }) }; same('too much for this browser: the other place, also with a long wait', [pick(700_000, status({ on: false }, { waiting: 9, estimateMs: 3_600_000 }), { model: big }).where, /too much for this browser\.$/.test(pick(700_000, status(), { model: big }).say)], ['gpu', true])
  const none = pick(700_000, status({ on: false }, { on: false }), { model: big }); same('no place: said, with the rows that fit', [none.can, none.fit?.rows > 0, /^No place can take it as it is\./.test(none.say)], [false, true, true])
  same('only trained here', /only trained here\.$/.test(pick(100_000, status(), { model: { ...even, where: ['browser'] } }).say), true); same('while it is asked', said(pick(100_000, null)), ['browser', 'In this browser, about 2 min. Looking whether another place would be quicker.']); same('no answer', /does not answer right now\.$/.test(pick(100_000, { error: { code: 'AWAY' } }).say), true)
  same('a file that is learned in pieces stays here', said(pick(5e6, status(), { model: { ...even, stream: {} }, from: undefined, file: {}, bytes: 1e9 })), ['browser', 'In this browser, piece by piece. Nothing has to be sent and there is no line.'])
  const edge = [...Array(200)].map((_, i) => 15_000 + i * 250), flips = (order) => order.reduce(([n, before], ms) => { const { where } = pick(ms, status(), { before }); return [n + (before && where !== before ? 1 : 0), where] }, [0, null])[0]; ok('it changes once on the way, and not at the same point back', flips(edge) === 1 && flips([...edge].reverse()) === 1)
  const at = edge.find((ms) => pick(ms).where !== 'browser'); ok('near the point it keeps what it has', pick(at, status(), { before: 'browser' }).where === 'browser' && pick(at - 250, status(), { before: 'gpu' }).where !== 'browser', at)
  for (let i = 0; i < 400; i++) { const ms = 10 ** (1 + 6 * ((i * 37 % 400) / 400)), s = status({ on: i % 7 !== 0, waiting: i % 5, estimateMs: (i % 5) * 50_000 }, { on: i % 3 !== 0, waiting: i % 4, estimateMs: (i % 4) * 90_000 }), a = pick(ms, s); if (!a.say || /undefined|NaN|null|[—–]|\.\.|  /.test(a.say) || (ms < 20_000 && a.where !== 'browser') || (a.where === 'server' && !s.server.on) || (a.where === 'gpu' && !s.gpu.on)) ok('400 mixtures of work and lines', false, [ms, a]) } ok('400 mixtures of work and lines', true)
  same('two at work and still a free slot', plain.placesFor(job(50_000), even, status({ running: 1, estimateMs: 0 }), SPEED)[1].state.word, 'Free now'); same('switched off by the owner', [plain.placesFor(job(50_000), even, status({ on: false, closed: true }), SPEED)[1]].map((p) => [p.code, p.can])[0], ['PLACE_OFF', false])
}

server.closeAllConnections(); server.close()
console.log(`${bad ? `${bad} red, ` : ''}${good} checks are green`)
process.exit(bad ? 1 : 0)
