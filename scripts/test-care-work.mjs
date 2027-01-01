// What Settings → Server says about the work on the server, about the two kinds of restart and
// about the PC with the graphics card: node --test scripts/test-care-work.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as P from '../src/components/settings/care/pc.js'
import * as W from '../src/components/settings/care/work.js'
import { freshPc, freshWork } from './care/stand-in-work.mjs'

const thing = (id, more = {}) => ({ id, kind: 'combine', label: `Thing ${id}`, where: 'api', startedAt: null, progress: null, normal: 'finishes', force: 'begins-again', ...more })
const affected = (...items) => ({ step: 'affected', of: 'sid-be', items }), item = (id, state) => ({ step: 'item', of: 'sid-be', id, state })
const PROCESSES = ['sid-be', 'sid-be-consumer', 'sid-be-editor', 'face-service'].map((name) => ({ name, status: 'online' }))
const normal = { id: 'j', kind: 'restart', ids: ['all'], mode: 'normal' }

test('frames: the whole first, then only what changed, came or went', () => {
  const one = W.applyFrame(null, { whole: true, items: [thing('a'), thing('b')], waiting: [], requests: { open: 1 }, streams: 2, ending: null })
  const two = W.applyFrame(one, { items: [thing('b', { progress: 0.5 }), thing('c')], gone: ['a'], ending: { since: 'x', until: 'y' } })
  assert.deepEqual(two.items.map((i) => [i.id, i.progress]), [['b', 0.5], ['c', null]]); assert.deepEqual(two.requests, { open: 1 }); assert.equal(two.ending.until, 'y')
  assert.equal(W.applyFrame(two, { items: [], gone: [], ending: null }).ending, null, 'null is news as well'); assert.equal(W.applyFrame(null, { items: [thing('a')] }), null, 'a change of something unknown says nothing')
  assert.deepEqual(one.items.map((i) => i.id), ['a', 'b'], 'the state before stays as it was')
  assert.deepEqual(W.applyFrame(two, { items: [thing('c', { progress: 1 })], gone: [] }).items.map((i) => [i.id, i.progress]), [['b', 0.5], ['c', 1]], 'what a frame does not name stays as it was')
})

test('the programs of visitors run in a process of their own', async () => {
  const { aboutOf, restartOrder } = await import('../src/components/settings/care/rules.js'), one = thing('p', { kind: 'program', where: 'judge', normal: 'finishes', force: 'goes-back' })
  assert.equal(W.placeOf(one), 'sid-be-judge'); assert.deepEqual(['all', 'sid-be-judge', 'sid-be'].map((name) => W.touches(one, [name])), [true, true, false])
  assert.equal(aboutOf('sid-be-judge'), 'sid-be-judge', 'its lines say whom they mean'); assert.match(restartOrder(['sid-be-judge'], PROCESSES).list[0].note, /What waits keeps its place/)
  assert.ok(!restartOrder(['all'], PROCESSES).list.some((p) => p.name === 'sid-be-judge'), 'a server that does not have it yet is not said to have it')
})

test('a restart touches what its processes have in their hands, and never the PC', () => {
  const { items } = freshWork(), ids = (names) => items.filter((i) => W.touches(i, names)).map((i) => i.id).join()
  assert.equal(ids(['all']), 'w1,w2,w3,w4,w5,w6,w7'); assert.equal(ids(['sid-be']), 'w1,w2,w3,w6,w7'); assert.equal(ids(['sid-be-consumer']), 'w4'); assert.equal(ids(['sid-be-editor']), 'w5'); assert.equal(ids(['face-service']), '')
  assert.equal(W.touches(thing('x', { where: 'somewhere new' }), ['all']), false)
  const last = thing('x', { normal: 'finishes', force: 'ends' }); assert.equal(W.effect(last, 'normal'), 'gets time to finish'); assert.equal(W.effect(last, 'force'), 'ends for good'); assert.equal(W.effect(thing('x', { normal: 'ends' }), 'normal'), 'ends for good'); assert.equal(W.effect(thing('x', { force: 'a new word' }), 'force'), 'not known')
})

