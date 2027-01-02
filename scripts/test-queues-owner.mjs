// What Settings → Queues says: whether something is stuck, what the stream changes, and the log of an order.
// node --test scripts/test-queues-owner.mjs       In Chrome: scripts/test-queues-browser.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addLines, followLog, nowSays } from '../src/components/order/log.js'
import { addOne, addPage, apartSays, applyFrame, brokerSays, canEmpty, dayStart, emptied, emptyFails, emptyOrder, emptySays, factsOf, fits, isIdle, isLong, nothing, numberOf, outOrder, overall, pressSays, short, span, standing, timesOf, wayOf, whoSays } from '../src/components/settings/queues/say.js'

const NOW = new Date(2027, 0, 2, 15, 0).getTime(), MIN = 60_000, ago = (ms) => new Date(NOW - ms).toISOString()
const line = (more) => ({ queue: 'image', label: 'Pictures', where: 'PC', kind: 'picture', waiting: 0, working: 0, finishedToday: 0, failedToday: 0, typicalMs: 60_000, oldestAt: null, ...more })
const msg = (id, more) => ({ id, queue: 'image', label: 'Pictures', job: `41${id}`, state: 'queued', attempt: 0, queuedAt: ago((100 - id) * MIN), startedAt: null, finishedAt: null, tookMs: null, can: ['out'], ...more })
const ids = (s) => s.items.map((m) => m.id)

