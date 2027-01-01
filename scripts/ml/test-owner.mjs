// What the owner reads in Settings, Machine learning, and a visitor under "Your machine learning" on /player: is every
// sentence right for none, one, two and many? Are the days counted right? Does the live line say when it is lost,
// locked or off, and does it come back? No browser, and a small server in here. node scripts/ml/test-owner.mjs
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../..', import.meta.url)), src = (p) => join(root, 'src', p)
let good = 0, bad = 0
const ok = (what, yes, more = '') => { if (yes) good += 1; else { bad += 1; console.log(`RED  ${what}${more === '' ? '' : `: ${typeof more === 'string' ? more : JSON.stringify(more)}`}`) } }
const same = (what, a, b) => ok(what, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`)

/* ── A server that does what it is told ── */
let live = () => ({ status: 404 })
const asked = [], server = createServer((req, res) => {
  asked.push({ url: req.url, vault: req.headers.authorization ?? '' })
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
  const { status = 200, json, lines, stay } = live(asked.length)
  res.writeHead(status, { 'Content-Type': lines ? 'text/event-stream' : 'application/json' })
  if (!lines) { res.end(JSON.stringify(json ?? { status: false, message: 'No.' })); return }
  for (const l of lines) res.write(l)
  if (!stay) setTimeout(() => res.destroy(), 30)
})
await new Promise((go) => { server.listen(0, '127.0.0.1', go) })

/* ── The code of the page, as one piece ── */
globalThis.window = globalThis
const kept = new Map([['sid-vault-token', 'a token']])
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }, configurable: true })
globalThis.addEventListener ??= () => {}
globalThis.removeEventListener ??= () => {}
globalThis.dispatchEvent ??= () => true
globalThis.noFiles = () => ({})
const { outputFiles } = await build({
  stdin: { contents: `export * as say from ${JSON.stringify(src('components/settings/ml/say.js'))}\nexport * as own from ${JSON.stringify(src('components/player/mlWords.js'))}\nexport { daysOf } from ${JSON.stringify(src('components/settings/ml/byDay.js'))}\nexport { watchMl } from ${JSON.stringify(src('api/mlOwner.js'))}`, resolveDir: root },
  bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent', loader: { '.css': 'empty' },
  define: { 'import.meta.env': JSON.stringify({ VITE_BE_URL: `http://127.0.0.1:${server.address().port}` }), 'import.meta.glob': 'noFiles' },
  banner: { js: `import { createRequire as __r } from 'node:module'; const require = __r(${JSON.stringify(join(root, 'package.json'))});` },
})
const { say, own, daysOf, watchMl } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

