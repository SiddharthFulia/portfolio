// The logs of the PC in Settings → Server, and the script there as a whole: what can be
// tested without a browser.
//   node --test scripts/test-pc-logs.mjs
// The page itself, with a server that pretends: scripts/test-pc-logs-browser.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cameTo, canAll, canDo, comesBack, pcOrder, scriptCan, scriptOf, standing, unheard } from '../src/components/settings/care/pc.js'
import * as L from '../src/components/settings/care/pcLines.js'

const turn = async (n = 6) => { for (let i = 0; i < n; i += 1) await new Promise((go) => setImmediate(go)) }
const line = (n, more = {}) => ({ n, at: '2027-01-02T08:11:04.120Z', program: 'comfyui', level: 'info', text: `line ${n}`, ...more })
const many = (from, to, more) => Array.from({ length: to - from + 1 }, (_, i) => line(from + i, more))
const numbers = (book) => book.lines.map((l) => l.n)
const at = (h, m, d = 2) => new Date(2027, 0, d, h, m).getTime()

/* ── What is kept ── */
test('each line is there once and in its place, in whatever order they come', () => {
  let book = L.addLines(L.emptyBook, [line(3), line(1), line(3)])
  book = L.addLines(book, [line(2), line(3), line(7)])
  assert.deepEqual(numbers(book), [1, 2, 3, 7])
  assert.equal(L.addLines(book, [line(2)]), book, 'nothing new: nothing to draw')
})

test('at most 5,000 are kept, and the oldest go first', () => {
  const book = L.addLines(L.addLines(L.emptyBook, many(1, 4999)), many(5000, 5200))
  assert.equal(book.lines.length, L.KEPT); assert.equal(L.KEPT, 5000)
  assert.equal(book.lines[0].n, 201); assert.equal(book.lines.at(-1).n, 5200); assert.equal(book.older, true)
  assert.equal(numbers(L.addLines(book, [line(50), line(5201)]))[0], 202, 'what had to go doesn\'t come back')
})

test('what somebody reads stays, whatever comes, and what goes instead is said at its place', () => {
  let book = L.addLines(L.emptyBook, many(1, 5000))
  for (let i = 0; i < 20; i += 1) book = L.addLines(book, many(5001 + i * 400, 5400 + i * 400), { reading: 300 })
  assert.equal(book.lines.length, 5000)
  assert.ok(numbers(book).includes(300)); assert.equal(book.lines[0].n, 100, '200 lines above it stay too')
  assert.equal(book.lines.at(-1).n, 13_000, 'the newest are there')
  assert.equal(L.addLines(book, [line(50)], { reading: 300 }), book, 'what had to go doesn\'t come back at the cost of others')
  const gap = book.lines.filter((l) => l.left)
  assert.equal(gap.length, 1); assert.equal(book.lines.length + gap[0].left, 13_000 - 99, 'every line is there or counted')
  assert.equal(L.addLines(book, many(13_001, 13_300)).lines[0].n, 400, 'nobody reads any more: the oldest go again')
})

test('left out lines are said before the lines of the same event, and never get lost', () => {
  let book = L.addLines(L.emptyBook, [line(1)])
  book = L.addLines(book, [line(9), line(10)], { skipped: 120 })
  assert.deepEqual(L.rowsOf(book).map((r) => r.left ?? r.n), [1, 120, 9, 10])
  book = L.addLines(book, [], { skipped: 7 })
  assert.deepEqual(L.rowsOf(book).map((r) => r.left ?? r.n), [1, 120, 9, 10, 7], 'also when no line comes with it')
  assert.deepEqual(L.rowsOf(L.addLines(book, [line(11)], { skipped: 3 })).map((r) => r.left ?? r.n), [1, 120, 9, 10, 10, 11])
  assert.equal(L.leftSays(1320), '1,320 lines were left out here, because too many came at once'); assert.match(L.leftSays(1), /^1 line was /)
})

test('a line is shown as plain text, without the codes of a terminal', () => {
  const [l] = L.addLines(L.emptyBook, [line(1, { text: '\u001b[31mRed\u001b[0m\r', level: 'fatal', program: undefined })]).lines
  assert.equal(l.text, 'Red'); assert.equal(l.level, 'info'); assert.equal(l.program, 'script')
})