test('stuck: something waits, nobody works, and it lasts longer than it may', () => {
  const on = { on: true }, off = { on: false, lastSeenAt: ago(180 * MIN) }
  const tone = (l, pc) => standing(line(l), NOW, pc).tone
  assert.equal(tone({ waiting: 2, oldestAt: ago(11 * MIN) }, on), 'bad'); assert.equal(tone({ waiting: 2, oldestAt: ago(9 * MIN) }, on), 'wait'); assert.equal(tone({ waiting: 2, working: 1, oldestAt: ago(11 * MIN) }, on), 'now')
  assert.equal(tone({ where: 'server', waiting: 1, oldestAt: ago(3 * MIN) }), 'bad'); assert.equal(tone({ where: 'server', waiting: 1, oldestAt: ago(MIN) }), 'wait'); assert.equal(tone({}), 'none')
  assert.match(standing(line({ waiting: 1, oldestAt: ago(11 * MIN) }), NOW, on).why, /^1 job waits, the oldest for 11 min, and nobody takes it\. The PC is on, but its program doesn't fetch them\.$/)
  assert.match(standing(line({ waiting: 3, oldestAt: ago(120 * MIN) }), NOW, off).why, /3 jobs wait, the oldest for 2 h.*last heard of 3 h ago/); assert.match(standing(line({ where: 'server', waiting: 1, oldestAt: ago(11 * MIN) }), NOW, off).why, /program for it/)
  assert.equal(standing(line({ waiting: 1, oldestAt: ago(MIN) }), NOW, off).word, 'Waits for the PC')
})
test('most fails, or it is slow', () => {
  assert.equal(standing(line({ failedToday: 3, finishedToday: 2 }), NOW).word, 'Most of it fails'); assert.equal(standing(line({ failedToday: 3 }), NOW).word, 'Everything fails'); assert.equal(standing(line({ failedToday: 2 }), NOW).tone, 'none'); assert.equal(standing(line({ failedToday: 5, finishedToday: 50 }), NOW).tone, 'none')
  assert.equal(standing(line({ waiting: 2, working: 1, oldestAt: ago(40 * MIN) }), NOW).tone, 'slow'); assert.equal(standing(line({ waiting: 2, working: 1, oldestAt: ago(40 * MIN), typicalMs: 20 * MIN }), NOW).tone, 'now'); assert.equal(standing(line({ waiting: 2, working: 1, oldestAt: ago(20 * MIN), typicalMs: 1000 }), NOW).tone, 'now')
  assert.equal(standing(line({ waiting: 1, working: 3, places: 3 }), NOW).word, 'All places taken')
})
test('the whole at one glance', () => {
  const stuck = line({ waiting: 2, oldestAt: ago(60 * MIN) }), other = line({ queue: 'agents', label: 'Chat', where: 'server', waiting: 1, oldestAt: ago(5 * MIN) })
  assert.equal(overall([line()], NOW).head, 'All quiet'); assert.deepEqual([overall([line({ working: 2, waiting: 1, oldestAt: ago(MIN) })], NOW)].map((o) => [o.head, o.text]), [['Everything moves', '2 at work, 1 waiting.']])
  assert.equal(overall([stuck, line()], NOW, { on: true }).head, 'Pictures: stuck'); assert.equal(overall([stuck, other], NOW, { on: true }).head, '2 queues are stuck')
  const off = overall([stuck, { ...stuck, queue: 'video', waiting: 1, oldestAt: ago(90 * MIN) }], NOW, { on: false, lastSeenAt: ago(200 * MIN) }); assert.equal(off.head, 'The PC is off'); assert.match(off.text, /^3 jobs wait for it, the oldest for 1 h 30 min\./); assert.equal(off.bad.length, 0)
  assert.equal(overall([stuck, other], NOW, { on: false }).head, '2 queues are stuck', 'the chat has nothing to do with the PC'); assert.equal(overall([line({ failedToday: 4 })], NOW).head, 'Pictures: everything fails')
  assert.equal(isIdle(line()), true); for (const k of ['waiting', 'working', 'finishedToday', 'failedToday']) assert.equal(isIdle(line({ [k]: 1 })), false)
})
test('the PC is on, but one of its programs isn\'t running', () => {
  const pc = { on: true, runs: { picture: false, video: true } }, l = line({ waiting: 1, oldestAt: ago(MIN) })
  assert.equal(standing(l, NOW, pc).word, 'Waits for its program'); assert.equal(standing({ ...l, queue: 'video', kind: 'video' }, NOW, pc).word, 'Waiting'); assert.match(standing({ ...l, oldestAt: ago(11 * MIN) }, NOW, pc).why, /the program for this isn't running\.$/)
  assert.match(whoSays(l, pc, NOW), /it is on, but the program for this isn't running$/); assert.deepEqual([overall([l], NOW, pc)].map((o) => [o.tone, o.head, o.text]), [['slow', 'A program isn\'t running', '1 job waits for it.']])
  assert.equal(overall([l], NOW, { on: false }).head, 'The PC is off', 'also before it is stuck'); assert.equal(standing({ ...l, where: 'server' }, NOW, pc).word, 'Waiting')
})
test('the small print of a line and of a log', () => {
  assert.equal(standing(line({ working: 1, places: 3, waiting: 1, oldestAt: ago(MIN) }), NOW).word, 'At work'); assert.equal(standing(line({ working: 3, places: 3 }), NOW).word, 'At work', 'nobody waits for a place')
  assert.equal(brokerSays({ ready: 3, unacked: 1, total: 4 }), 'The broker counts 3 ready and 1 unacknowledged, 4 in total.'); assert.equal(brokerSays(null), null)
  assert.equal(outOrder(msg(1, { state: 'processing' }), NOW).ok, 'Stop it'); assert.equal(outOrder(msg(1), NOW).ok, 'Take it out')
  assert.equal(fits(msg(1), { q: '41' }), true); assert.equal(fits(msg(1), { q: '1' }), false, 'the beginning of a number, as the server looks for it')
  assert.equal(nowSays('queued', [{ n: 2, step: 'line', before: 0 }]).word, 'Waiting in line'); assert.equal(nowSays('processing', [{ n: 4, step: 'work', part: 1 }]).word, 'Being made')
  assert.deepEqual(addLines([{ n: 1 }, { n: 4 }], [{ n: 2 }]).map((l) => l.n), [1, 2, 4])
})
test('a line that keeps its messages for a short time says so, and one that stands apart is named', () => {
  const HOUR = 60 * MIN; assert.equal(nothing('finished'), 'Nothing was finished in the last 14 days.'); assert.equal(nothing('failed', null), 'Nothing has failed in the last 14 days.'); assert.equal(nothing(''), 'There are no messages.')
  assert.deepEqual([HOUR, 6 * HOUR, 72 * HOUR].map((ms) => nothing('stopped', ms)), ['Nothing was stopped in the last hour.', 'Nothing was stopped in the last 6 hours.', 'Nothing was stopped in the last 3 days.']); assert.equal(nothing('', HOUR), 'Nothing came in the last hour.'); assert.equal(nothing('queued', HOUR), 'Nothing waits.')
  assert.equal(apartSays([line(), line({ apart: false })]), null); assert.equal(apartSays([line(), line({ label: 'Programs of visitors', apart: true })]), 'Programs of visitors aren\'t in here. Choose that queue to see them.')
  assert.equal(apartSays([line({ label: 'A', apart: true }), line({ label: 'B', apart: true }), line({ label: 'C', apart: true })]), 'A, B and C aren\'t in here. Choose one of them to see them.')
  assert.deepEqual(factsOf({ kind: 'Submit', language: 'Python 3.14', model: null, size: null, seconds: null }), [['Kind', 'Submit'], ['Language', 'Python 3.14']]); assert.deepEqual(factsOf({ model: 'wan-2.2' }), [['Model', 'wan-2.2']])
})
test('a long number is shown by its end', () => { assert.equal(numberOf('41899'), 'Number 41899'); assert.equal(numberOf('mesh_1798837813855_e50f11c6'), 'Number …e50f11c6') })
test('who works there is never "nobody" for the PC', () => {
  assert.equal(whoSays(line(), { on: true }, NOW), 'The PC fetches from here, it is on'); assert.equal(whoSays(line(), { on: false, lastSeenAt: ago(5 * MIN) }, NOW), 'The PC fetches from here, last seen 5 min ago'); assert.equal(whoSays(line({ where: 'server', places: 1 }), null, NOW), 'This server, one at a time')
})