/* ── What is asked before something goes ── */
const ada = { no: '1', kind: 'account', name: 'Ada', id: 'ada-l' }, guest = { no: 'gabc', kind: 'guest', name: 'Guest abc123' }, all = []
const q = (kind, items) => { const one = say.questionOf(kind, items); all.push(one.title, one.says, one.ok, one.keep, ...one.names); return one }
const run = (more) => ({ id: 'r', name: 'Iris', model: 'k-means', status: 'done', modelBytes: null, person: ada, where: 'server', ...more })
same('one run', q('runs', [run()]), { title: 'Delete the run "Iris" of Ada?', says: 'Its curves and scores go too. It can\'t be brought back.', names: [], ok: 'Delete the run', keep: 'Keep it' })
same('one run with a model', q('runs', [run({ modelBytes: 2048 })]).says, 'Its curves and scores go too, and the trained model (2 KB). It can\'t be brought back.')
same('one that is at work', q('runs', [run({ status: 'running' })]).says, 'It is stopped first. Its curves and scores go too. It can\'t be brought back.')
const two = q('runs', [run({ modelBytes: 1024 }), run({ name: null, person: guest })])
same('two runs', [two.title, two.says, two.names, two.ok], ['Delete 2 runs?', 'Their curves and scores go too, and 1 trained model (1 KB). It can\'t be brought back.', ['Iris, of Ada', 'K-means, of Guest abc123'], 'Delete 2 runs'])
same('all of two at work', q('runs', [run({ status: 'queued' }), run({ status: 'running' })]).says.split(' Their')[0], 'None of them is over yet, so they are stopped first.')
same('one of two at work', q('runs', [run({ status: 'queued' }), run()]).says.split(' Their')[0], 'One of them is not over yet and is stopped first.')
same('two of three at work', q('runs', [run({ status: 'queued' }), run({ status: 'paused' }), run()]).says.split(' Their')[0], '2 of them are not over yet and are stopped first.')
const table = (runs, models) => ({ id: 't', name: 'Iris', bytes: 5 * 1024 ** 2, runs, models, person: guest })
same('a table without runs', q('datasets', [table(0, 0)]).says, '5 MB. No run was trained on it. It can\'t be brought back.')
same('a table with one', q('datasets', [table(1, 1)]).says, '5 MB. With it goes the run trained on it, and one trained model. It can\'t be brought back.')
same('a table with more', q('datasets', [table(4, 3)]).says, '5 MB. With it go the 4 runs trained on it, and 3 trained models. It can\'t be brought back.')
same('two tables', q('datasets', [table(4, 0), table(0, 0)]).says, '10 MB. With them go the 4 runs trained on them. It can\'t be brought back.')
same('a model', q('models', [{ id: 'm', name: null, model: 'pca', bytes: 1, person: ada }]).says, '1 byte. The run it came from stays, with curves and scores. It can\'t be brought back.')
same('somebody', q('people', [{ ...ada, runs: 12, datasets: 1, models: 0, bytes: 1024 ** 2 }]).says, 'This is 1 table and 12 runs, together 1 MB. What is at work is stopped first. The account itself stays. It can\'t be brought back.')
same('a guest with one thing', q('people', [{ ...guest, runs: 1, datasets: 0, models: 0, bytes: 1024 }]).says.split(' What')[0], 'This is 1 run, 1 KB.')
same('two people', q('people', [{ ...ada, runs: 1, bytes: 1 }, { ...guest, runs: 3, bytes: 1 }]).ok, 'Delete 2 people')
same('nothing left of somebody', say.holds({}), 'nothing')
for (const status of ['queued', 'running', 'paused']) { const s = say.stopWords(run({ status })); all.push(s.title, s.says); ok(`stopping one that is ${status}`, /Stop the run "Iris" of Ada\?/.test(s.title) && (status === 'queued') === /has not begun/.test(s.says), s) }

/* ── What came of it ── */
const gone = (deleted, missing) => { const s = say.goneWords({ deleted, missing }); all.push(s); return s }
same('one is gone', gone({ runs: 1, bytes: 1 }), 'Deleted: 1 run. 1 byte is free again.')
same('many are gone', gone({ runs: 2, datasets: 1, models: 2, bytes: 2048 }, 1), 'Deleted: 1 table, 2 runs and 2 models. 2 KB are free again. One was gone already.')
same('nothing was there', gone({ runs: 0, bytes: 0 }, 3), 'That was gone already.')
for (const [press, words] of [[{ what: 'on', kind: 'gpu', many: 1 }, 'Graphics card: takes runs again'], [{ what: 'off', kind: 'server', many: 1 }, 'Server: closed for new runs'], [{ what: 'stop', kind: 'runs', many: 1 }, 'Stopped 1 run'], [{ what: 'delete', kind: 'people', many: 1 }, 'Deleted everything of 1 person'], [{ what: 'delete', kind: 'datasets', many: 20 }, 'Deleted 20 tables']]) { same(`the log: ${words}`, say.pressWords(press), words); all.push(words) }

