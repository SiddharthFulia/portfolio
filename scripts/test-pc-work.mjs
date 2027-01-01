// "My PC is on, but the program for this isn't running": what the pages make of the server's answer, and that
// every page says which program it means.   node --test scripts/test-pc-work.mjs
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { waitsFor } from '../src/components/luxe/modelWords.js'
import { WORK, offWords, statesOf } from '../src/lib/pcWork.js'

const runs = (...on) => Object.fromEntries(WORK.map((k) => [k, on.includes(k)]))
const answer = (pc, main = true) => ({ workers: { local: { online: main }, worker: { online: false } }, zsky: { usable: true }, pc })

test('three states for each kind of work', () => {
  const on = statesOf(answer({ on: true, runs: runs('picture', 'training') }))
  assert.deepEqual([on.local, on.picture, on.training, on.video, on.zsky, on.cloud], ['online', 'online', 'online', 'idle', 'online', 'offline'])
  const off = statesOf(answer({ on: false, runs: runs('picture') })); assert.deepEqual([off.local, off.picture, off.video], ['offline', 'offline', 'offline'], 'what ran last doesn\'t count')
  assert.equal(statesOf(answer({ on: true })).sound, 'idle')
})
test('a server from before says only whether its main program runs', () => {
  const was = statesOf(answer(undefined)), off = statesOf(answer(undefined, false)); assert.equal(was.local, 'online'); assert.equal(off.local, 'offline')
  for (const k of WORK) { assert.equal(was[k], 'online'); assert.equal(off[k], 'offline') }
  assert.deepEqual(statesOf({ workerOnline: true }).cloud, 'online'); assert.equal(statesOf({}).local, 'offline')
})
test('the words', () => {
  assert.equal(offWords('My PC is off. Starts when it\'s back.', true), 'My PC is on, but the program for this isn\'t running. Starts when it\'s back.')
  assert.equal(offWords('My PC is off right now.', true), 'My PC is on, but the program for this isn\'t running.'); assert.equal(offWords('It waits in line and starts when the PC is back.', true), 'It waits in line and starts when it runs again.')
  assert.equal(offWords('My PC is off right now.', false), 'My PC is off right now.'); assert.equal(offWords(undefined, true), undefined)
  const row = { jobId: 'a', createdAt: 2 }; assert.equal(waitsFor(row, [row], 'offline'), 'Starts when my PC is on'); assert.equal(waitsFor(row, [row], 'offline', true), 'Starts when its program runs'); assert.equal(waitsFor(row, [row], 'online'), 'Next in line')
})

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.jsx$/.test(f.name) ? [`${dir}/${f.name}`] : []))
// These speak of the PC itself, and not of one thing it makes.
const ITSELF = ['pages/Machine.jsx', 'pages/Showreel.jsx', 'pages/Settings.jsx', 'components/ui/WorkerPulse.jsx', 'components/ai/PcOff.jsx']
test('every page says which program it waits for', () => {
  const src = new URL('../src', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), without = []; let seen = 0
  for (const file of files(src)) {
    const text = readFileSync(file, 'utf8'), name = file.slice(src.length + 1)
    if (ITSELF.includes(name)) continue
    for (const [tag] of text.matchAll(/<(?:WorkerPulse|WorkerPanel|WorkerWait|PcOff)\b[^>]*/g)) { seen += 1; if (!/\bsource=|\bstatus=/.test(tag)) without.push(`${name}: ${tag.slice(0, 70)}`) }
    if (/useWorkerStatus\(\)|['"]local['"]\)\.status/.test(text)) without.push(`${name}: useWorkerStatus()`)
    for (const [call] of text.matchAll(/^.*\buseWorkerBusy\(.*$/gm)) if (!/, (?:'\w+'|worker|jobWorker)\)/.test(call) && !call.includes('import')) without.push(`${name}: ${call.trim().slice(0, 90)}`)
  }
  assert.ok(seen > 25, `only ${seen} places read`); assert.deepEqual(without, [])
})