test('the stream: the whole first, then what changes', () => {
  let s = applyFrame({ lines: null, items: null }, { whole: true, lines: [line(), line({ queue: 'video' })], items: [msg(3), msg(2)], next: 'c', pc: { on: true } })
  assert.deepEqual(ids(s), [3, 2]); assert.equal(s.next, 'c'); assert.equal(s.pc.on, true)
  s = applyFrame(s, { lines: [line({ waiting: 5 })], items: [msg(4), msg(2, { state: 'processing', attempt: 1 })], gone: [3] })
  assert.deepEqual(ids(s), [4, 2]); assert.equal(s.items[1].state, 'processing'); assert.deepEqual(s.lines.map((l) => [l.queue, l.waiting]), [['image', 5], ['video', 0]]); assert.equal(s.pc.on, true); assert.equal(s.next, 'c')
  s = applyFrame(s, { items: [msg(2, { state: 'queued', attempt: 0 })] }); assert.equal(s.items[1].state, 'processing', 'an older attempt is no news')
  assert.deepEqual(applyFrame(s, { lines: [line({ queue: 'new' })] }).lines.length, 3)
})
test('a line that broke and is back keeps the older pages that were fetched', () => {
  let s = applyFrame({ lines: null, items: null }, { whole: true, lines: [], items: [msg(9), msg(8)], next: 'a' }); s = addPage(s, { items: [msg(5), msg(4)], next: 'b' }); assert.deepEqual(ids(s), [9, 8, 5, 4])
  const back = applyFrame(s, { whole: true, lines: [], items: [msg(10), msg(9), msg(8)], next: 'x' }); assert.deepEqual(ids(back), [10, 9, 8, 5, 4]); assert.equal(back.next, 'b')
  const short_ = applyFrame(s, { whole: true, lines: [], items: [msg(10)], next: null }); assert.deepEqual(ids(short_), [10]); assert.equal(short_.next, null)
  assert.equal(addPage(s, { items: [] }).next, null)
})
test('the filter holds for what the stream brings', () => {
  const only = { queue: '', state: 'failed', q: '' }, s = { lines: [], items: [msg(1, { state: 'failed' })] }
  assert.deepEqual(ids(applyFrame(s, { items: [msg(2), msg(3, { state: 'failed' })] }, only)), [3, 1]); assert.deepEqual(ids(applyFrame(s, { items: [msg(1, { state: 'queued', attempt: 1 })] }, only)), [])
  assert.deepEqual(ids(addOne(s, msg(1, { state: 'queued', attempt: 1 }), only)), [])
  const q = { queue: '', state: '', q: '412' }, t = applyFrame({ lines: [], items: [msg(2)], next: 'z' }, { whole: true, lines: [], items: [msg(2, { state: 'processing', attempt: 1 }), msg(3)], next: 'n' }, q)
  assert.deepEqual(ids(t), [2]); assert.equal(t.items[0].state, 'processing'); assert.equal(t.next, 'z'); assert.equal(applyFrame({ lines: [], items: null }, { whole: true, items: [msg(2)] }, q).items, null, 'the answer to the search is still on its way')
})

