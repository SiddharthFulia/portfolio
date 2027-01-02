// Looking after the server from the settings, what can be tested without a browser:
//   node --test scripts/test-care.mjs
// The page itself, with a server that pretends: scripts/test-care-browser.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { follow } from '../src/components/settings/care/follow.js'
import { failureIn, patiently, withKeyOfNow } from '../src/api/careAnswer.js'
import * as R from '../src/components/settings/care/rules.js'

const GB = 1024 ** 3, MB = 1024 ** 2
const item = (id, sizeBytes, can = true) => ({ id, label: id, sizeBytes, can })
const turn = () => new Promise((go) => setImmediate(go))

test('sizes are short, and never say nothing where there is something', () => {
  assert.equal(R.size(3.7 * GB), '3.7 GB'); assert.equal(R.size(15.06 * GB), '15.1 GB'); assert.equal(R.size(1023 * MB), '1 GB'); assert.equal(R.size(96 * MB), '96 MB')
  assert.equal(R.size(400), 'under 1 MB'); assert.equal(R.size(0), '0 MB'); assert.equal(R.size(null), 'size not known')
})

test('the button says what really gets free', () => {
  assert.equal(R.free([item('a', 7.4 * GB), item('b', 3.7 * GB)]), 'Free 11.1 GB')
  assert.equal(R.free([item('a', GB), item('b', null)]), 'Free 1 GB or more')
  assert.equal(R.free([item('a', null)]), 'Clean'); assert.equal(R.free([item('a', null), item('b', null)]), 'Clean 2 things')
})

test('a thing stands in exactly one place: its row, or what is left over', () => {
  const items = [...Object.keys(R.ROW_OF).map((id) => item(id, GB)), item('something-new', GB), item('journal-empty', 0)], rows = ['caches', 'ollama']
  const seen = [...rows.flatMap((r) => R.itemsOf(r, items)), ...R.leftOver(rows, items)].map((i) => i.id)
  assert.equal(new Set(seen).size, seen.length); assert.equal(seen.length, items.length - 1, 'only what is empty has no line')
  for (const id of Object.keys(R.ROW_OF)) assert.ok(R.WHAT[id], `${id} says what goes`)
})

test('what was cleaned after the measurement is gone, what was cleaned before or not to the end is not', () => {
  const result = { measuredAt: '2027-01-01T12:00:00Z', tookMs: 60_000 }
  const job = (ids, endedAt, end = 'done') => ({ kind: 'clean', ids, endedAt, end })
  assert.deepEqual([...R.goneSince(result, [job(['a'], '2027-01-01T12:05:00Z'), job(['b'], '2027-01-01T11:00:00Z'), job(['c'], '2027-01-01T12:06:00Z', 'failed'), job(['d'], '2027-01-01T11:59:30Z')])], ['a', 'd'], 'd ended while the disk was being measured')
  assert.equal(R.goneSince(null, [job(['a'], '2027-01-01T12:05:00Z')]).size, 0)
})

test('measured again after a cleaning, once, and not for a job from before', () => {
  const jobs = [{ id: 'r', kind: 'restart', end: 'done', endedAt: '2027-01-01T13:00:00Z' }, { id: 'c', kind: 'clean', end: 'failed', endedAt: '2027-01-01T12:05:00Z' }]
  const at = (measuredAt, more) => ({ supported: true, startedAt: null, result: measuredAt && { measuredAt, tookMs: 1000 }, ...more })
  assert.equal(R.measureAfter(at('2027-01-01T12:00:00Z'), jobs), 'c'); assert.equal(R.measureAfter(at('2027-01-01T12:30:00Z'), jobs), null)
  assert.equal(R.measureAfter(at('2027-01-01T12:00:00Z', { startedAt: 'x' }), jobs), null, 'one is at work already')
  assert.equal(R.measureAfter(at(null), jobs), null, 'nobody asked for a measurement yet'); assert.equal(R.measureAfter(at(null), jobs, 'c'), 'c', 'but this one ended here')
})