test('the question shows exactly what is touched, and what the two kinds mean for it', () => {
  const work = freshWork(), ask = (names, mode, more = {}) => W.restartWork(names, mode, { processes: PROCESSES, playing: 2, work, ...more }), soft = ask(['all'], 'normal'), hard = ask(['all'], 'force')
  assert.equal(soft.list.length, 7); assert.equal(soft.word, null); assert.equal(soft.look, 'primary'); assert.equal(soft.title, 'Restart all 4 processes?'); assert.ok(soft.list.every((i) => i.note && !i.bad))
  assert.equal(hard.word, 'force', 'something ends for good'); assert.equal(hard.look, 'danger'); assert.deepEqual(hard.list.filter((i) => i.bad).map((i) => i.name), ['Cutting a video']); assert.match(hard.list.find((i) => i.bad).note, /^It ends for good\./)
  assert.equal(ask(['sid-be-editor'], 'force').word, null, 'nothing there ends for good'); assert.match(soft.after, /^2 open requests are answered first\./); assert.match(hard.after, /^2 open requests get no answer any more\./)
  assert.doesNotMatch(ask(['sid-be-editor'], 'normal').after, /request|play/); assert.match(soft.after, /2 people are playing/)
  const calm = ask(['face-service'], 'normal'); assert.equal(calm.list.length, 0); assert.equal(calm.none, 'Nothing is at work there right now.'); assert.deepEqual(soft.modes.map(([m]) => m), ['normal', 'force'])
})

test('a row says only what the server has said', () => {
  const rows = (lines, job = normal, items = []) => W.rowsOf({ items }, job, lines)
  assert.deepEqual(rows([affected(thing('a'), thing('b'))]).map((r) => r.state), [null, null])
  const after = rows([affected(thing('a'), thing('b')), item('a', 'finishing'), item('b', 'gave-back'), item('a', 'finished'), item('b', 'picked-up')])
  assert.deepEqual(after.map((r) => W.stateOf(r, false)[0]), ['Finished', 'At work again']); assert.equal(after[0].progress, 1)
  const [open] = rows([affected(thing('a')), item('a', 'finishing')]); assert.equal(W.stateOf(open, false)[0], 'Finishing'); assert.equal(W.stateOf(open, true)[0], 'Not known', 'nobody knows while nobody answers')
  const [kept] = rows([affected(thing('a')), item('a', 'kept')]); assert.equal(W.stateOf(kept, true)[0], 'Kept for afterwards', 'what was said stays true')
  const [silent] = rows([affected(thing('a'))]); assert.equal(W.stateOf(silent, false, true)[0], 'Not known', 'the job is over and nothing was said'); const [still] = rows([affected(thing('a'))], normal, [thing('a')]); assert.equal(W.stateOf(still, false, true)[0], 'At work', 'it is at work, the stream says so')
  assert.deepEqual(rows([affected(thing('a')), item('z', 'done')]).map((r) => r.id), ['a'], 'a word about something nobody named is no row')
})

test('touched rows keep their place, and the rest follows once', () => {
  const rows = W.rowsOf({ items: [thing('n'), thing('b', { progress: 0.7 })] }, normal, [affected(thing('a'), thing('b'))]); assert.deepEqual(rows.map((r) => r.id), ['a', 'b', 'n']); assert.equal(rows[1].progress, 0.7); assert.deepEqual(rows.map((r) => !!r.touched), [true, true, false])
  assert.deepEqual(W.rowsOf({ items: [thing('n')] }, { kind: 'clean' }, [affected(thing('a'))]).map((r) => r.id), ['n'], 'a cleaning touches nothing'); assert.deepEqual(W.rowsOf(null, null, []), [])
})

test('the sum is the sum of the rows', () => {
  const rows = W.rowsOf({ items: [thing('n')] }, normal, [affected(thing('a'), thing('b'), thing('c'), thing('d')), item('a', 'finished'), item('b', 'cut'), item('c', 'finishing')])
  assert.equal(W.tally(rows), '1 finished, 1 still finishing, 1 still at work, 1 ended'); assert.equal(W.tally(rows, true), '1 finished, 1 ended, 2 not known', 'away: what was open may be over by now')
})