test('words for times', () => {
  assert.deepEqual([59_000, 7 * MIN, 125 * MIN, 120 * MIN, 30 * 60 * MIN, 72 * 60 * MIN].map(short), ['under a minute', '7 min', '2 h 5 min', '2 h', '30 h', '3 days']); assert.deepEqual([500, 48_000, 120_000, 200_000, null].map(span), ['under a second', '48 s', '2 min', '3 min 20 s', null])
  assert.deepEqual(timesOf(msg(95), NOW), { when: 'since 14:55', long: 'waits for 5 min', tries: null, brief: 'for 5 min' }); assert.deepEqual(timesOf(msg(1, { state: 'failed', attempt: 3, queuedAt: ago(26 * 60 * MIN), startedAt: ago(26 * 60 * MIN), finishedAt: ago(25 * 60 * MIN), tookMs: 90_000 }), NOW), { when: '1 Jan, 14:00', long: 'took 1 min 30 s', tries: '3rd try', brief: '1 Jan, 14:00' })
  assert.equal(timesOf(msg(1, { queuedAt: ago(5000) }), NOW).brief, 'just now')
  assert.equal(dayStart(NOW), new Date(2027, 0, 2).getTime())
  assert.equal(isLong(msg(1, { state: 'processing', startedAt: ago(31 * MIN) }), line(), NOW), true); assert.equal(isLong(msg(1, { state: 'processing', startedAt: ago(31 * MIN) }), line({ typicalMs: 10 * MIN }), NOW), false)
  assert.equal(isLong(msg(1), line({ waiting: 1, oldestAt: ago(99 * MIN) }), NOW), true); assert.equal(isLong(msg(99), line({ waiting: 2, oldestAt: ago(99 * MIN) }), NOW), false, 'it came a minute ago'); assert.equal(isLong(msg(1), line({ waiting: 1, working: 1, oldestAt: ago(MIN) }), NOW), false)
})
test('the way of a message', () => {
  const way = (m) => wayOf(m, NOW).map((s) => `${s.name}${s.done ? '+' : ''}${s.on ? '*' : ''}${s.skipped ? '-' : ''} ${s.at}`.trim())
  assert.deepEqual(way(msg(95)), ['Received+ 14:55', 'In line* for 5 min', 'Taken', 'Done']); assert.deepEqual(way(msg(95, { state: 'processing', startedAt: ago(3 * MIN) })), ['Received+ 14:55', 'In line+ 2 min', 'Taken* 14:57', 'Done'])
  assert.deepEqual(way(msg(95, { state: 'failed', startedAt: ago(3 * MIN), finishedAt: ago(MIN) })), ['Received+ 14:55', 'In line+ 2 min', 'Taken+ 14:57', 'Failed+ 14:59']); assert.deepEqual(way(msg(95, { state: 'stopped', finishedAt: ago(MIN) })), ['Received+ 14:55', 'In line+ 4 min', 'Taken-', 'Stopped+ 14:59'])
})
test('the question says what is lost, and a press that came too late is no fault', () => {
  assert.equal(outOrder(msg(1), NOW).title, 'Take this out of the queue?'); assert.match(outOrder(msg(1, { state: 'processing', startedAt: ago(MIN) }), NOW).after, /lost/); assert.equal(outOrder(msg(1), NOW).free, true)
  assert.match(pressSays({ code: 'NOT_NOW' }, 'again'), /nothing to try again/); assert.match(pressSays({ code: 'NOT_NOW' }, 'out'), /over already/); assert.equal(pressSays({ code: 'AWAY' }, 'out'), null)
})