/* ── What is on show ── */
const some = L.addLines(L.emptyBook, [
  line(1, { text: 'Total VRAM 4096 MB' }), line(2, { program: 'pictures', level: 'warn', text: 'connection lost' }), line(3, { level: 'error', text: 'CUDA out of memory' }),
  line(4, { program: 'script', level: 'error', text: 'comfyui stopped (code 1)' }), line(5, { program: 'script', text: 'pictures started' }), line(6, { program: 'sound', text: 'cuda is there' }),
])
const shown = (what) => L.rowsOf(some, what).filter((r) => r.line).map((r) => r.n)
test('one program comes with what the script says about it', () => {
  assert.deepEqual(shown({ program: 'comfyui' }), [1, 3, 4]); assert.deepEqual(shown({ program: 'pictures' }), [2, 5]); assert.deepEqual(shown({ program: 'script' }), [4, 5]); assert.equal(shown({}).length, 6)
})
test('only warnings and errors, a word in any case, and both together', () => {
  assert.deepEqual(shown({ bad: true }), [2, 3, 4]); assert.deepEqual(shown({ word: ' Cuda ' }), [3, 6]); assert.deepEqual(shown({ word: 'cuda', bad: true }), [3])
})
test('what is missing beside a hidden line is said at the next one', () => {
  const book = L.addLines(L.addLines(L.emptyBook, [line(1, { level: 'error' })]), [line(2), line(3), line(4, { level: 'error' })], { skipped: 5 })
  assert.deepEqual(L.rowsOf(book, { bad: true }).map((r) => r.left ?? r.n), [1, 5, 4])
})
test('the word is marked wherever it stands', () => {
  assert.deepEqual(L.piecesOf('CUDA and cuda', 'cuda'), [['CUDA', true], [' and ', false], ['cuda', true]])
  assert.deepEqual(L.piecesOf('a.b', '.'), [['a', false], ['.', true], ['b', false]]); assert.deepEqual(L.piecesOf('abc', ' '), [['abc', false]])
})
test('only the rows that can be seen are drawn, and a little more', () => {
  const rows = L.rowsOf(L.addLines(L.emptyBook, many(1, 5000))), offsets = L.offsetsOf(rows, () => 26), [from, to] = L.onShow(offsets, 26_000, 400)
  assert.equal(offsets.at(-1), 130_000); assert.ok(from <= 1000 && from > 980 && to >= 1016 && to < 1040, `${from} to ${to}`)
  assert.deepEqual(L.onShow(L.offsetsOf([], () => 26), 0, 400), [0, 0]); assert.equal(L.rowAt(offsets, 27), 1); assert.equal(L.rowAt(offsets, 999_999), 4999)
})
test('the list follows the newest line until somebody scrolls up, and again from the end on', () => {
  assert.equal(L.follows(true, { top: 900, before: 1000, below: 100 }), false); assert.equal(L.follows(true, { top: 990, before: 1000, below: 10 }), false, 'also by a little')
  assert.equal(L.follows(false, { top: 1000, before: 900, below: 300 }), false); assert.equal(L.follows(false, { top: 1290, before: 1200, below: 10 }), true)
  assert.equal(L.follows(true, { top: 1000, before: 1000, below: 300 }), true, 'more lines came'); assert.equal(L.follows(true, { top: 200, before: 1000, below: 0 }), true, 'fewer lines on show')
})
test('new lines are counted from where somebody stopped following', () => {
  const rows = L.rowsOf(L.addLines(L.addLines(L.emptyBook, many(1, 10)), many(20, 31), { skipped: 4 }))
  assert.equal(L.newSince(rows, 10), 16, 'with the four that were left out'); assert.equal(L.newSince(rows, 10, true), 12, 'but not where only some are on show'); assert.equal(L.newSince(rows, 31), 0)
  assert.equal(L.newSays(12), '12 new lines'); assert.equal(L.newSays(1), '1 new line'); assert.equal(L.newSays(1204), '1,204 new lines'); assert.equal(L.newSays(0), 'To the newest line')
})