/* ── A place ── */
const now = Date.parse('2027-01-01T12:00:00Z'), place = (more) => ({ on: true, closed: null, slots: 2, working: [], waiting: 0, ...more })
const words = (where, more) => { const s = say.placeWords(where, place(more), now); all.push(s); return s }
same('nobody', words('server'), 'Ready. Nobody is training.')
same('one of two', words('server', { working: [1] }), 'Room for 1 more run.')
same('full', words('server', { working: [1, 2] }), 'Full, with 2 runs at work.')
ok('closed, with the reason', /^Closed for new runs .*: the fan is loud$/.test(words('gpu', { closed: { at: now - 60_000, why: 'the fan is loud' } })))
ok('closed, without one', /\.$/.test(words('gpu', { closed: { at: now - 60_000, why: '' } })))
same('the PC was never there', words('gpu', { on: false, seenAt: null }), 'Its PC was not there since the server started.')
same('the PC does something else', words('gpu', { busy: 'other' }), 'Its PC works on something else right now.')
same('too warm', words('gpu', { warm: true, temperature: 81.6 }), 'Too warm for a new run, 82 °C. It waits until it is cooler.')
const line = (more) => { const s = say.lineWords(place(more)); all.push(s); return s }
same('nobody waits', line(), 'Nobody is waiting.')
ok('one waits', /^1 run waits, for /.test(line({ waiting: 1, longestMs: 5000 })), line({ waiting: 1, longestMs: 5000 }))
ok('two wait', /^2 runs wait, the first for .* A new one would begin in about /.test(line({ waiting: 2, longestMs: 5000, estimateMs: 60_000 })))
ok('a closed place promises nothing', !/would begin/.test(line({ waiting: 2, longestMs: 5000, estimateMs: 60_000, closed: { at: now } })))
same('nothing today', say.todayWords({ done: 0, failed: 0, stopped: 0, ms: 0 }), 'No run has ended here today.')
ok('a day', /^Today 3 done, 1 went wrong and 2 stopped, /.test(say.todayWords({ done: 3, failed: 1, stopped: 2, ms: 9000 })))
same('steps', say.wayOf({ step: 40, of: 200 }), { words: '40 of 200 steps', part: 0.2 })
same('pieces count before steps', say.wayOf({ pieces: { done: 1, all: 4 }, step: 9, of: 10 }).part, 0.25)
same('nobody knows how far', say.wayOf({ step: 0, of: 0 }), { words: '', part: null })