test('a whole queue is emptied: only where the server can, and the question says what happens to how many', () => {
  const can = (more) => canEmpty(line(more)); assert.equal(can({ waiting: 2, can: ['empty'] }), true); assert.equal(can({ waiting: 0, working: 3, can: ['empty'] }), false); assert.equal(can({ waiting: 2, can: [] }), false); assert.equal(can({ waiting: 2 }), false, 'a server from before')
  const q = (more) => { const o = emptyOrder(line(more)); return [o.list[0].name, o.list[0].note, o.after] }
  assert.deepEqual(q({ waiting: 1200, working: 2 }), ['1,200 orders wait', '2 at work, those go on', 'None of them will be made. Whoever ordered them reads that you took them out. You can only put them back one by one.'])
  assert.deepEqual(q({ waiting: 1 }), ['1 order waits', 'Nothing is at work', 'It won\'t be made. Whoever ordered it reads that you took it out. You can put it back later.']); assert.match(q({ waiting: 2, own: true })[2], /They can't be brought back\.$/); assert.match(q({ waiting: 1, own: true })[2], /It can't be brought back\.$/); assert.deepEqual(q({ working: 1 }), ['Nothing waits any more', '1 at work, that one goes on', 'So there is nothing to take out.'])
  const o = emptyOrder(line({ waiting: 2 })); assert.deepEqual([o.look, o.free, o.ok, o.title], ['danger', true, 'Empty it', 'Empty the queue "Pictures"?'])
})
test('emptied: numbers and list at once, and what is at work or in another queue stays', () => {
  const was = { lines: [line({ waiting: 2, working: 1 }), line({ queue: 'video', waiting: 1 })], items: [msg(1), msg(2), msg(3, { state: 'processing' }), msg(4, { queue: 'video' })], messages: true, pc: { on: true } }, answer = { out: 2, left: 0, line: line({ working: 1 }) }
  const all = emptied(was, 'image', answer, {}, NOW); assert.deepEqual(all.lines.map((l) => l.waiting), [0, 1]); assert.deepEqual(all.items.map((m) => [m.id, m.state]).sort(), [[1, 'stopped'], [2, 'stopped'], [3, 'processing'], [4, 'queued']]); assert.equal(all.pc.on, true); assert.equal(all.items.find((m) => m.id === 1).finishedAt, ago(0))
  assert.deepEqual(ids(emptied({ ...was, items: was.items.filter((m) => m.state === 'queued') }, 'image', answer, { state: 'queued' }, NOW)), [4]); assert.deepEqual(ids(emptied(was, 'image', { out: 1, left: 1, line: line({ waiting: 1 }) }, {}, NOW)).sort(), ids(was), 'which of them stayed only the stream knows'); assert.equal(emptied(was, 'image', { out: 1, left: 1 }, {}, NOW).items.every((m) => m.state !== 'stopped'), true)
  assert.equal(emptied(was, 'image', { out: 2 }, {}, NOW).lines[0].waiting, 2, 'an answer without the line changes no number'); assert.equal(emptied({ lines: [], items: null }, 'image', answer, {}, NOW).items.length, 0)
})
test('emptied: what became of it, and what stayed when it failed', () => {
  assert.deepEqual([[12, 0], [1, 0], [0, 0], [3, 2], [3, 1], [0, 2]].map(([out, left]) => emptySays(line(), { out, left, removed: out })), ['Pictures: 12 orders taken out.', 'Pictures: 1 order taken out.', 'Pictures: nothing was taken out, nothing waited any more.', 'Pictures: 3 orders taken out, 2 still wait.', 'Pictures: 3 orders taken out, 1 still waits.', 'Pictures: nothing was taken out, 2 still wait.'])
  const quiet = (out, more) => emptySays(line(more), { out, left: 0, removed: null }); assert.equal(quiet(2), 'Pictures: 2 orders taken out. The broker didn\'t answer, but the orders are out all the same.'); assert.doesNotMatch(quiet(0), /broker/); assert.doesNotMatch(quiet(2, { own: true }), /broker/, 'the chat has nothing at the broker'); assert.doesNotMatch(emptySays(line(), { out: 2 }), /broker/)
  for (const code of ['AWAY', 'UNKNOWN']) assert.match(emptyFails({ code, message: 'No.' }), /number above/); assert.match(emptyFails({ code: 'AWAY' }), /isn't clear yet/); assert.match(emptyFails({ code: 'NOT_NOW' }), /Nothing was taken out/); assert.match(emptyFails({ code: 'NO_LINE' }), /isn't there/); assert.match(emptyFails({ code: 'OFFLINE' }), /offline/)
})

