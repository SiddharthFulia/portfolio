// Runs one approach on the large tests of a problem, away from the main thread.
import { parentPort, workerData } from 'node:worker_threads'
import { inputOf, testsOf } from '../../src/algorithms/code/tests.js'
import { runJs } from './run-code.mjs'

// The first input that takes too long gets `ms`, the ones behind it `then`. Without it they are left out.
const { file, way, names, ms, then } = workerData
const { default: p } = await import(file)
const tests = new Map(testsOf(p).map((t) => [t.name, t]))
let most = ms
for (const [i, name] of names.entries()) {
  if (!most) { parentPort.postMessage({ i, error: 'left out', late: true }); continue }
  const input = inputOf(tests.get(name)), start = performance.now(), [r] = runJs(p, p.approaches[way].code.js, [input], { ms: most }), late = /timed out/.test(r.error)
  parentPort.postMessage({ i, ...r, late, ms: performance.now() - start })
  if (late) most = then
}
