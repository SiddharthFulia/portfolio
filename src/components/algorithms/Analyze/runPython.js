// Runs a visitor's Python line by line, for the Step through panel.
//
//   tracePython(code, { onReady, signal })
//     → { frames, output, capped, error }
//   frame: { line, event: 'line' | 'call' | 'return' | 'exception',
//            locals: { name: text }, return?: text, exception?: text }
//
// Python is Pyodide, about 6 MB from a public address, fetched when somebody traces
// for the first time. The code runs in a cage (src/lib/cage.js), a new one each time.

import { openCage } from '../../../lib/cage'
import { readRun } from '../../../lib/runErrors'
import worker from './trace.worker.js?raw'
import tracer from './tracer.py?raw'

const FROM = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/'
const FILES = ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']
export const MOST_CODE = 22 * 1024 // the 20 KB of the Run button and a call at the end
const SECONDS = 10
const MEMORY = 384 * 1024 * 1024
const MOST_STEPS = 6000

let kept = null
function runtime() {
  kept ??= Promise.all(FILES.map(async (name) => {
    const res = await fetch(FROM + name)
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    return [name, await res.arrayBuffer()]
  })).then(Object.fromEntries).catch((err) => {
    kept = null // so that the next try asks again
    console.warn('[python]', err)
    throw new Error('Python could not be fetched. Check your connection and try again.')
  })
  return kept
}

const EVENTS = ['line', 'call', 'return', 'exception']
const text = (v, most) => (typeof v === 'string' ? v.slice(0, most) : '')

/** The program could have written the result itself, so only what fits is taken from it. */
function read(result) {
  let said
  try { said = JSON.parse(result) } catch { said = null }
  if (!Array.isArray(said?.frames)) return { error: 'The result could not be read. The program may have changed parts of Python that the recording needs.' }
  const frames = said.frames.slice(0, MOST_STEPS).filter((f) => f && EVENTS.includes(f.event)).map((f) => ({
    line: Number.isInteger(f.line) ? f.line : 0,
    event: f.event,
    locals: Object.fromEntries(Object.entries(f.locals ?? {}).slice(0, 64).map(([name, v]) => [name.slice(0, 100), text(v, 100)])),
    return: text(f.return, 100),
    exception: text(f.exception, 100),
  }))
  const output = text(said.output, 20_000)
  return { frames, output: output.length < 20_000 ? output : `${output}\n[Shortened here]`, capped: !!said.capped, error: null }
}

export async function tracePython(program, { onReady, signal } = {}) {
  const files = await runtime()
  signal?.throwIfAborted()
  return new Promise((done, fail) => {
    let late
    const finish = (settle, value) => { clearTimeout(late); signal?.removeEventListener('abort', stop); end(); settle(value) }
    const stop = () => finish(fail, signal.reason)
    const end = openCage(worker, { files, tracer, program, memory: MEMORY }, (said) => {
      if (said?.ready) {
        onReady?.()
        late = setTimeout(() => finish(done, { error: `The code ran for ${SECONDS} seconds and did not come to an end, so it was stopped.` }), SECONDS * 1000)
      } else if (said?.broken) {
        console.warn('[python]', said.broken)
        finish(done, { error: 'Python could not start in this browser. Reload the page and try again.' })
      } else if (typeof said?.failed === 'string') {
        // A mistake in the spelling comes with the traceback of Pyodide: start at the visitor's code,
        // which Pyodide calls "<user>".
        const at = said.failed.indexOf('  File "<user>"')
        const lost = at < 0 && /memory|fatal|stack|recursion/i.test(said.failed)
        finish(done, { error: lost ? 'The code used up the memory it may have here, so it was stopped.' : readRun({ language: 'python', ran: false, stderr: said.failed.slice(Math.max(0, at)), code: program, own: { file: '<user>' } }).text.trim() })
      } else if (typeof said?.traced === 'string') finish(done, read(said.traced))
    })
    signal?.addEventListener('abort', stop)
  })
}