/* ── The log of an order ── */
test('the log: each line once, and one that says how far it is goes on in its place', () => {
  const was = [{ n: 1, say: 'a' }, { n: 2, say: 'b', part: 0.1 }]; assert.deepEqual(addLines(was, [{ n: 3, say: 'c' }, { n: 2, say: 'b', part: 0.6 }, { say: 'no number' }]).map((l) => [l.n, l.part]), [[1, undefined], [2, 0.6], [3, undefined]])
})
test('the line that always stands there', () => {
  assert.equal(nowSays('queued', [{ step: 'line', before: 3 }]).word, 'Waiting in line, 3 before it'); assert.equal(nowSays('queued').word, 'Waiting in line'); assert.equal(nowSays('processing', [{ step: 'work', part: 0.42 }]).word, 'Being made, 42%')
  for (const [state, tone] of [['completed', 'good'], ['error', 'bad'], ['cancelled', 'none'], ['rendering', 'now'], ['anything', 'wait']]) assert.equal(nowSays(state).tone, tone)
})
test('the log is followed through a restart, from its last line on, and ends with its end', async () => {
  const asked = [], frames = [], away = [], turns = [
    (how) => { how.onOpen(); how.onEvent({ lines: [{ n: 1 }, { n: 2 }, { n: 3 }] }) }, () => { throw Object.assign(new Error(), { code: 'AWAY' }) }, () => { throw Object.assign(new Error(), { code: 'AWAY' }) },
    (how) => { how.onOpen(); how.onEvent({ lines: [{ n: 3 }, { n: 4 }], end: true }); how.onEvent({ lines: [{ n: 5 }] }) }]
  followLog({ read: async (since, how) => { asked.push(since); turns.shift()(how) }, onFrame: (f) => frames.push(f), onAway: (a) => away.push(a), pause: async () => {} })
  await new Promise((go) => setTimeout(go, 20)); assert.deepEqual(asked, [0, 3, 3, 3]); assert.equal(frames.length, 2); assert.deepEqual(away, [true, false]); assert.equal(turns.length, 0)
})
test('too many streams are open: the log is asked for now and then instead', async () => {
  const asked = [], frames = [], pauses = [], away = [], answers = [{ lines: [{ n: 1 }] }, { lines: [{ n: 1 }, { n: 2 }], end: true }]
  followLog({ read: async () => { throw Object.assign(new Error(), { code: 'TOO_MANY', status: 429, retryAfterMs: 9000 }) }, ask: async (n) => { asked.push(n); return answers.shift() }, onFrame: (f) => frames.push(f), onAway: (a) => away.push(a), pause: async (ms) => { pauses.push(ms) } })
  await new Promise((go) => setTimeout(go, 10)); assert.deepEqual(asked, [0, 1]); assert.equal(frames.length, 2); assert.deepEqual(pauses, [9000]); assert.deepEqual(away, [])
})
test('a log that isn\'t there is asked for once, and one that is closed not again', async () => {
  for (const e of [{ status: 404 }, { code: 'NO_ORDER' }, { status: 403 }, { code: 'VAULT' }]) { let asked = 0, gone = 0; followLog({ read: async () => { asked += 1; throw Object.assign(new Error(), e) }, onFrame() {}, onGone: () => { gone += 1 }, pause: async () => {} }); await new Promise((go) => setTimeout(go, 5)); assert.deepEqual([asked, gone], [1, 1]) }
  let signal, asked = 0; const stop = followLog({ read: (_, how) => { asked += 1; signal = how.signal; return new Promise((go) => signal.addEventListener('abort', go)) }, onFrame() {}, pause: async () => {} }); stop(); await new Promise((go) => setTimeout(go, 5)); assert.equal(signal.aborted, true); assert.equal(asked, 1)
})
