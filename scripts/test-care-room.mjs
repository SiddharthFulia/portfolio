// The code runner in Settings → Server, what can be tested without a browser:
//   node --test scripts/test-care-room.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { judgeState, TOOLS } from './care/stand-in-room.mjs'
import * as Q from '../src/components/settings/care/room.js'
import { jobDid, jobEnd, jobTitle } from '../src/components/settings/care/rules.js'

const GB = 1024 ** 3, NOW = Date.parse('2027-01-02T12:00:00Z'), ago = (days) => new Date(NOW - days * 86_400_000).toISOString()
const room = (state, more = {}) => ({ supported: true, why: null, root: true, state, tools: TOOLS, disk: { freeBytes: 60 * GB, sizeBytes: 97 * GB }, busy: null, ...more })
const ready = (more) => ({ ...judgeState('small', NOW), ...more })
const how = (state, more) => Q.standing(room(state, more), NOW)

test('the two choices come out of the list of the server', () => {
  const [small, all] = Q.choices(room(null))
  assert.equal(small.languages, 'C and C++, Java, Python, JavaScript, TypeScript and Rust'); assert.equal(small.each, 'One version of each.')
  assert.equal(all.languages, 'C and C++, Java, Python, JavaScript, TypeScript, Rust, Go, C# and Kotlin'); assert.equal(all.each, 'Up to 7 versions of a language.')
  assert.ok(small.bytes > GB && small.bytes < all.bytes && small.loadBytes < all.loadBytes); assert.equal(small.short, 0)
  assert.equal(Q.choices(room(null, { tools: [] })).length, 0)
  const tight = Q.choices(room(null, { disk: { freeBytes: 4.8 * GB } })); assert.equal(tight[0].short, 0); assert.ok(tight[1].short > 0, 'what the setup would refuse is not offered')
  const sum = TOOLS.filter((t) => t.sets.includes('small')).reduce((n, t) => n + t.bytes, 0), most = Math.max(...TOOLS.filter((t) => t.sets.includes('small')).map((t) => t.loadBytes))
  const edge = sum + 3 * most + 2000 * 1024 ** 2; assert.equal(Q.choices(room(null, { disk: { freeBytes: edge } }))[0].short, 0); assert.equal(Q.choices(room(null, { disk: { freeBytes: edge - 5 } }))[0].short, 5)
  assert.equal(Q.choices(room(null, { disk: null }))[0].short, 0, 'not known is not too small')
})