test('forcing in the middle is offered only as long as it changes something', () => {
  const at = new Date(1000).toISOString(), waits = { step: 'wait', at, say: 'What is at work may end first.' }, lines = [waits, affected(thing('a')), item('a', 'finishing')], can = (job, more = []) => W.canForce(job, [...lines, ...more], 2000)
  assert.equal(W.canForce(normal, [affected(thing('a'))]), false, 'it doesn\'t wait yet'); for (const more of [[], [affected()]]) { assert.equal(W.canForce(normal, [waits, ...more], 3000), false, 'nothing is known to be at work: that is over in a moment'); assert.equal(W.canForce(normal, [waits, ...more], 9000), true, 'it takes longer all the same') }
  for (const over of [{ step: 'force' }, { step: 'after' }, { step: 'sid-be', say: 'It is being restarted.' }, { step: 'programs', say: 'The programs are restarted.' }, { step: 'back' }, { step: 'face-service' }]) assert.equal(can(normal, [over]), false, over.step)
  assert.equal(can(normal), true); assert.equal(can({ ...normal, mode: 'force' }), false); assert.equal(can({ ...normal, end: 'done' }), false); assert.equal(can({ ...normal, kind: 'deploy' }), true, 'a deploy waits just the same'); assert.equal(can({ ...normal, kind: 'clean' }), false); assert.equal(can(normal, [item('a', 'finished')]), false); assert.equal(W.canForce(normal, [], PROCESSES), false)
  const order = W.forceNow(normal, W.rowsOf({ items: [] }, normal, [affected(thing('a', { force: 'ends' }), thing('b')), item('a', 'finishing'), item('b', 'finished')])); assert.equal(order.force, 'j'); assert.deepEqual(order.list.map((i) => i.key), ['a']); assert.equal(order.word, 'force')
})

test('from the line \'after\' on the server takes other orders, and the job only listens', () => {
  const after = { step: 'after', say: 'What was interrupted goes on by itself.' }, begun = { step: 'sid-be', say: 'It is being restarted.' }
  for (const kind of ['restart', 'deploy']) { assert.equal(W.letsGo({ ...normal, kind }, [begun]), false); assert.equal(W.letsGo({ ...normal, kind }, [begun, after, item('a', 'picked-up')]), true); assert.equal(W.isBack({ ...normal, kind }, [begun, after], []), true, 'also when nobody knows what runs there') }
  assert.equal(W.letsGo({ kind: 'clean', ids: [] }, [after]), false); assert.equal(W.letsGo(null, [after]), false)
})

test('everything is back only when every process has said so', () => {
  const up = (name) => ({ step: name, say: 'It runs again.', ok: true }), begun = (name) => ({ step: name, say: 'It is being restarted.' }), all = PROCESSES.map((p) => p.name)
  assert.equal(W.isBack(normal, all.slice(0, 3).map(up), PROCESSES), false); assert.equal(W.isBack(normal, all.map(up), PROCESSES), true); assert.equal(W.isBack(normal, [...all.map(up), begun('sid-be')], PROCESSES), false)
  assert.equal(W.isBack({ ...normal, ids: ['sid-be'] }, [begun('sid-be')], PROCESSES), false); assert.equal(W.isBack({ ...normal, ids: ['sid-be'] }, [up('sid-be')], PROCESSES), true); assert.equal(W.isBack(normal, [], []), false, 'nobody knows what runs there')
  assert.equal(W.isBack(normal, all.slice(0, 3).map(up), PROCESSES.map((p) => (p.name === 'face-service' ? { ...p, status: 'stopped' } : p))), true, 'what was stopped on purpose stays that way')
  assert.equal(W.isBack({ kind: 'deploy', ids: [] }, all.slice(0, 3).map(up), PROCESSES), true); assert.equal(W.isBack({ kind: 'clean', ids: [] }, all.map(up), PROCESSES), false)
})

test('the log: every line has a sentence, and what needs none stands nowhere', () => {
  const lines = [{ step: 'start', say: 'The server is restarted.' }, affected(thing('a')), { step: 'affected', of: 'sid-be-editor', items: [] }, item('a', 'finished'), item('q', 'cut'), { step: 'settled', of: 'sid-be', left: 1 }, { step: 'affected', items: [{ id: 'comfyui', label: 'ComfyUI', work: [] }] }, { step: 'something new' }]
  // A restart by force: one list for all, without a place of its own. A list of the PC has things without a "where".
  const all = (...items) => ({ step: 'affected', items }); assert.equal(W.lineSays(all(thing('a', { where: 'api' }), thing('b', { where: 'editor' })), new Map()), 'At work on the server: 2 things'); assert.equal(W.lineSays(all({ id: 'flow', label: 'Learning' }), new Map()), null); assert.equal(W.lineSays(all(), new Map()), null)
  assert.deepEqual(W.spoken(lines).map((l) => [l.say, l.ok]), [['The server is restarted.', null], ['At work in sid-be: 1 thing', null], ['Nothing is at work in sid-be-editor', null], ['Thing a: finished', true], ['Something: ended', false], ['1 thing is still not over in sid-be. It goes on without being watched.', null]])
})

