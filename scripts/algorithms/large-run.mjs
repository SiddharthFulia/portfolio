// Runs one approach on the large tests of a problem, in a process of its own.
import { inputOf, testsOf } from '../../src/algorithms/code/tests.js'
import { runJs, tidy } from './run-code.mjs'

// `ms` is there once for what takes longer than `then`. What is used up is missing for the
// next one, but each gets `then` at least. Without `then` all behind the first late one are left out.
const { file, way, names, ms, then } = await new Promise((ok) => { process.once('message', ok) }), say = (m) => new Promise((ok) => { process.send(m, ok) })
const { default: p } = await import(file)
const tests = new Map(testsOf(p).map((t) => [t.name, t]))
let most = ms
for (const [i, name] of names.entries()) {
  if (!most) { await say({ i, error: 'left out', late: true }); continue }
  const input = inputOf(tests.get(name))
  tidy() // not in the time of the solution
  // The processor's time counts (see cpu.mjs). The clock alone stops the run: when others kept the machine busy, it gets more of it.
  const had = most
  let r, took, late, wait = had
  do {
    const start = process.threadCpuUsage();
    [r] = runJs(p, p.approaches[way].code.js, [input], { ms: wait })
    const { user, system } = process.threadCpuUsage(start)
    took = (user + system) / 1000; late = /timed out/.test(r.error); wait *= 3
  } while (late && took < had * 0.9 && wait < had * 30)
  if (!late && took > had) { r = { error: `${Math.round(took)} ms, ${had} are allowed` }; late = true }
  if (/array length|allocation failed|maximum size exceeded|Invalid string length/.test(r.error)) r.fault = 'memory'
  if (/Maximum call stack/.test(r.error)) r.fault = 'deep'
  if (late) most = then
  else if (then && took > then) most = Math.max(then, Math.ceil(had - took))
  await say({ i, ...r, late, ms: took, most })
}
process.disconnect()