test('each way it can stand has one sentence and the button that helps', () => {
  const s = (state, kind, press, more) => { const x = how(state, more); assert.equal(x.kind, kind); assert.equal(x.press?.[0], press); if (press) assert.match(x.says, /\.$/); return x }
  s(null, 'unknown', 'again'); s({ ready: false, why: 'The room is not set up yet.' }, 'none', undefined)
  s(judgeState('half', NOW), 'half', 'go-on'); assert.match(s(judgeState('half-renewed', NOW), 'half', 'go-on').says, /Renewing/)
  s(judgeState('half', NOW), 'half', 'storage', { disk: { freeBytes: GB } })
  s(judgeState('wall', NOW), 'wall', 'check'); s(ready({ behind: true }), 'behind', 'update'); s({ ...judgeState('wall', NOW), behind: true }, 'behind', 'update')
  s(ready({ lookedDays: 90 }), 'old', 'renew'); s(ready({ lookedDays: 89 }), 'ready', 'renew'); s(ready({ lookedDays: 30 }), 'ready', 'renew'); s(ready({ lookedDays: 29 }), 'ready', undefined)
  assert.match(s(ready({ lookedDays: 89 }), 'ready', 'renew').says, /within 1 day,/); s(ready({ works: [] }), 'empty', 'check')
  s(ready({ looked: null, lookedDays: null, at: ago(95) }), 'old', 'renew')
  const was = (end, at, looked) => ready({ looked, renewals: [{ at: ago(9), from: 'a', to: 'b', end: 'renewed' }, { at, from: 'a', to: 'b', end }] })
  assert.match(s(was('back', ago(1), ago(8)), 'ready', 'renew').says, /taken back/); assert.match(s(was('failed', ago(1), ago(8)), 'ready', 'renew').says, /didn't work/)
  s(was('failed', ago(2), ago(1)), 'ready', undefined); s(was('renewed', ago(1), ago(1)), 'ready', undefined)
})

test('languages and versions in words, and what is still missing', () => {
  assert.deepEqual(Q.works(['c/gcc15-23', 'c/gcc15-17', 'c/gcc13-17', 'cpp/gcc15-23', 'python/3.14', 'python/pypy3.12', 'js/24', 'js/22', 'rust/2024', 'rust/2021', 'java/25', 'zig/1.0']).map((l) => `${l.name}: ${l.versions}`),
    ['C: GCC 15 and 13', 'C++: GCC 15', 'Python: 3.14 and PyPy 3.12', 'JavaScript: Node.js 24 and 22', 'Rust: Edition 2024 and 2021', 'Java: 25', 'zig: 1.0'])
  const left = Q.missing(room(ready())).map((t) => t.id); assert.ok(left.includes('go127') && left.includes('pypy312') && !left.includes('gcc15') && !left.includes('base'))
  assert.deepEqual(Q.missing(room(judgeState('all', NOW))), [], 'after everything is set up there is nothing to add')
})

test('a set from before the site had Rust gets it with one press, and nothing else comes along', () => {
  const was = judgeState('before', NOW), x = how(was); assert.deepEqual([x.kind, x.word, x.press], ['ready', 'Ready', ['add', 'Add Rust']]); assert.equal(x.says, 'Rust is still missing here, and the site has code in it.')
  const o = Q.orderFor('add', room(was)), said = o.list.map((l) => `${l.name}: ${l.value ?? ''}${l.note ?? ''}`).join(); assert.deepEqual([o.ids, o.title, o.ok], [['install', 'small'], 'Add Rust?', 'Add it']); assert.match(said, /^Rust: ,Room on the disk: 420 MB,To download: 102 MB,/)
  const tight = how(was, { disk: { freeBytes: 2 * GB } }); assert.equal(tight.press[0], 'storage'); assert.match(tight.says, /more have to be free/)
  assert.equal(how({ ...was, lookedDays: 40 }).press[0], 'renew', 'what would stop it comes first'); assert.equal(Q.lacking(room({ ...was, lookedDays: 40 })).name, 'Rust')
  const two = Q.lacking(room({ ...was, works: was.works.filter((w) => !w.startsWith('java')) })); assert.deepEqual([two.name, two.one], ['Java and Rust', false])
  for (const s of [ready(), ready({ works: [] }), judgeState('all', NOW), judgeState('wall', NOW), judgeState('none', NOW), judgeState('half', NOW), null]) assert.equal(Q.lacking(room(s)), null)
})

test('the numbers over it count days as the server does', () => {
  const of = (more) => Q.figures(ready(more), NOW).map((f) => [f.value, f.unit, f.part])
  assert.deepEqual(of({ gvisorDays: 1, lookedDays: 89 }).slice(1), [[1, 'day', undefined], [1, 'day', 1 / 90]]); assert.deepEqual(of({ gvisorDays: null, lookedDays: 200 }).slice(1), [['Not known', undefined, undefined], ['Now', undefined, 0]])
  assert.deepEqual([ready(), judgeState('all', NOW)].map((s) => Q.figures(s, NOW)[0]).map((f) => `${f.value}: ${f.note}`), ['7: 8 versions together', '10: 32 versions together'])
})

test('every order is one the server takes, and its job has words of its own', () => {
  const known = ['plan', 'install', 'check', 'look', 'renew', 'switch-on', 'switch-off', 'undo'], all = Q.choices(room(null))
  const orders = [Q.installOrder(all[0], null), Q.installOrder(all[1], room(null).disk), Q.addOrder(Q.missing(room(ready())), null), Q.orderFor('add', room(judgeState('before', NOW))), ...['go-on', 'update', 'renew', 'check', 'switch-on', 'switch-off', 'undo'].map((w) => Q.orderFor(w, room(ready())))]
  for (const o of orders) { assert.equal(o.kind, 'judge'); assert.ok(known.includes(o.ids[0])); if (o.ids[0] !== 'install') assert.equal(o.ids.length, 1); assert.ok(o.title && o.after && o.ok); assert.equal(o.word, null, 'nothing has to be typed') }
  for (const id of [...known, 'clock']) for (const said of [jobTitle({ kind: 'judge', ids: [id] }), jobEnd({ kind: 'judge', ids: [id], end: 'done' }), jobEnd({ kind: 'judge', ids: [id], end: 'failed', code: 'NOT_DONE' }), jobDid({ kind: 'judge', ids: [id] })]) assert.ok(said && !/A job|That didn't work|undefined/.test(said), `${id}: ${said}`)
  assert.match(jobEnd({ kind: 'judge', ids: ['install'], end: 'failed', code: 'NO_ROOM' }), /disk is too full/); assert.match(jobEnd({ kind: 'judge', ids: ['install'], end: 'failed', code: 'WALL' }), /wall/)
  assert.match(jobEnd({ kind: 'deploy', ids: [], end: 'failed', code: 'NO_ROOM' }), /^Nothing was deployed/)
})
