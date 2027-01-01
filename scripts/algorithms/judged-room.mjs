// The same as judged-run.mjs, inside the locked room of the server (services/judge of sid-be,
// on Linux): `await runInRoom(room, jobs)`, where `room` is what room.js exports. Jobs and
// results have the same form, `ms` is the time that counts there, `memory` is in MB.
import { randomBytes } from 'node:crypto'
import { compileSaid, crashSaid } from '../../src/algorithms/code/mistakes.js'
import { FELL, judged, reader, stdinOf, timeOf } from '../../src/algorithms/code/judged.js'
import { withoutMarks } from '../../src/algorithms/code/languages.js'

function stretch({ room, lang, p, code, tests, from, ms, results, memory, starts }) {
  return new Promise((done, fail) => {
    const token = randomBytes(18).toString('base64').replace(/\W/g, 'x'), read = reader(p, token), text = new TextDecoder(), begin = performance.now(), wall = ms + 20000
    let n = from, proc, ended = false, isReady = false, line = Promise.resolve()
    const ask = () => proc.write(Buffer.from(`${stdinOf(p, tests[n])}\n`))
    const take = async (e) => {
      if (ended || e.kind === 'rest') return
      if (e.kind === 'broken') { ended = true; for (; n < tests.length; n++) results[n] = { error: `${e.fault}: ${e.text}`, ...e }; proc.kill(); return }
      // The program waits now, so the cut is exact.
      const lap = await proc.lap({ cpuMs: ms * 1.5 + 200, wallMs: wall })
      if (e.kind === 'ready') { isReady = true; starts.push(performance.now() - begin); ask(); return }
      const { wall: clock, whole, out, changed, fault, text: words, line: at, printed } = e, took = timeOf(e, lap.cpuMs), more = { ms: took, wall: clock, whole, cpu: lap.cpuMs, memory: lap.memory / 1048576, ...(printed && { printed }) }
      results[n] = took > ms ? { error: `${Math.round(took)} ms, ${ms} are allowed`, late: true, fault: 'slow', ...more }
        : fault ? { error: `${fault}: ${words ?? ''}`, fault, text: words, line: at, ...more } : changed ? { error: `${changed} is not as it was before the call`, changed, ...more } : { out, ...more }
      if (++n < tests.length) ask(); else { ended = true; proc.end() }
    }
    // One event after the other: what comes while a lap is asked for waits for it.
    const onOut = (data) => { for (const e of read.push(text.decode(data, { stream: true }))) line = line.then(() => take(e)) }
    Promise.resolve(room.start({ memory, outputBytes: 4 * 1048576, cpuMs: ms * 1.5 + 5000, wallMs: wall, onOut })).then((started) => {
      proc = started
      proc.write(Buffer.from(`${token}\n`))
      return proc.done
    }).then(async ({ end, code: exit, signal, stderr }) => {
      await line
      // It has told its fault already. The next test was given to it too late and is not begun.
      if (!ended && !(n > from && end === 'exit' && exit === FELL)) {
        const said = end === 'time' ? { fault: 'slow', text: '' } : end === 'memory' ? { fault: 'memory', text: '' } : end === 'output' ? { fault: 'loud', text: '' } : crashSaid(lang, { exit, signal, text: String(stderr ?? ''), ready: isReady }, code), entry = { error: `${said.fault}: ${said.text} (${end}, ${exit ?? signal})`, late: end === 'time', ...said, ...(read.end()[0].printed && { printed: read.end()[0].printed }) }
        if (!isReady) for (; n < tests.length; n++) results[n] = entry; else results[n++] = entry
      }
      done(n)
    }).catch(fail)
  })
}

export async function runInRoom({ open }, jobs, { lanes = +process.env.LANES || 2, memory = 256 } = {}) {
  const all = new Map(), rest = [...jobs]
  const one = async ({ key, p, lang, inputs, ms = 10000, version, code: text }) => {
    const code = withoutMarks(text).text, results = [], starts = [], room = await open({ lang, version, files: judged(lang, p, code, { version }).files })
    let made
    try {
      made = await room.compile({})
      if (!made.ok) { const said = made.end === 'time' || made.end === 'memory' ? { fault: 'compile', text: `the compiler ran out of ${made.end}` } : compileSaid(lang, made.text, code); inputs.forEach((_, n) => { results[n] = { error: `does not compile${said.line ? `, line ${said.line}` : ''}: ${said.text}`, ...said, said: made.text } }) } else for (let n = 0; n < inputs.length;) n = await stretch({ room, lang, p, code, tests: inputs, from: n, ms, results, memory, starts })
    } finally { await room.close() }
    all.set(key, Object.assign(results, { compileMs: made?.ms ?? 0, compileMemory: (made?.memory ?? 0) / 1048576, starts }))
  }
  await Promise.all(Array.from({ length: Math.min(lanes, jobs.length) }, async () => { while (rest.length) await one(rest.shift()) }))
  return all
}