/* ── Words ── */
const fine = { asking: false, away: null, lost: null, back: null, can: true, runs: true, held: null, gone: null }
test('every way it can stand has its own calm words', () => {
  const now = at(14, 30), say = (x) => L.standSays({ ...fine, ...x }, now).say
  assert.equal(say({}), 'Live'); assert.equal(say({ back: at(14, 9) }), 'Live, connected again since 14:09'); assert.equal(say({ asking: true }), 'Asking the PC for its lines')
  assert.equal(say({ lost: { since: at(14, 2) } }), 'The PC has no connection since 14:02. It goes on by itself as soon as it is back.')
  assert.equal(say({ lost: { since: at(23, 40, 1) } }), 'The PC has no connection since 1 January, 23:40. It goes on by itself as soon as it is back.')
  assert.equal(say({ lost: { since: null } }), 'The PC has no connection. It goes on by itself as soon as it is back.')
  assert.match(say({ away: { since: at(14, 2) }, lost: { since: at(14, 1) } }), /^The server hasn't answered since 14:02\./); assert.match(say({ away: { since: at(14, 2), offline: true } }), /^This device has been offline since 14:02/)
  assert.match(say({ runs: false }), /^The script isn't running/); assert.match(say({ can: false }), /older than this page/); assert.match(say({ held: { code: 'TOO_MANY_OPEN' } }), /too many places/); assert.match(say({ gone: { code: 'VAULT' } }), /^The vault is closed/)
  assert.equal(L.standSays(fine).tone, 'live'); for (const x of [{ lost: { since: 1 } }, { runs: false }, { can: false }, { asking: true }]) assert.equal(L.standSays({ ...fine, ...x }).tone, 'wait')
})
test('how many lines and faults there are, and what stands where there are none', () => {
  const sum = (what) => L.sumSays(L.rowsOf(some, what), what)
  assert.equal(sum({}), '6 lines, 2 errors and 1 warning'); assert.equal(sum({ bad: true }), '2 errors and 1 warning'); assert.equal(sum({ word: 'cuda' }), '2 lines with this word, 1 error'); assert.equal(sum({ program: 'sound' }), '1 line, no errors'); assert.equal(sum({ word: 'nowhere' }), '')
  assert.equal(L.nothingSays({ kept: 9, word: 'x' }), 'No line with “x”'); assert.equal(L.nothingSays({ kept: 9, bad: true }), 'No warnings and no errors'); assert.match(L.nothingSays({}), /^Nothing was written yet/); assert.equal(L.nothingSays({ asked: false }), '')
})
test('copied and saved with day, time, program and level, in order', () => {
  const book = L.addLines(L.emptyBook, [line(1, { at: new Date(2027, 0, 2, 9, 5, 7).toISOString(), level: 'error', text: 'no' }), line(2, { at: null, program: 'script', text: 'yes' })], { skipped: 2 })
  assert.equal(L.asText(L.rowsOf(book), L.namesOf([{ name: 'comfyui', label: 'Comfy' }])), '(2 lines were left out here, because too many came at once)\n2027-01-02 09:05:07  Comfy  ERROR  no\n  The script  yes')
  assert.equal(L.fileName(at(9, 5)), 'pc-logs-2027-01-02-0905.txt')
})
test('the logs open by themselves for a shutdown and a restart, not for a start and not for what is over', () => {
  const job = (verb, more) => ({ verb, lines: [], end: null, names: [], ...more })
  assert.equal(L.goesDown({ a: job('restart'), b: job('start') }).id, 'a'); assert.equal(L.goesDown({ a: job('stop', { end: { end: 'done' } }) }), null); assert.equal(L.goesDown({}), null)
  assert.equal(L.goesDown({ c: job(null, { lines: [{ say: 'Stop at once: ComfyUI' }] }) }).id, 'c'); assert.equal(L.isForced(job(null, { lines: [{ say: 'Stop at once: ComfyUI' }] })), true); assert.equal(L.isForced(job('stop', { mode: 'normal' })), false)
  const steps = L.stepsOf({ lines: [{ n: 1, step: 'affected', items: [] }, { n: 2, step: 'item', state: 'finishing', say: 'a' }, { n: 3, step: 'item', state: 'stopped', say: 'b' }, { n: 4, step: 'item', state: 'failed', say: 'd' }], end: { end: 'failed', say: 'c' } })
  assert.deepEqual(steps.map((s) => s.ok), [undefined, true, false, false])
})

/* ── The stream ── */
test('events come whole and with their names, however the text is cut', () => {
  const text = 'retry: 2000\n\nevent: state\r\ndata: {"online":true}\r\n\r\n: still here\n\nevent: lines\ndata: {"lines":[],\ndata: "skipped":3}\n\nevent: lines\ndata: broken\n\ndata: {"a":1}\n\n'
  for (const size of [1, 2, 7, 500]) { const parse = L.eventParser(), got = []; for (let i = 0; i < text.length; i += size) got.push(...parse(text.slice(i, i + size))); assert.deepEqual(got, [{ event: 'state', data: { online: true } }, { event: 'lines', data: { lines: [], skipped: 3 } }, { event: 'message', data: { a: 1 } }], `cut every ${size}`) }
})

/** A made-up line to the server: each connection waits in `calls` until the test says what comes. The clock only moves by hand. */
function made() {
  const calls = [], waits = []
  let clock = at(14, 0)
  const read = (what, { signal, onOpen, onEvent }) => new Promise((go, no) => {
    const call = { ...what, signal, open: onOpen, say: (event, data) => onEvent({ event, data }), end: go, fail: (code, more = {}) => no(Object.assign(new Error(code), { code, status: 0, ...more })) }
    signal.addEventListener('abort', () => no(Object.assign(new Error('AWAY'), { code: 'AWAY', status: 0 }))); calls.push(call)
  })
  const watch = L.logWatch({ read, now: () => clock, pause: (f, ms) => { const t = { f, ms }; waits.push(t); return t }, unpause: (t) => { const i = waits.indexOf(t); if (i >= 0) waits.splice(i, 1) } })
  return { watch, calls, waits, open: () => calls.filter((c) => !c.signal.aborted).length, later: async (ms = 0) => { clock += ms; for (const t of waits.splice(0)) t.f(); await turn() } }
}

test('nothing is asked for before it is opened, and nothing after it is closed', async () => {
  const { watch, calls, waits, open } = made()
  await turn(); assert.equal(calls.length, 0)
  watch.open(); await turn(); assert.equal(calls.length, 1); calls[0].open(); calls[0].say('lines', { lines: [line(1)] })
  watch.stop(); await turn(); assert.equal(open(), 0, 'the line is cut'); assert.equal(waits.length, 0, 'and nothing waits to ask again')
  calls[0].say('lines', { lines: [line(2)] }); assert.deepEqual(numbers(watch.get().book), [1], 'what comes too late is not taken'); assert.equal(calls.length, 1)
  watch.open(); await turn(); calls[1].fail('AWAY'); await turn(); assert.equal(waits.length, 1); watch.stop(); await turn(); assert.equal(waits.length, 0, 'also in the middle of a pause'); assert.equal(calls.length, 2)
})
test('after a break it goes on from the last line, without a hole and without a double one', async () => {
  const { watch, calls, later } = made()
  watch.open(); await turn(); assert.equal(calls[0].after, 0); calls[0].open(); calls[0].say('lines', { lines: many(1, 5) }); calls[0].end(); await turn(); await later()
  assert.equal(calls[1].after, 5); assert.equal(watch.get().away, null, 'nobody has to hear of it'); calls[1].open(); calls[1].say('lines', { lines: many(4, 8) }); assert.deepEqual(numbers(watch.get().book), [1, 2, 3, 4, 5, 6, 7, 8])
  watch.stop(); watch.open(); await turn(); assert.equal(calls[2].after, 8, 'also after the page was hidden')
})
test('an answer that stays out is told with its time, and the wait grows but stays under a quarter of a minute', async () => {
  const { watch, calls, waits, later } = made()
  watch.open(); await turn(); calls[0].fail('AWAY'); await turn()
  assert.deepEqual(watch.get().away, { since: at(14, 0), offline: false })
  const seen = []
  for (let i = 1; i < 9; i += 1) { seen.push(waits[0].ms); await later(60_000); calls[i].fail('AWAY'); await turn() }
  assert.equal(watch.get().away.since, at(14, 0), 'the first moment counts'); assert.ok(seen.every((ms, i) => ms >= (seen[i - 1] ?? 0) && ms <= 15_000) && seen.at(-1) > seen[0], seen.join())
  await later(); calls.at(-1).open(); assert.equal(watch.get().away, null)
})
test('the PC goes and comes back on the same line', async () => {
  const { watch, calls, later } = made()
  watch.open(); await turn(); calls[0].open(); calls[0].say('state', { online: true, watching: false, listens: 'script', can: true }); assert.equal(watch.get().asking, true)
  calls[0].say('state', { online: true, watching: true, listens: 'script', can: true }); assert.equal(watch.get().asking, false)
  calls[0].say('gone', { since: new Date(at(14, 2)).toISOString() }); assert.equal(watch.get().lost.since, at(14, 2))
  await later(7 * 60_000); calls[0].say('state', { online: true, watching: true, listens: 'script', can: true })
  assert.equal(watch.get().lost, null); assert.equal(watch.get().back, at(14, 7)); assert.equal(calls.length, 1)
  calls[0].say('state', { online: true, watching: true, listens: 'starter', can: true }); assert.equal(watch.get().runs, false)
  calls[0].say('state', { online: false, since: null, can: null, listens: null }); assert.deepEqual(watch.get().lost, { since: null })
})
test('another program is asked for from where its lines end, and all of them from where all were seen', async () => {
  const { watch, calls, open } = made()
  watch.open('all'); await turn(); calls[0].open(); calls[0].say('lines', { lines: many(1, 10) })
  watch.open('sound'); await turn(); assert.equal(calls[1].program, 'sound'); assert.equal(calls[1].after, 10); assert.equal(open(), 1, 'never two at a time'); calls[1].open(); calls[1].say('lines', { lines: [line(15, { program: 'sound' })] })
  watch.open('all'); await turn(); assert.equal(calls[2].after, 10, 'the others wrote something, too'); calls[2].open(); calls[2].say('lines', { lines: many(11, 16) }); assert.equal(numbers(watch.get().book).join(), Array.from({ length: 16 }, (_, i) => i + 1).join())
  watch.open('sound'); await turn(); assert.equal(calls[3].after, 16)
})
test('too many pages: it says so and tries again, a closed vault or a missing key end it', async () => {
  const { watch, calls, waits, later } = made()
  watch.open(); await turn(); calls[0].fail('TOO_MANY_OPEN', { status: 429, retryAfterMs: 1234 }); await turn()
  assert.equal(watch.get().held.code, 'TOO_MANY_OPEN'); assert.equal(watch.get().away, null); assert.equal(waits[0].ms, 1234); await later(); calls[1].open(); assert.equal(watch.get().held, null)
  for (const code of ['CARE_KEY', 'VAULT', 'OLD']) { watch.open(); await turn(); calls.at(-1).fail(code, { status: 403 }); await turn(); assert.equal(watch.get().gone.code, code); assert.equal(watch.get().on, false); assert.equal(waits.length, 0) }
  watch.open(); assert.equal(watch.get().gone, null)
})
test('what somebody reads is kept while the lines pour in', async () => {
  const { watch, calls } = made()
  watch.open(); await turn(); calls[0].open(); calls[0].say('lines', { lines: many(1, 400) }); watch.reading(300)
  for (let i = 1; i < 50; i += 1) calls[0].say('lines', { lines: many(i * 400 + 1, i * 400 + 400) })
  assert.ok(numbers(watch.get().book).includes(300)); assert.equal(watch.get().book.lines.length, 5000)
  watch.reading(null); calls[0].say('lines', { lines: many(20_001, 20_400) }); assert.ok(!numbers(watch.get().book).includes(300))
})

/* ── The script as a whole ── */
const pc = (script, more = {}) => ({ on: true, seenAt: new Date(at(14, 2)).toISOString(), watcher: true, startsWithWindows: true, script: script && { state: 'running', since: new Date(at(14, 2)).toISOString(), starter: true, job: null, ...script }, programs: [{ name: 'pictures', label: 'Pictures', state: 'running', work: [{ kind: 'video', progress: 0.3 }] }, { name: 'learning', label: 'ML', state: 'running', work: [{ kind: 'training' }] }], ...more })
test('the row of the script: what it says, and the buttons that work', () => {
  const now = at(14, 30)
  assert.equal(scriptOf(pc(null)), null, 'an older script'); assert.equal(scriptOf(pc(undefined)), null, 'an older server'); assert.equal(scriptOf(pc({}, { on: false })), null)
  assert.equal(scriptOf(pc({ state: 'stopped' }), now)[0], 'Shut down since 14:02'); assert.equal(scriptOf(pc({ state: 'silent' }))[0], 'Doesn\'t answer'); assert.equal(scriptOf(pc({}))[0], 'Running')
  assert.deepEqual(scriptCan(pc({})), ['restart', 'stop']); assert.deepEqual(scriptCan(pc({ state: 'stopped' })), ['start']); assert.deepEqual(scriptCan(pc({ state: 'silent' })), ['restart', 'stop'])
  assert.deepEqual(scriptCan(pc({ state: 'silent', starter: false })), [], 'nobody there who could do it'); assert.deepEqual(scriptCan(pc({ state: 'stopped', starter: false })), []); assert.deepEqual(scriptCan(pc({ state: 'stopping' })), []); assert.deepEqual(scriptCan(pc({ job: 'x' })), []); assert.deepEqual(scriptCan(pc({}, { on: false })), [])
})
test('what an order came to, in words: the server only says that it is done', () => {
  assert.equal(cameTo('restart'), 'It runs again.'); assert.equal(cameTo('start'), 'It runs.'); assert.equal(cameTo('stop', false), 'Everything ended in order.'); assert.equal(cameTo('stop', true), 'Everything was ended at once.'); assert.equal(cameTo(null), undefined)
})
test('only the small starter is heard: nobody claims to know how the programs are', () => {
  const quiet = pc({}, { watcher: false }), [one] = quiet.programs
  assert.equal(unheard(quiet), true); assert.deepEqual(canDo(quiet, { ...one, state: 'stopped' }), [], 'no "Start" for what may be running'); assert.deepEqual(canAll(quiet), []); assert.match(standing(quiet).text, /hasn't said anything for a moment/); assert.deepEqual(scriptCan(quiet), ['restart', 'stop'])
  for (const x of [pc({}), pc({ state: 'stopped' }, { watcher: false }), pc({}, { watcher: false, on: false }), pc(null, { watcher: false }), pc(undefined, { watcher: false })]) assert.ok(!unheard(x))
  assert.deepEqual(canDo(pc(null, { watcher: false }), one), ['start'], 'an older script: as before')
})
test('shut down and no connection are never mixed up', () => {
  const head = (script, more) => standing(pc(script, { on: false, ...more }), () => 'then').head
  assert.match(head({ state: 'stopped', since: new Date().toISOString() }), /^Shut down since \d\d:\d\d$/); assert.match(head({ state: null, since: null }, { seenAt: new Date().toISOString() }), /^No connection since \d\d:\d\d$/); assert.match(head(null, { seenAt: new Date().toISOString() }), /^No connection since/)
  assert.match(standing(pc({ state: null }, { on: false }), () => '').text, /can't be known which one/); assert.equal(head(undefined), 'The PC is off or asleep', 'an older server'); assert.equal(standing(pc({})).head, 'The PC is on')
})
test('a shutdown that could lock somebody out asks twice and suggests a restart', () => {
  const safe = pcOrder('stop', 'script', 'normal', pc({}))
  assert.equal(comesBack(pc({})), true); assert.equal(safe.word, null); assert.equal(safe.instead, null); assert.match(safe.after, /^It can be started again from here/)
  for (const x of [pc({}, { startsWithWindows: false }), pc({}, { startsWithWindows: null }), pc({ starter: false }), pc({ starter: null })]) { const o = pcOrder('stop', 'script', 'normal', x); assert.equal(o.word, 'shut down'); assert.equal(o.instead, 'Restart instead'); assert.match(o.after, /start\.bat/); assert.equal(pcOrder('restart', 'script', 'normal', x).word, null) }
})
test('the question about the script: in order or by force, and what becomes of the work', () => {
  const calm = pcOrder('restart', 'script', 'normal', pc({})), hard = pcOrder('restart', 'script', 'force', pc({}))
  assert.deepEqual(calm.pc, { do: 'restart', program: 'script', mode: 'normal' }); assert.deepEqual(calm.names, ['script']); assert.deepEqual(calm.modes.map((m) => m[1]), ['Restart', 'Force restart']); assert.equal(calm.ok, 'Restart'); assert.match(calm.list[0].note, /goes back in line/)
  assert.equal(hard.pc.mode, 'force'); assert.equal(hard.ok, 'Force restart'); assert.equal(hard.look, 'danger'); assert.match(hard.list[0].note, /begins again from its start/); assert.match(hard.list[1].note, /last kept/); assert.match(hard.after, /^Only what wasn't saved yet is lost/)
  const silent = pcOrder('restart', 'script', 'normal', pc({ state: 'silent' })); assert.equal(silent.pc.mode, 'force'); assert.ok(!silent.modes, 'in order it can\'t be done, so there is nothing to choose'); assert.match(silent.after, /^Everything ends at once/)
  const again = pcOrder('stop', 'script', 'force', pc({ job: 'x', state: 'stopping' })); assert.ok(!again.modes, 'nor a second time while it is being done'); assert.equal(again.ok, 'Force shutdown')
  assert.deepEqual(pcOrder('start', 'script', 'force', pc({ state: 'stopped' })).pc, { do: 'start', program: 'script', mode: 'normal' })
})
