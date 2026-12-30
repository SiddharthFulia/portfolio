// Runs JavaScript and Python of a visitor in their own browser:
//
//   runHere({ lang, problem, code, inputs, onTest, onLoad, signal })
//     → { results: [{ text, ms, printed } or { fault, text, line, ms, printed }], fault, stopped }
//
// The code runs in a worker inside a frame that has no origin, no storage and a
// policy that forbids every address. When its time is up the frame is taken
// away, and the worker with it. The page itself never runs a line of it.
import guardSource from '../code/guard.js?raw'
import { snake, support } from '../code/programs.js'
import { fieldsOf, isClass } from '../code/langs/shared.js'
import harness from './harness.py?raw'
import jsWorker from './js-worker.js?raw'
import { LIMITS } from './limits.js'
import { pyodideFiles } from './pyodide-files.js'
import pythonWorker from './python-worker.js?raw'

const POLICY = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'"
// The frame starts the worker and passes on what the page gives it. It listens to
// nothing the worker says: answers come through the port.
const FRAME = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>
addEventListener('message', (e) => {
  const { source, ...rest } = e.data, w = new Worker(URL.createObjectURL(new Blob([source])))
  w.postMessage(rest, [rest.port, ...Object.values(rest.files ?? {})])
}, { once: true })
parent.postMessage('frame', '*')
</script>`

function place(source, more = {}) {
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.title = 'Runs the code'
  frame.style.display = 'none'
  const { port1: port, port2 } = new MessageChannel()
  const up = (e) => {
    if (e.source !== frame.contentWindow) return
    removeEventListener('message', up)
    frame.contentWindow.postMessage({ source, port: port2, ...more }, '*', [port2, ...Object.values(more.files ?? {})])
  }
  addEventListener('message', up)
  frame.srcdoc = FRAME
  document.body.append(frame)
  const box = { port, gone: false, end() { box.gone = true; removeEventListener('message', up); port.close(); frame.remove() } }
  box.ready = new Promise((ok, no) => {
    const late = setTimeout(() => no(new Error('late')), 60000)
    port.onmessage = ({ data }) => { clearTimeout(late); if (data?.kind === 'ready') ok(box); else no(new Error(data?.text)) }
  })
  return box
}

/* ── Python stays loaded between two runs ── */
let kept = null
async function python(onLoad) {
  if (kept && !kept.gone) return kept.ready
  const files = await pyodideFiles(onLoad)
  onLoad?.(1)
  kept = place(pythonWorker, { files, harness, memory: LIMITS.memory })
  return kept.ready
}
export const dropPython = () => { kept?.end(); kept = null }

const jobs = {
  js: (problem, code, inputs) => ({ code, guard: guardSource.replace(/^export /gm, ''), support: support('js', problem), call: callOf(problem, (x) => x), inputs, limit: LIMITS.test.js, output: LIMITS.output, answer: LIMITS.answer }),
  python: (problem, code, inputs) => ({ job: JSON.stringify({ code, support: support('python', problem), call: callOf(problem, snake), inputs, output: LIMITS.output, answer: LIMITS.answer }), count: inputs.length, limit: LIMITS.test.python }),
}
function callOf(problem, own) {
  const { call } = problem
  return {
    name: isClass(problem) ? call.name : own(call.name), takes: fieldsOf(problem),
    ...(isClass(problem) && { calls: Object.keys(call.takes).find((k) => call.takes[k].type === 'calls'), does: Object.fromEntries(Object.keys(call.does).map((v) => [v, own(v)])) }),
  }
}

export async function runHere({ lang, problem, code, inputs, onTest, onLoad, signal }) {
  const results = Array(inputs.length).fill(null)
  if (code.length > LIMITS.code) return { results, fault: { fault: 'large' } }
  let box
  try { box = lang === 'python' ? await python(onLoad) : await place(jsWorker).ready } catch (e) { if (lang === 'python') dropPython(); return { results, fault: { fault: 'unready', text: e?.message } } }
  if (signal?.aborted) { if (lang !== 'python') box.end(); return { results, stopped: true } }

  // Only messages with this word count. It is made for this run and reaches the
  // worker through the port, before a line of the visitor's code has run.
  const token = Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(36)).join('')
  const limit = LIMITS.test[lang] + 900 // the worker stops itself first, and can then name the line
  return new Promise((done) => {
    let at = -1, timer
    const finish = (more = {}, hard = lang !== 'python') => {
      clearTimeout(timer); clearTimeout(all)
      signal?.removeEventListener('abort', stop)
      if (hard) box.end()
      if (hard && box === kept) kept = null
      else box.port.onmessage = null
      done({ results, ...more })
    }
    const late = () => { if (at < 0) return finish({ fault: { fault: 'slow' } }, true); results[at] = { fault: 'slow', ms: limit }; onTest?.(at, results[at]); return finish({}, true) }
    const stop = () => finish({ stopped: true }, true)
    const all = setTimeout(late, LIMITS.whole)
    const watch = () => { clearTimeout(timer); timer = setTimeout(late, limit) }
    signal?.addEventListener('abort', stop)
    box.port.onmessage = ({ data }) => {
      if (data?.token !== token) return
      if (data.kind === 'whole') { finish({ fault: data }, lang !== 'python' || data.dead) } else if (data.kind === 'start') { at = data.i; watch() } else if (data.kind === 'done') {
        const { token: _, kind, i, ...result } = data
        results[i] = result
        onTest?.(i, result)
        watch()
        if (result.dead) finish({}, true)
      } else if (data.kind === 'end') finish()
    }
    watch()
    box.port.postMessage({ token, ...jobs[lang](problem, code, inputs) })
  })
}
