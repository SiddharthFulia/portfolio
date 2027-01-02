// Looking after the server from the settings, what can be tested without a browser:
//   node --test scripts/test-care.mjs
// The page itself, with a server that pretends: scripts/test-care-browser.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { follow } from '../src/components/settings/care/follow.js'
import { failureIn, patiently, withKeyOfNow } from '../src/api/careAnswer.js'
import * as R from '../src/components/settings/care/rules.js'
import * as U from '../src/components/settings/care/unused.js'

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

/* ── What nobody uses ── */
const DAYS = (n) => new Date(Date.now() - n * 86_400_000).toISOString()
const thing = (id, sizeBytes, verdict, more = {}) => ({ id, label: id, sizeBytes, can: true, why: null, command: null, advice: verdict && { verdict, why: 'So it is.', usedBy: [], lastUsedAt: null, regrows: verdict === 'fine' }, ...more })
const answer = (items, ids = items.map((i) => i.id), more = {}) => ({ supported: true, rights: 'all', items, advice: { ids, bytes: 0, locked: { ids: [], bytes: 0 }, lookedAt: DAYS(0), looking: false }, ...more })
const names = (list) => list.map((i) => i.id)

test('recommended is only what was found to be good to go, can go, and is there, each once and the largest first', () => {
  const items = [thing('small', 5 * MB, 'fine'), thing('large', GB, 'remove'), thing('tiny', MB / 2, 'fine'), thing('doubt', GB, 'look'), thing('used', GB, 'keep'), thing('locked', GB, 'remove', { can: false }), thing('no-size', null, 'remove'), thing('no-word', GB, null), thing('not-said', GB, 'remove')]
  const care = answer(items, ['small', 'large', 'large', 'tiny', 'doubt', 'used', 'locked', 'no-size', 'no-word', 'nobody-knows'])
  assert.deepEqual(names(U.picksOf(care)), ['large', 'small']); assert.deepEqual(names(U.picksOf(care, new Set(['large']))), ['small'], 'what is gone is gone')
  for (const old of [null, {}, { supported: true, items }, { supported: true, items, advice: null }, { supported: false, items, advice: care.advice }]) { assert.deepEqual(U.picksOf(old), []); assert.equal(U.knows(old), false); assert.equal(U.standOf(old, []), 'old') }
})
test('chosen is what is recommended, until somebody says otherwise, and never a doubt by itself', () => {
  const all = [thing('a', GB, 'remove'), thing('b', GB, 'fine'), thing('c', GB, 'look')], picks = all.slice(0, 2), of = (touched) => [...U.chosenOf(all, picks, new Map(touched))]
  assert.deepEqual(of([]), ['a', 'b']); assert.deepEqual(of([['a', false], ['c', true]]), ['b', 'c']); assert.deepEqual(of([['gone-meanwhile', true]]), ['a', 'b'], 'what left the list isn\'t sent')
  assert.deepEqual([...U.chosenOf(all, [], new Map())], [], 'nothing recommended, nothing chosen')
  assert.deepEqual([...U.afterJob(new Map([['a', false], ['c', true]]))], [['a', false]], 'after a job: what was taken out stays out, what was added doesn\'t stay')
})
test('what went keeps the size that went, also where a rest is still there', () => {
  const a = thing('a', 5 * GB, 'remove'), seen = U.seenWith(new Map(), [a, thing('b', GB, 'fine'), thing('c', GB, 'look'), thing('d', 0, 'fine'), thing('e', GB, null)]), size = (map) => [...map].map(([id, i]) => [id, i.sizeBytes / GB])
  assert.deepEqual(size(seen), [['a', 5], ['b', 1]], 'only what may be recommended, and is there')
  const rest = [thing('a', GB, 'remove'), thing('b', 2 * GB, 'fine')]
  assert.deepEqual(size(U.seenWith(seen, rest, new Set(['a']))), [['a', 5], ['b', 2]]); assert.deepEqual(size(U.seenWith(seen, rest)), [['a', 1], ['b', 2]], 'once the job is put away, what is there now counts')
  assert.deepEqual(size(U.seenWith(new Map(), rest, new Set(['a']))), [['a', 1], ['b', 2]], 'opened after it went: the rest is all that is known'); assert.deepEqual(size(U.seenWith(seen, undefined, new Set(['a']))), size(seen))
})
test('how the look stands: for the first time, over, not possible, nothing found', () => {
  const at = (advice, picks = []) => U.standOf({ supported: true, items: [], advice: { ids: [], ...advice } }, picks)
  assert.equal(at({ lookedAt: null, looking: true }), 'looking'); assert.equal(at({ lookedAt: null, looking: false }), 'unknown'); assert.equal(at({ lookedAt: DAYS(0), looking: false }), 'nothing')
  assert.equal(at({ lookedAt: DAYS(0), looking: true }, [1]), 'some', 'while it looks again, what it knew stays')
  assert.ok(!U.looked(thing('x', null, null, { can: false }))); assert.ok(U.looked(thing('x', null, null))); assert.ok(U.looked(thing('x', 0, 'keep', { can: false })))
})
test('the bar is the whole disk, and its parts are what is chosen', () => {
  const disk = { freeBytes: 20 * GB, sizeBytes: 100 * GB }, bar = U.barOf(disk, [thing('a', 7 * GB, 'remove'), thing('b', 3 * GB, 'fine'), thing('c', GB, 'look'), thing('d', null, 'fine')])
  assert.deepEqual(bar, { all: 100 * GB, free: 20 * GB, after: 31 * GB, unused: 7 * GB, back: 3 * GB, own: GB, stays: 69 * GB }); assert.equal(bar.stays + bar.unused + bar.back + bar.own + bar.free, bar.all)
  assert.equal(U.barOf(disk, [], 5 * GB).free, 25 * GB, 'what went since the server was asked is free'); assert.equal(U.barOf(null, []), null); assert.equal(U.barOf({ freeBytes: null, sizeBytes: 1 }, []), null)
})
test('every row has one of five marks, and the most careful one counts', () => {
  const row = (id, kind, ...items) => U.rowMark({ id, kind }, items).text
  assert.equal(row('ollama', 'files', thing('ollama', GB, 'remove')), 'Not used'); assert.equal(row('ollama', 'files', thing('ollama', GB, 'keep', { advice: { verdict: 'keep', usedBy: ['open-webui'] } })), 'In use by open-webui')
  assert.equal(row('caches', 'go', thing('a', GB, 'fine'), thing('b', GB, 'fine')), 'Fills up again'); assert.equal(row('caches', 'go', thing('a', GB, 'remove'), thing('b', GB, 'look'), thing('c', GB, 'fine')), 'Look first')
  const data = (sizeBytes, ...items) => U.rowMark({ id: 'x', kind: 'data', sizeBytes }, items).text
  assert.equal(data(4 * GB, thing('old-snaps', GB, 'remove')), 'Partly needed', 'never needed and recommended at once'); assert.equal(data(4 * GB, thing('old-snaps', null, 'fine')), 'Partly needed'); assert.equal(data(GB, thing('join-uploads', GB, 'fine')), 'Fills up again', 'nothing else is in it'); assert.equal(data(4 * GB, thing('a', GB, 'fine', { can: false })), 'Needed'); assert.equal(data(4 * GB, thing('a', GB, 'keep')), 'Needed')
  assert.equal(row('home', 'files'), 'Look first'); assert.equal(row('temp', 'files'), 'Needed'); assert.equal(row('unassigned', 'rest'), 'Needed'); assert.equal(row('pm2-logs', 'go'), 'Fills up again'); assert.equal(row('new', 'files'), 'Look first')
  assert.equal(U.markOf(null), null); assert.equal(U.markOf({ verdict: 'toString' }), null)
})
test('who uses it is said short, whatever a program calls itself', () => {
  assert.equal(U.usedSays(['PM2', 'sid-be']), 'In use by PM2 and sid-be'); assert.equal(U.usedSays(['PM2', 'a', 'b', 'c']), 'In use by PM2 and 3 more'); assert.equal(U.usedSays([]), 'Needed'); assert.equal(U.usedSays(null), 'Needed'); assert.equal(U.usedSays(['a\n  b', 'a b', '', null]), 'In use by a b')
  assert.ok(U.usedSays(['x'.repeat(300)]).length < 42); assert.match(U.usedSays(Array.from({ length: 12 }, (_, n) => `a-program-with-a-very-long-name-${n}`)), / and 11 more$/, 'counted before they are cut')
})
test('last used: round, honest, and nothing for a time that makes no sense', () => {
  const now = Date.parse('2027-01-02T00:00:00Z'), says = (lastUsedAt, why = 'So it is.') => U.lastUsed({ lastUsedAt, why }, now)
  assert.equal(says('2026-06-12T00:00:00Z'), 'Last used 7 months ago'); assert.equal(says('2027-01-01T22:00:00Z'), 'Last used 2 hours ago'); assert.equal(says('2027-01-01T23:50:00Z'), 'Last used less than an hour ago'); assert.equal(says('2026-12-20T00:00:00Z'), 'Last used 13 days ago'); assert.equal(says('2023-12-20T00:00:00Z'), 'Last used 3 years ago')
  for (const odd of [null, undefined, 'x', '1970-01-01T00:00:00Z', '1980-01-01T00:00:00Z', '2027-03-01T00:00:00Z']) assert.equal(says(odd), null, String(odd)); assert.equal(U.lastUsed(null), null)
  assert.equal(says('2026-10-02T00:00:00Z', 'Nobody read them since 2 October 2026.'), null, 'the sentence says it already')
})
test('a cleaning as its lines tell it, thing by thing', () => {
  const job = { kind: 'clean', ids: ['a', 'b', 'c'], end: null }, lines = [{ step: 'start', say: 'x' }, { step: 'a', say: 'now' }, { step: 'a', ok: true, bytes: 1 }, { step: 'b', say: 'now' }], of = (id, more = {}, l = lines) => U.stepOf(id, { ...job, ...more }, l)
  assert.deepEqual(['a', 'b', 'c', 'd'].map((id) => of(id)), ['gone', 'now', 'waits', null]); assert.equal(of('b', {}, [...lines, { step: 'b', ok: false, used: true }]), 'stays')
  assert.equal(of('c', { end: 'failed' }), 'stays', 'it broke off before its turn'); assert.equal(of('c', { end: 'done' }), 'gone'); assert.equal(of('a', { kind: 'restart' }), null); assert.equal(U.stepOf('a', null), null)
})
test('what a program began to use in the last moment isn\'t recommended again until the server has looked', () => {
  const stayed = U.refusals([{ step: 'ollama', ok: false, used: true, at: '2027-01-02T10:00:00Z', say: 'x' }, { step: 'pip-cache', ok: false, at: '2027-01-02T10:00:00Z' }, { end: 'failed', ok: false, used: true }])
  assert.deepEqual([...stayed.keys()], ['ollama']); assert.deepEqual([...U.stillIn(stayed, '2027-01-02T09:55:00Z')], ['ollama']); assert.deepEqual([...U.stillIn(stayed, null)], ['ollama']); assert.deepEqual([...U.stillIn(stayed, '2027-01-02T10:00:20Z')], [])
  assert.equal(R.jobEnd({ kind: 'clean', ids: ['ollama'], end: 'failed', code: 'NOT_DONE', used: true }), 'It may be in use, so nothing was removed'); assert.equal(R.jobEnd({ kind: 'trash', ids: ['k'], end: 'failed', code: 'NOT_DONE', used: true }), 'It may be in use, so it stays where it is'); assert.match(R.jobEnd({ kind: 'clean', ids: ['a', 'b'], end: 'failed', code: 'NOT_DONE', used: true }), /^Some of it may be in use, so nothing was removed$/); assert.equal(R.jobEnd({ kind: 'clean', ids: ['a'], end: 'failed', code: 'NOT_DONE', used: false }), 'The cleaning didn\'t finish')
})
test('something in use is no fault, and is never called one', () => {
  const clean = (more) => ({ kind: 'clean', ids: ['a', 'b'], end: 'failed', used: true, ...more }), empty = (code, say, freedBytes) => ({ kind: 'empty-trash', ids: [], end: 'failed', code, say, freedBytes })
  assert.equal(R.jobEnd(clean({ code: 'NOT_ALL', freedBytes: 3 * GB })), '3 GB got free, what may be in use stays'); assert.equal(R.endOf(clean()), 'used'); assert.equal(R.endOf(clean({ used: false })), 'failed'); assert.equal(R.endOf({ end: 'done', say: 'One thing stays, because it is in use.' }), 'done'); assert.equal(R.endOf({ end: null, say: 'One thing stays: node uses it right now.' }), undefined)
  const some = empty('NOT_ALL', '2 things stay, because they are in use. 1.2 GB got free.', GB), none = empty('NOT_DONE', 'One thing stays, because it is in use. Nothing was deleted.', 0), broke = empty('NOT_ALL', 'Not all of it could be deleted. One thing stays, because it is in use. 1 GB got free.', GB)
  assert.equal(R.jobEnd(some), '2 things stay, because they are in use. 1.2 GB got free'); assert.equal(R.endOf(some), 'used'); assert.equal(R.jobEnd(none), 'One thing stays, because it is in use. Nothing was deleted'); assert.equal(R.endOf(none), 'used')
  assert.equal(R.endOf(broke), 'failed', 'a real fault stays one'); assert.equal(R.jobEnd(broke), 'Not all of it worked, 1 GB got free'); assert.equal(R.jobEnd(empty('REFUSED', 'Who uses it could not be looked at, so it stays.')), 'Who uses it could not be looked at, so it stays')
  assert.deepEqual([clean(), clean({ freedBytes: GB }), clean({ used: false, freedBytes: GB }), { end: 'done', freedBytes: 0 }, { end: 'done', freedBytes: GB }, { end: null }].map(R.shortEnd), ['In use, it stays', '1 GB got free', 'Didn\'t finish', 'Done', '1 GB got free', 'At work'])
  const f = (key, why) => ({ key, name: key, sizeBytes: GB, why }), order = R.emptyOrder([f('a', null), f('b', 'node uses it right now.'), f('c', undefined)]); assert.deepEqual(order.list.map((i) => i.key), ['a', 'c'], 'an older server says nothing of it'); assert.equal(order.ok, 'Free 2 GB'); assert.match(order.after, /^They are deleted for good\. This can't be undone\. One thing stays, because it is in use\.$/)
  assert.deepEqual(R.goesOf([f('b', 'x')]), []); assert.doesNotMatch(R.emptyOrder([f('a')]).after, /stay/)
})
test('what a cleaning has removed is gone until the server has looked again, also when something else of it stayed', () => {
  const job = { kind: 'clean', ids: ['ollama', 'pip-cache', 'journal'] }, at = '2027-01-02T10:00:00Z', lines = [{ step: 'ollama', ok: true, at }, { step: 'pip-cache', ok: false, used: true, at }, { step: 'journal', say: 'x', at }, { step: 'after', ok: true, at }]
  const left = U.departures(job, lines); assert.deepEqual([...left.keys()], ['ollama']); assert.equal(U.departures({ ...job, kind: 'deploy' }, lines).size, 0); assert.equal(U.departures(null, lines).size, 0)
  assert.deepEqual([...U.stillIn(left, '2027-01-02T09:59:00Z')], ['ollama']); assert.deepEqual([...U.stillIn(left, null)], ['ollama']); assert.deepEqual([...U.stillIn(left, '2027-01-02T10:00:09Z')], [])
})
test('an order brings back what was on show, of each thing and as it came, and an older server hears nothing new', () => {
  const at = '2027-01-02T10:00:00.120Z', used = '2026-12-29T10:00:00+00:00', care = { at: '2027-01-02T10:04:00Z', advice: { lookedAt: at } }, a = { ...thing('a', GB, 'fine'), advice: { verdict: 'fine', why: 'x', lastUsedAt: used } }, b = { ...thing('b', GB, 'look'), advice: null }
  const of = ({ lookedAt, shown }) => ({ lookedAt, shown }), f = { key: 'k', name: 'n', sizeBytes: GB, advice: { verdict: 'look', lastUsedAt: null, why: 'y' } }
  assert.deepEqual(of(R.cleanOrder([a, b], care)), { lookedAt: at, shown: { a: { verdict: 'fine', lastUsedAt: used }, b: { verdict: null, lastUsedAt: null } } })
  assert.equal(R.cleanOrder([a], { ...care, advice: { lookedAt: null } }).lookedAt, care.at, 'never looked at: the time of the answer')
  assert.deepEqual(of(R.trashOrder(f, { lookedAt: at })), { lookedAt: at, shown: { k: { verdict: 'look', lastUsedAt: null } } }); assert.deepEqual(of(R.emptyOrder([f], { lookedAt: at })), { lookedAt: at, shown: undefined }); assert.equal(R.emptyOrder([f, { ...f, why: 'node uses it.' }], { lookedAt: at }).list.length, 1)
  for (const order of [R.cleanOrder([a], {}), R.cleanOrder([a]), R.trashOrder(f, {}), R.emptyOrder([f], null), R.untrashOrder(f)]) assert.ok(!('lookedAt' in order) && !('shown' in order))
})
test('without rights for the system: one sentence in one place, and a thing of it says nothing of its own', () => {
  const locked = { ids: ['journal'], bytes: 4 * GB }, care = answer([thing('journal', GB, 'fine', { can: false, command: 'sudo x' })], [], { rights: 'own' }); care.advice.locked = locked
  assert.match(U.rightsSays(care), /^4 GB more could go, but it belongs to the system\. This page can only remove/); assert.match(U.rightsSays({ ...care, advice: { ...care.advice, locked: undefined } }), /^This page can only/); assert.equal(U.rightsSays({ ...care, rights: 'all' }), null); assert.equal(U.rightsSays({ advice: care.advice }), null)
  assert.ok(U.beyond(care, care.items[0])); assert.ok(!U.beyond({ items: [] }, care.items[0]), 'an older server: as before'); assert.ok(!U.beyond(care, thing('x', GB, 'keep', { can: false })), 'in use is something else than not allowed')
  const own = R.withNames({ rights: 'own', items: [{ id: 'ollama', label: 'x', sizeBytes: GB }] }).items[0]; assert.equal(own.label, 'Models of Ollama'); const order = R.cleanOrder([own]); assert.match(order.list[0].note, /The program itself stays/); assert.equal(order.word, 'ollama')
  const said = (i) => { const { note, why } = R.cleanOrder([i]).list[0]; return [note ?? null, why] }, doubt = thing('old-models', GB, 'look')
  assert.deepEqual(said(doubt), [R.WHAT['old-models'], 'So it is.'], 'where only the owner can tell, the question says why'); assert.deepEqual(said(thing('old-models', GB, 'remove')), [R.WHAT['old-models'], null]); assert.deepEqual(said(thing('new-thing', GB, 'look')), [null, 'So it is.'])
  assert.deepEqual(said({ ...own, advice: doubt.advice }), [null, 'So it is.'], 'the reason says already what stays'); assert.deepEqual(said(own), [own.what, null])
  const held = R.withNames({ items: [thing('ollama', GB, 'keep', { advice: { verdict: 'keep', why: 'open-webui uses it.', usedBy: ['open-webui'] } })] }).items[0]; assert.equal(held.can, false, 'in use and a button to remove it: never'); assert.equal(held.why, 'open-webui uses it.')
  assert.equal(R.withNames({ rights: 'all', items: [{ id: 'ollama', label: 'x' }] }).items[0].label, 'Ollama and its models')
})
test('the sentences of the card, without a wrong number, a hole or a long dash', () => {
  const a = thing('a', 7 * GB, 'remove'), b = thing('b', 3 * GB, 'fine'), look = (...sizes) => U.looksSays(answer(sizes.map((n, i) => thing(`l${i}`, n, 'look'))))
  assert.equal(U.goSays([a]), 'Nothing on the server uses it.'); const log = thing('journal', GB, 'fine'), film = thing('join-uploads', GB, 'fine'), pip = thing('pip-cache', 3 * GB, 'fine')
  assert.equal(U.goSays([pip]), 'These are copies that programs load again when they need them.'); assert.equal(U.goSays([film, log]), 'These are old logs and uploads. They are gone for good, and new ones come.')
  assert.equal(U.goSays([a, pip, log, film]), 'Nothing on the server uses 7 GB of it. 3 GB are copies that programs load again. 2 GB are old logs and uploads, gone for good.'); for (const t of [U.goSays([log]), U.fillsSays([log]), U.goSays([film]), U.fillsSays([film, b])]) { assert.doesNotMatch(t, /\bload/, 'only copies are loaded again'); assert.match(t, /gone for good/) }
  assert.equal(U.fillsSays([pip]), 'Programs load their copies again when they need them.'); assert.match(U.fillsSays([pip, log]), /need them\. Old logs are gone for good, and new ones come\.$/)
  assert.match(look(GB), /^One more thing, 1 GB, needs a look from you first\. It stands/); assert.match(look(GB, GB), /^2 more things, 2 GB, need a look/); assert.match(look(null), /^One more thing needs/); assert.equal(look(), null); assert.equal(look(0), null)
  const done = (endedAt, more) => U.lastCleaned([{ kind: 'restart', end: 'done', endedAt: DAYS(0) }, { kind: 'clean', end: 'done', endedAt, freedBytes: GB, ...more }])
  assert.equal(done(DAYS(1 / 480)), 'Last cleaned 3 minutes ago, 1 GB got free.'); assert.equal(done(DAYS(30)), null); assert.equal(done(DAYS(0), { end: null }), null); assert.equal(done(DAYS(0), { freedBytes: 0 }), null); assert.equal(U.lastCleaned(null), null)
  for (const t of [U.goSays([a, b]), look(GB), look(GB, null), done(DAYS(2))]) assert.doesNotMatch(t, /[\u2013\u2014]|undefined|null|NaN/)
})
test('every new thing has a place, a name and a sentence', () => { for (const id of ['docker-unused', 'old-node', 'old-packages', 'crash-dumps', 'old-models']) { assert.ok(R.ROW_OF[id] && R.WHAT[id], id); assert.notEqual(R.withNames({ items: [{ id, label: 'of the server' }] }).items[0].label, 'of the server') } })
for (const spoken of [true, false]) test(`back from a locked screen: a silent line is opened anew, without calling the server away, one that speaks is left alone${spoken ? '' : ', also before its first word'}`, async () => {
  const asked = []; let time = 0, end; const said = []
  const f = follow({
    read: (after, { signal, onOpen, onEvent }) => { asked.push(after); onOpen(); if (asked.length === 1) { if (spoken) onEvent({ n: 1 }) } else { onEvent({ n: 2, end: 'done' }); return Promise.resolve() } return new Promise((_, no) => { end = no; signal.addEventListener('abort', () => no(Object.assign(new Error(), { code: 'AWAY' }))) }) },
    onLine: (l) => said.push(l.n), onAway: () => said.push('away'), onEnd: () => said.push('end'), now: () => time, pause: (go, ms) => { time += ms; return setImmediate(go) }, unpause: clearImmediate,
  })
  await turn(); f.now(); await turn(); await turn(); assert.deepEqual(asked, [0], 'it has just spoken'); time += 60_000; const then = time; f.now(); for (let i = 0; i < 6; i++) await turn()
  assert.deepEqual(asked, spoken ? [0, 1] : [0, 0]); assert.ok(time - then < 1000, 'and that at once'); assert.deepEqual(said, spoken ? [1, 'end'] : ['end']); assert.ok(end)
})