test('questions: only what can\'t come back needs a word, and all of it stands in the list', () => {
  assert.equal(R.cleanOrder([item('pip-cache', GB)]).word, null); assert.equal(R.cleanOrder([item('pip-cache', GB), item('ollama', GB)]).word, 'ollama')
  const others = /program of yours .* isn't found\. Its models can't be brought back\./
  assert.equal(R.cleanOrder([item('pip-cache', GB)]).after, 'This can\'t be undone.'); assert.match(R.cleanOrder([item('ollama', GB)]).after, others)
  assert.match(R.cleanOrder([item('pip-cache', GB), item('ollama', GB)]).after, others); assert.match(R.cleanOrder([item('pip-cache', GB), item('ollama', GB)]).after, /^This can't be undone\./)
  assert.deepEqual(R.cleanOrder([item('pip-cache', GB), item('npm-cache', MB)]).ids, ['pip-cache', 'npm-cache'])
  const version = { id: 'abcdefghij', title: 'Old', at: '2027-01-01', newest: { id: 'klmnopqrst', title: 'New', at: '2027-01-01', behind: 1 } }
  const deploy = R.deployOrder(version, 1); assert.equal(deploy.word, 'deploy'); assert.equal(deploy.again, undefined); assert.match(deploy.after, /One person is playing/); assert.equal(deploy.list[1].value, '1 change newer')
  assert.equal(R.deployOrder(version, 0, true).again, true); assert.equal(R.deployOrder({ ...version, newest: null }, null).list.length, 1)
  const all = R.restartOrder(['all'], [{ name: 'sid-be' }, { name: 'x' }], 3); assert.deepEqual(all.ids, ['all']); assert.equal(all.list.length, 2); assert.match(all.after, /3 people/)
  assert.doesNotMatch(R.restartOrder(['x'], [], 3).after, /people/, 'the games don\'t notice that one')
  assert.equal(R.trashOrder({ key: 'k', name: 'n' }).word, null); assert.equal(R.emptyOrder([{ key: 'k', name: 'n', sizeBytes: GB }]).word, 'empty')
})

test('no text has a long dash, a hole or a wrong number', () => {
  const jobs = ['clean', 'restart', 'deploy', 'trash', 'untrash', 'empty-trash', 'new'].flatMap((kind) => [[], ['all'], ['ollama'], ['a', 'b']].flatMap((ids) => ['done', 'failed'].flatMap((end) => [0, null, GB].map((freedBytes) => ({ kind, ids, end, freedBytes })))))
  const texts = jobs.flatMap((j) => [R.jobTitle(j), R.jobEnd(j), R.jobDid(j)]).concat([0, 1, 2, 1200, null].map(R.playingSays), Object.values(R.WHAT), Object.values(R.DOES), ['WRONG_PASSWORD', 'TOO_MANY', 'TRIES', 'CARE_KEY', 'BUSY', 'AWAY', 'OFFLINE', 'VAULT', 'OLD', 'UNSURE', 'x'].map((code) => R.trouble({ code })), [1, 200].flatMap((s) => jobs.map((j) => R.awaySays(j, s).text)))
  for (const t of texts.filter((x) => x !== null)) { assert.ok(t.length > 3, JSON.stringify(t)); assert.doesNotMatch(t, /[\u2013\u2014]|undefined|null|NaN|\b1 (people|changes|things)\b/, t) }
})

test('the end of a job is called what the server says it was', () => {
  assert.equal(R.jobEnd({ kind: 'deploy', end: 'failed', code: 'WENT_BACK' }), 'The deploy went back to the version from before'); assert.equal(R.jobEnd({ kind: 'deploy', end: 'done', code: 'NOTHING_NEW' }), 'There was nothing newer to deploy')
  assert.equal(R.jobEnd({ kind: 'clean', ids: ['a', 'b'], end: 'failed', code: 'NOT_ALL', freedBytes: 2 ** 31 }), 'Not all of it worked, 2 GB got free'); assert.equal(R.jobEnd({ kind: 'clean', ids: ['a'], end: 'failed', code: 'DIED' }), 'The cleaning didn\'t finish')
  assert.ok(R.brokeOff({ code: 'DIED' })); assert.ok(!R.brokeOff({ code: 'WENT_BACK' }))
})
test('a process is only called running while that is known', () => {
  const all = { kind: 'restart', ids: ['all'] }, one = { kind: 'restart', ids: ['face-service'] }
  const begun = { step: 'sid-be', say: 'It is being restarted.' }, back = { step: 'sid-be', say: 'It answers again.', ok: true }, other = { step: 'sid-be-editor', say: 'It is being restarted.' }
  assert.equal(R.unsure('sid-be', all, null, [{ step: 'wait' }]), null, 'it still runs while it waits'); assert.equal(R.unsure('sid-be', all, null, [other]), null, 'its turn comes later'); assert.equal(R.unsure('sid-be', all, 1, [begun]), 'Restarting'); assert.equal(R.unsure('sid-be', all, null, [begun, back, { step: 'after' }]), null, 'it runs again, though the job goes on'); assert.equal(R.unsure('sid-be', all, null, [{ step: 'force' }]), 'Restarting')
  assert.equal(R.unsure('sid-be', { kind: 'deploy' }, null, [{ step: 'files' }]), null); assert.equal(R.unsure('sid-be', { kind: 'deploy' }, null, [{ step: 'programs' }]), 'Restarting'); assert.equal(R.unsure('face-service', { kind: 'deploy' }, null, [{ step: 'programs' }]), null)
  const stays = [{ step: 'sid-be', say: 'It was stopped on purpose, so it stays that way.' }]; assert.equal(R.unsure('sid-be', all, null, stays, 'stopped'), null, 'stopped on purpose: it stays that way'); assert.equal(R.unsure('sid-be', all, null, [{ step: 'force' }], 'stopped'), null); assert.equal(R.unsure('sid-be', { kind: 'restart', ids: ['sid-be'] }, null, [begun], 'stopped'), 'Restarting', 'asked for by name it is started')
  assert.equal(R.unsure('sid-be', one, null, [begun]), null); assert.equal(R.unsure('sid-be', one, 1), 'Not known now')
  assert.equal(R.unsure('sid-be', { kind: 'deploy' }, null), null); assert.equal(R.unsure('sid-be', { kind: 'deploy' }, 1), 'Not known now'); assert.equal(R.unsure('sid-be', { ...all, end: 'done' }, null), null); assert.equal(R.unsure('sid-be', null, null), null)
})
test('only a restart of the API is called a restart', () => {
  const head = (kind, ids, s) => R.awaySays({ kind, ids }, s).head
  assert.match(head('deploy', [], 5), /restarting/); assert.match(head('restart', ['all'], 5), /restarting/); assert.match(head('restart', ['sid-be'], 5), /restarting/)
  assert.match(head('clean', ['pip-cache'], 5), /No connection/); assert.match(head('restart', ['face-service'], 5), /No connection/)
  assert.equal(R.awaySays({ kind: 'deploy' }, 119).late, false); assert.equal(R.awaySays({ kind: 'deploy' }, 120).late, true)
})

const HELD = { TOO_MANY_OPEN: { status: 429, retryAfterMs: 1234 }, FAILED: { status: 500 } } // answers, not silence
/* ── Following a job ── every connection is a list of what happens on it */
function play(connections, more = {}) {
  const said = [], asked = [], pauses = []
  let time = 0
  const error = (code) => Object.assign(new Error(code), { code, ...(HELD[code]) })
  const f = follow({
    read: async (after, { onOpen, onEvent }) => {
      asked.push(after)
      const now = connections.shift()
      if (!now) return new Promise(() => {})
      if (typeof now === 'string') throw error(now)
      onOpen(); now.forEach((x) => (x === 'drop' ? null : onEvent(x)))
      if (now.includes('drop')) throw error('AWAY')
    },
    onLine: (l) => said.push(l.n), onAway: (s) => said.push(s === null ? 'back' : `away since ${s}`), onHeld: (e) => said.push(e ? `held ${e.code}` : 'heard again'), onEnd: (l) => said.push(l.end), onGone: (e) => said.push(e.code),
    now: () => time, pause: (go, ms) => { pauses.push(ms); time += ms; return setImmediate(go) }, unpause: clearImmediate, ...more,
  })
  return { said, asked, pauses, f, settle: async () => { for (let i = 0; i < 60; i++) await turn() } }
}

test('a stream that drops goes on where it was, and nobody has to hear of it', async () => {
  const p = play([[{ n: 1 }, { n: 2 }, 'drop'], [{ n: 2 }, { n: 3 }, { n: 4, end: 'done' }]])
  await p.settle(); assert.deepEqual(p.said, [1, 2, 3, 'done']); assert.deepEqual(p.asked, [0, 2])
})
test('a restart: away from the first try without an answer, then back, every line once', async () => {
  const p = play([[{ n: 1 }], 'AWAY', 'AWAY', 'UNKNOWN', [{ n: 2 }, { n: 3, end: 'done' }]])
  await p.settle(); assert.deepEqual(p.said, [1, 'away since 300', 'back', 2, 'done']); assert.deepEqual(p.asked, [0, 1, 1, 1, 1])
})
test('it never gives up by itself, and asks more rarely after two minutes', async () => {
  const p = play(Array(70).fill('AWAY').concat([[{ n: 1, end: 'failed' }]]))
  for (let i = 0; i < 8; i++) await p.settle()
  assert.deepEqual(p.said, ['away since 0', 'back', 'failed']); assert.equal(p.pauses[0], 2000); assert.equal(p.pauses.at(-1), 5000)
})
test('connections that open and say nothing are not asked for in a rush', async () => {
  const p = play([[], [], [], [{ n: 1, end: 'done' }]]); await p.settle(); assert.deepEqual(p.pauses, [2000, 2000, 2000]); assert.deepEqual(p.said, ['done'])
})
test('a server that answers, but not with the lines, is not called away', async () => {
  const p = play(['TOO_MANY_OPEN', 'FAILED', [{ n: 1 }, { n: 2, end: 'done' }]])
  await p.settle(); assert.deepEqual(p.said, ['held TOO_MANY_OPEN', 'held FAILED', 'heard again', 1, 'done']); assert.deepEqual(p.pauses.slice(0, 2), [1234, 5000])
})
test('back after a restart, but too many listen: back is said first', async () => {
  const p = play([[{ n: 1 }], 'AWAY', 'TOO_MANY_OPEN', [{ n: 2, end: 'done' }]])
  await p.settle(); assert.deepEqual(p.said, [1, 'away since 300', 'back', 'held TOO_MANY_OPEN', 'heard again', 'done'])
})
test('a deploy can be asked for when the version isn\'t known', () => { assert.deepEqual(R.deployOrder(null, null).list, []); assert.ok(!/null|undefined/.test(R.deployOrder(null, null).after)) })
test('a job that has not said yet what it is about has a true name all the same', () => { assert.equal(R.jobTitle({ kind: 'clean', ids: [] }), 'Cleaning the disk'); assert.equal(R.jobTitle({ kind: 'clean' }), 'Cleaning the disk') })
test('a process between two starts is on its way, not stopped and no error, until PM2 has given up', () => { assert.equal(R.statusOf('waiting restart'), 'Starting again'); for (const s of ['waiting restart', 'launching']) assert.equal(R.wellOf(s), 'now'); assert.equal(R.wellOf('online'), true); for (const s of ['errored', 'stopped', undefined]) assert.equal(R.wellOf(s), false) })
test('little room is said from 2 GB downwards, and never as a number that makes no sense', () => {
  const GB = 1024 ** 3, says = (freeBytes) => R.fullSays({ freeBytes, sizeBytes: 97 * GB })
  assert.equal(says(1.8 * GB), 'Only 1.8 GB are free. Clean something before it is full: on a full disk a restart may not come back.')
  assert.equal(says(2 * GB), null); assert.equal(R.fullSays(null), null); assert.equal(R.fullSays(undefined), null); assert.equal(R.fullSays({ freeBytes: null }), null)
  assert.match(says(884 * 1024), /^Less than 1 MB is free\./); assert.match(says(0), /^The disk is full\./); assert.match(says(1024 ** 2), /^Only 1 MB is free\./)
})
test('a restart that changed nothing does not speak of a deploy', () => {
  const end = (kind, code) => R.jobEnd({ kind, code, ids: ['all'], end: 'failed' })
  assert.equal(end('restart', 'NO_ROOM'), 'Nothing was restarted, the disk is too full'); assert.equal(end('deploy', 'NO_ROOM'), 'Nothing was deployed, the disk is too full')
  assert.equal(end('restart', 'NOT_READY'), 'Nothing was restarted'); assert.equal(end('deploy', 'NOT_READY'), 'Nothing was deployed'); assert.equal(end('restart', 'NOT_UP'), 'Not everything came up again'); assert.equal(end('restart', 'toString'), 'The restart didn\'t work')
})
test('what the measurement can\'t see is told once, and only what is known', () => {
  const GB = 1024 ** 3, folders = [{ path: '/var/lib/docker', sizeBytes: 4 * GB }, { path: '/root', sizeBytes: 1 * GB }], docker = { sizeBytes: 3.9 * GB, unusedBytes: 1.5 * GB }
  for (const none of [null, undefined, {}, { folders: [], held: [], docker: null }, { folders: [], held: null, docker: null }]) assert.equal(R.hiddenSays(none), null)
  const all = R.hiddenSays({ folders, docker, held: [{ program: 'node', sizeBytes: 1 * GB }] }); assert.equal(all.title, 'What the measurement can\'t see: 6 GB', 'Docker lies in its folder and counts once')
  assert.equal(all.lines.length, 3); assert.equal(all.lines[0].note, 'Docker itself says that 1.5 GB of it is no longer used.'); assert.match(all.lines[2].name, /^Deleted files that node still has open$/)
  assert.equal(R.hiddenSays({ folders: [folders[1]], docker, held: null }).lines[1].name, 'Docker'); assert.match(R.hiddenSays({ folders: [{ path: '/root', sizeBytes: null }, folders[0]], held: [], docker: null }).title, /: 4 GB or more$/); assert.equal(R.hiddenSays({ folders: [{ path: '/root', sizeBytes: null }], held: [], docker: null }).title, 'What the measurement can\'t see')
})
test('whatever can be chosen stands in a row that is never folded away, or under "also to clean"', () => {
  const item = (id, sizeBytes, can = true) => ({ id, sizeBytes, can, why: can ? null : 'Not now.' })
  const items = [item('pip-cache', 5), item('site-logs', 1), item('journal', 3, false), item('apt-cache', 0), item('old-snaps', null), item('new-on-the-server', 7)]
  for (const rows of [['caches', 'pm2-logs', 'system-logs', 'home', 'system'], ['caches', 'system'], []]) {
    const seen = [...rows.filter((r) => R.keepsOpen(r, items)).flatMap((r) => R.itemsOf(r, items)), ...R.leftOver(rows, items)].map((i) => i.id).sort()
    assert.deepEqual(seen.filter((id) => items.find((i) => i.id === id).can), R.canGo(items).map((i) => i.id).sort(), 'just what can be chosen, each once'); assert.ok(seen.includes('journal') && !seen.includes('apt-cache'), 'with its reason, and nothing empty')
  }
  assert.ok(R.keepsOpen('home', [])); assert.ok(!R.keepsOpen('system', items)); assert.ok(R.keepsOpen('system-logs', [item('journal', 3, false)]), 'a reason counts')
})
test('a late answer doesn\'t bring back a job that has ended', () => {
  const late = { busy: { id: 'j1', kind: 'trash' }, root: true }, ended = new Set(['j1', 'j2'])
  assert.deepEqual(R.withoutEnded(late, ended), { busy: null, root: true }); assert.equal(R.withoutEnded(late, new Set(['j2'])), late, 'another one that has ended says nothing about it')
  assert.equal(R.withoutEnded(late, new Set(), [{ id: 'j1', end: 'done' }]).busy, null, 'the list knows the end, too'); assert.equal(R.withoutEnded(late, new Set(), [{ id: 'j1', end: null }]), late)
  const github = { busy: { id: null, kind: 'deploy' } }; assert.equal(R.withoutEnded(github, ended, []), github); assert.equal(R.withoutEnded(null, ended), null)
})
test('a failure is one, also when it comes with status 200', () => {
  assert.equal(failureIn({ status: true, message: 'OK', data: { items: [] } }), null); assert.equal(failureIn({ status: true, data: null }), null)
  assert.deepEqual(failureIn({ error: 'The server could not be asked just now.', code: 'FAILED' }), { code: 'FAILED', message: 'The server could not be asked just now.', data: null, retryAfterMs: null })
  assert.equal(failureIn({ error: 'It broke on the way.', code: 'FAILED', data: { items: [] } })?.code, 'FAILED', 'an error counts, whatever else came with it')
  assert.equal(failureIn({ error: true, code: 'CARE_KEY', message: 'Once more' }).message, 'Once more'); assert.equal(failureIn({ status: false, message: 'no', code: 'BUSY', data: { job: 1 } }).data.job, 1); for (const odd of [null, 'text', {}, { error: {} }]) assert.equal(failureIn(odd).code, 'UNKNOWN')
})
test('a cut off answer is asked for again quietly, a silent server is not waited for', async () => {
  const away = () => Object.assign(new Error(), { code: 'AWAY' }); let clock = 0, asked = []
  const run = (answers) => { clock = 0; asked = []; return patiently(async (left) => { asked.push([clock, left]); const [takes, what] = answers[asked.length - 1] ?? answers.at(-1); clock += takes; if (what instanceof Error) throw what; return what }, { most: 115_000, now: () => clock, pause: async (ms) => { clock += ms } }) }
  assert.equal(await run([[60_000, away()], [20_000, 'names']]), 'names'); assert.deepEqual(asked, [[0, 115_000], [62_000, 53_000]])
  await assert.rejects(run([[60_000, away()]]), { code: 'AWAY' }); assert.ok(clock <= 125_000 && asked.length === 2, `${clock} ${asked.length}`)
  await assert.rejects(run([[10, away()]]), { code: 'AWAY' }); assert.equal(asked.length, 4); assert.ok(clock < 10_000)
  await assert.rejects(run([[3000, Object.assign(new Error(), { code: 'CARE_KEY' })]]), { code: 'CARE_KEY' }); assert.equal(asked.length, 1, 'a word of the server is an answer')
})
test('a line says what it is about, if its step is a thing or a process', () => { assert.equal(R.aboutOf('pip-cache'), 'pip cache'); assert.equal(R.aboutOf('sid-be'), 'sid-be'); for (const no of ['start', 'packages', 'constructor', undefined]) assert.equal(R.aboutOf(no), null) })
test('the same order is known again, another one and a deploy of GitHub are not', () => {
  const mine = { kind: 'clean', ids: ['journal', 'pip-cache'] }
  assert.ok(R.sameOrder({ id: 'a', kind: 'clean', ids: ['pip-cache', 'journal'] }, mine)); assert.ok(R.sameOrder({ id: 'a', kind: 'deploy' }, { kind: 'deploy', ids: [] }))
  assert.ok(!R.sameOrder({ id: 'a', kind: 'clean', ids: ['journal'] }, mine)); assert.ok(!R.sameOrder({ id: null, kind: 'deploy', ids: [] }, { kind: 'deploy', ids: [] }))
})
test('what the page knows has its own short name, the rest keeps that of the server', () => {
  const { items } = R.withNames({ items: [{ id: 'pip-cache', label: 'Cache of pip' }, { id: 'new-thing', label: 'A new thing' }] })
  assert.deepEqual(items.map((i) => i.label), ['pip cache', 'A new thing']); assert.deepEqual(R.withNames({}).items, [])
})
test('a closed vault, a job nobody knows and an older server end it', async () => {
  for (const code of ['VAULT', 'NO_JOB', 'OLD']) { const p = play([code, [{ n: 1 }]]); await p.settle(); assert.deepEqual(p.said, [code]); assert.equal(p.asked.length, 1) }
})
test('stopped means silent', async () => {
  const p = play([[{ n: 1 }], [{ n: 2 }]]); await turn(); p.f.stop(); await p.settle(); assert.deepEqual(p.said.filter((x) => x === 2), [])
})

test('a refusal for an old key of the vault decides nothing once there is a new one', async () => {
  const no = (code = 'VAULT') => Object.assign(new Error(code), { code })
  const run = (keys, answers) => { let at = 0; const asked = []; return withKeyOfNow(() => keys[at], async () => { asked.push(keys[at]); const a = answers[asked.length - 1]; at = Math.min(at + 1, keys.length - 1); if (a instanceof Error) throw a; return a }).then((got) => ({ got, asked }), (e) => ({ code: e.code, asked })) }
  assert.deepEqual(await run(['old', 'new'], [no(), 'fine']), { got: 'fine', asked: ['old', 'new'] }, 'opened meanwhile: asked again')
  assert.deepEqual(await run(['old'], [no()]), { code: 'VAULT', asked: ['old'] }, 'the same key: it really is closed')
  assert.deepEqual(await run(['old', null], [no()]), { code: 'VAULT', asked: ['old'] }, 'closed meanwhile: nothing to ask with')
  assert.deepEqual(await run(['old', 'new'], [no('AWAY')]), { code: 'AWAY', asked: ['old'] }, 'another refusal is one')
  assert.deepEqual(await run(['old', 'new'], [no(), no()]), { code: 'VAULT', asked: ['old', 'new'] }, 'the new one is refused, too: that counts')
})