test('how it stands, in one sentence', () => {
  const work = freshWork(), says = (more) => W.standing({ ...work, ...more }); assert.equal(says({}), '8 things are at work, 4 in line and 2 open requests.'); assert.equal(says({ items: [thing('a')], waiting: [], requests: { open: 1 } }), '1 thing is at work, 1 open request.'); assert.equal(says({ items: [], waiting: [], requests: null }), 'Nothing is at work.')
  assert.equal(W.inLine(work.waiting), 'Videos 3, Agent chat 1'); assert.equal(W.secondsLeft({ until: new Date(61_500).toISOString() }, 1000), 61); assert.equal(W.secondsLeft({ until: new Date(0).toISOString() }, 1000), 0); assert.equal(W.secondsLeft(null), null)
})

test('the PC: only what can work is offered', () => {
  const on = freshPc('on'), of = (pc, name) => P.canDo(pc, pc.programs.find((p) => p.name === name)).join()
  assert.equal(of(on, 'comfyui'), 'restart,stop'); assert.equal(of(on, 'sound'), 'start'); assert.equal(of(on, 'sentinel'), ''); assert.equal(of(on, 'learning'), 'restart,stop'); assert.deepEqual(P.canAll(on), ['start', 'restart', 'stop'])
  for (const how of ['off', 'never']) { const pc = freshPc(how); assert.deepEqual(P.canAll(pc), []); assert.equal(of(pc, 'comfyui'), '') }
  assert.equal(of({ ...on, watcher: false }, 'comfyui'), 'start', 'nothing watches over it, so nothing can stop it')
  const starter = freshPc('starter'); assert.deepEqual(P.canAll(starter), ['start']); assert.equal(of(starter, 'comfyui'), 'start'); assert.deepEqual(P.canAll({ ...on, programs: on.programs.filter((p) => p.state === 'off') }), [])
})

test('the PC: what stands there, and what to do once', () => {
  const says = (how) => P.standing(freshPc(how), () => '1 Jan, 20:00'); assert.match(says('off').text, /last heard of on 1 Jan, 20:00/); assert.equal(says('off').once, false); assert.match(says('never').text, /an older version of its program runs there\. That one does its work as before/, 'silence doesn\'t mean that it does nothing'); assert.equal(says('never').once, false); assert.equal(says('manual').once, true); assert.equal(says('on').text, null); assert.match(says('starter').text, /can be started from here/)
  const on = freshPc('on'), of = (name) => P.stateOf(on.programs.find((p) => p.name === name))[0]; assert.equal(of('learning'), 'Waits for the card to be free'); assert.equal(of('sentinel'), 'Switched off on the PC'); assert.equal(P.stateOf({ state: 'new word' })[0], 'Not known'); assert.equal(P.workSays(on.programs[1]), 'A video, 30%'); assert.equal(P.workSays({ work: [] }), '')
})

test('the PC: questions name the programs and their work', () => {
  const on = freshPc('on'), all = P.pcOrder('stop', 'all', 'normal', on); assert.equal(all.title, 'Stop all 5 programs?'); assert.deepEqual(all.pc, { do: 'stop', program: 'all', mode: 'normal' }); assert.equal(all.list.length, 5); assert.equal(all.list[1].note, 'At work: A video, 30%'); assert.equal(all.list[2].note, 'It is not running.')
  const hard = P.pcOrder('restart', 'pictures', 'force', on); assert.equal(hard.title, 'Restart Pictures and videos at once?'); assert.equal(hard.look, 'danger'); assert.equal(P.pcOrder('start', 'sound', 'force', on).pc.mode, 'normal', 'there is nothing to force in a start'); assert.equal(P.pcOrder('start', 'sound', 'normal', on).modes, undefined)
})

test('the card: nothing is made up for what it does not say', () => {
  assert.deepEqual(P.cardOf(null), []); assert.deepEqual(P.cardOf({ temperature: null, memoryUsed: null, memoryTotal: null, load: null }), []); const [heat, memory, load] = P.cardOf(freshPc('on').card); assert.equal(heat.value, '71 °C'); assert.equal(memory.value, '2.4 GB of 4 GB'); assert.equal(load.value, '96%'); assert.equal(P.cardOf({ temperature: 88 })[0].tone, 'bad')
})