/* ── What a visitor reads ── */
const mine = (more) => ({ runs: 0, datasets: 0, models: 0, bytes: 0, maxBytes: 40 * 1024 ** 2, atWork: 0, ...more })
const question = (m, here) => { const s = own.questionOf(mine(m), here); all.push(s); return s }
same('one run of mine', question({ runs: 1 }), '1 run goes at once. It can\'t be brought back.')
same('more of mine', question({ runs: 12, datasets: 1, models: 9, atWork: 1 }), '12 runs, 1 table and 9 trained models go at once. One run is still going on and is stopped first. It can\'t be brought back.')
same('two of mine at work', question({ runs: 2, atWork: 2 }), '2 runs go at once. 2 runs are still going on and are stopped first. It can\'t be brought back.')
same('only one that rests in the browser', question({}, 1), '1 run that rests in this browser goes at once. It can\'t be brought back.')
same('and with others', question({ datasets: 2 }, 2), '2 tables and 2 runs that rest in this browser go at once. It can\'t be brought back.')
same('nothing of mine', [own.nothingIn(mine(), 0), own.nothingIn(mine(), 1), own.nothingIn(mine({ models: 1 }), 0)], [true, false, false])
same('sums', own.sumsOf(mine({ runs: 1, models: 2 })), [[1, 'run'], [2, 'trained models']])
ok('room', !/taken/.test(own.roomWords(mine({ bytes: 1e6 }))) && /Delete what you don't need/.test(own.roomWords(mine({ bytes: 40e6 }))), own.roomWords(mine({ bytes: 40e6 })))
same('all of mine is gone', [own.goneWords({ bytes: 0 }), own.goneWords({ bytes: 3 * 1024 ** 2 })], ['Everything is deleted.', 'Everything is deleted. You have 3 MB more room.'])

/* ── How near the server is to its limits ── */
const streams = (more) => { const w = say.watchWords({ open: 0, tabs: 0, most: 192, mostTabs: 96, turnedAway: 0, ...more }); all.push(w.open, ...(w.away ? [w.away] : [])); return w }
same('nobody watches', streams(), { open: '0 of 192 live connections were open when this was counted. Pages that only watch had 0 of the 96 they may have.', away: '' })
same('one does', streams({ open: 1, tabs: 1 }).open, '1 of 192 live connections was open when this was counted. Pages that only watch had 1 of the 96 they may have.')
same('one page was sent away', streams({ open: 192, tabs: 96, turnedAway: 1 }).away, 'Too many at once: a page was asked to come back later once since the server started.')
same('many were', streams({ turnedAway: 1234 }).away, 'Too many at once: a page was asked to come back later 1,234 times since the server started.')
for (const [n, words] of [[1, 'One limit on this server is not the usual:'], [3, '3 limits on this server are not the usual:']]) { const s = say.settingsWords(n); all.push(s); same(`${n} set by hand`, s, words) }

/* ── No sentence has a hole, a long dash or a wrong number ── */
for (const s of all) ok('a clean sentence', s && !/[—–]|undefined|null|NaN|\b1 (runs|tables|models|people)\b| {2}|\.\./.test(s), s)

/* ── The days ── */
const row = (day, more) => ({ day, model: 'k-means', lane: 'server', ending: 'done', runs: 1, ms: 1000, waitedMs: 500, memory: 10, temperature: null, ...more })
const d = daysOf([row('2027-01-01', { runs: 3, ms: 9000 }), row('2027-01-01', { ending: 'MEMORY' }), row('2026-12-30', { lane: 'gpu', model: 'pca', temperature: 70, memory: 99 }), row('2026-12-30', { ending: 'stopped' }), row('2026-11-01', { runs: 50 })], 7, now)
same('every day of the time', d.days.map((x) => [x.day.slice(5), x.runs]), [['12-26', 0], ['12-27', 0], ['12-28', 0], ['12-29', 0], ['12-30', 2], ['12-31', 0], ['01-01', 4]])
same('sums of the days', [d.all.runs, d.all.failed, d.all.server, d.all.gpu, d.all.seconds, d.all.memory, d.all.temperature], [6, 1, 5, 1, 12, 10, 70])
same('most trained first', d.models, [{ model: 'k-means', runs: 5 }, { model: 'pca', runs: 1 }])
same('nothing at all', [daysOf([], 30, now).days.length, daysOf([], 30, now).all.runs], [30, 0])

/* ── The live line ── */
const sleep = (ms) => new Promise((go) => { setTimeout(go, ms) }), until = async (test, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(10)) if (test()) return true; return false }
async function watch(answer) { asked.length = 0; live = answer; const got = { links: [], events: [] }; got.stop = watchMl({ onEvent: (e) => got.events.push(e), onLink: (l, w) => got.links.push(w ? `${l}: ${w}` : l) }).stop; return got }
const picture = (n) => `data: ${JSON.stringify({ type: 'live.now', at: n })}\n\n`
let w = await watch(() => ({ lines: [': hb\n\n', picture(1), picture(2)], stay: true }))
ok('pictures come', await until(() => w.events.length === 2), w); same('with the vault in a header and nothing in the address', [asked[0].vault, asked[0].url], ['Bearer a token', '/api/admin/ml/live']); w.stop()
w = await watch((n) => ({ lines: [picture(n)], stay: n > 2 }))
ok('a line that drops is opened again', await until(() => w.events.length === 3), w); same('and that is not worth a word when it works at once', [...new Set(w.links)], ['open']); w.stop()
w = await watch((n) => (n < 4 ? { status: 503, json: { status: false, message: 'Its lists are being made.' } } : { lines: [picture(n)], stay: true }))
ok('a server that is not ready says so', await until(() => w.links.includes('off: Its lists are being made.')), w.links); ok('and is asked again', await until(() => w.events.length > 0, 12_000), w); same('then it is open', w.links.at(-1), 'open'); w.stop()
w = await watch(() => ({ status: 403, json: { status: false, message: 'No.' } }))
ok('a closed vault ends it', await until(() => w.links.at(-1) === 'locked'), w.links); const before = asked.length; await sleep(1500); same('without asking again', asked.length, before); w.stop()
w = await watch(() => ({ lines: [picture(1)], stay: true })); await until(() => w.events.length); w.stop(); const seen = w.links.length; await sleep(300); same('after the end nothing more is said', w.links.length, seen)

server.closeAllConnections(); server.close()
console.log(`${bad ? `${bad} red, ` : ''}${good} checks are green`)
process.exit(bad ? 1 : 0)
