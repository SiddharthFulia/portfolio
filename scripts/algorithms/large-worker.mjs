// Runs one approach on the large tests of a problem, away from the main thread.
import { parentPort, workerData } from 'node:worker_threads'
import { inputOf, testsOf } from '../../src/algorithms/code/tests.js'
import { runJs } from './run-code.mjs'

const { file, way, ms } = workerData
const { default: p } = await import(file)
let late = false
for (const [i, t] of testsOf(p).filter((x) => x.make).entries()) {
  const input = late ? null : inputOf(t), start = performance.now(), [r] = late ? [{ error: 'left out' }] : runJs(p, p.approaches[way].code.js, [input], { ms })
  if (r.error) late = true
  parentPort.postMessage({ i, ...r, ms: performance.now() - start })
}
