// A press on Run or Submit that our own server judges, from the order to the result.
//
//   onServer({ problem, lang, version, code, kind, tests, only, open, limits, signal, onTest, onLine })
//     → the result of run/judge.js, with `id`, its name in the visitor's history
//
// Throws a JudgeError when nothing came of it. `tests` are those of the page: what the server
// says about a test is put to what the page knows of it.
import { stateOf } from '../code/state.js'
import { cancel, follow, JudgeError, order } from './line.js'

const MB = 1048576, SAVED = 2000 // ms to wait for the name in the history
const megabytes = (bytes) => (bytes == null ? null : bytes / MB)

/** A test as the page shows it. What is longer than 2,000 letters comes shortened, and `long` says how long it is. */
function told(known, t, open) {
  // A hidden one says its name and how it went, nothing else.
  if (t.group === 'hidden' && !open) known = { name: t.name, group: t.group, ...(known?.size && { size: known.size }) }
  const { memory, limit, status, changed, output, got, want, gotCut, wantCut, fault } = t, ms = fault?.fault === 'missing' ? null : t.ms ?? null, { input, want: first, ...about } = known ?? { name: t.name, group: t.group }
  return {
    ...about, status, ms, memory: megabytes(memory), limit, ...(input !== undefined && { input }), ...((want ?? first) !== undefined && { want: want ?? first }),
    ...(got !== undefined && { got }), ...(gotCut && { long: gotCut.long, gotCut: gotCut.text }), ...(wantCut && { wantCut: wantCut.text }), ...(changed && { changed }), ...(output && { printed: output }),
    ...(fault && { fault: fault.fault, ...(fault.text && { text: fault.text }), ...(fault.line && { line: fault.line }) }),
  }
}

export async function onServer({ problem, lang, version, code, kind, tests, only, open, limits, signal, onTest, onLine }) {
  const own = tests.filter((t) => t.group === 'own'), others = tests.filter((t) => t.group !== 'own')
  const given = await order({
    slug: problem.slug, state: stateOf(problem, lang), lang, ...(version && { version }), code, kind: only ? 'run' : kind, ...(open && { open: true }),
    ...(only && { only: others.map((t) => t.from ?? t.name) }), ...(own.length && { own: own.map((t) => t.input) }),
  }, signal)
  const stop = () => cancel(given.id)
  signal?.addEventListener('abort', stop)
  // The order was on its way when somebody pressed Stop.
  if (signal?.aborted) { stop(); throw signal.reason }

  let total = tests.length, seen = [], result = null, late
  const waited = new AbortController(), end = () => waited.abort()
  signal?.addEventListener('abort', end)
  const placeOf = ({ position, estimateMs, again }) => { if (again) seen = []; onLine?.(position > 0 ? { stage: 'queued', position, estimateMs, ...(again && { again }) } : { stage: 'queued', ...(again && { again }) }) }
  // Own inputs have other names there. They always stand at the end.
  const known = (n, t) => (t.group === 'own' ? own[n - (total - own.length)] : others.find((x) => x.name === t.name))
  placeOf(given)
  try {
    const saved = await follow(given.id, {
      signal: waited.signal,
      again: () => onLine?.({ stage: 'again' }),
      over: () => (result ? null : undefined),
      hear(e) {
        if (e.type === 'queued') placeOf(e)
        else if (e.type === 'compiling') { total = e.total ?? total; if (e.again) seen = []; onLine?.({ stage: 'compiling', ...(e.again && { again: true }) }) } else if (e.type === 'test') {
          if (!seen[e.n]) { seen[e.n] = true; onTest?.(e.n, told(known(e.n, e), e, open), total) }
        } else if (e.type === 'failed') throw new JudgeError(e.code, e.message, { final: true })
        else if (e.type === 'done') { result = e; late = setTimeout(end, SAVED) } else if (e.type === 'saved') return e.id ?? null
        return undefined
      },
    }).catch((e) => { if (!result || signal?.aborted) throw e; return undefined })
    // What only reads its code says "This cannot be read", the same as when it runs in the browser.
    const { error, line, ours, why, verdict } = result, read = lang === 'js' || lang === 'python', list = (result.tests ?? []).map((t, n) => told(known(n, t), t, open))
    return {
      kind: only ? 'run' : kind, lang, version: result.version ?? version, verdict, passed: result.passed, total: result.total, ms: result.ms, memory: megabytes(result.memory), compileMs: result.compileMs ?? null,
      tests: list, stopped: !!result.stopped, where: 'server', limits, ...(saved && { id: saved }), ...(result.same && { same: true }),
      ...(error && { fault: { fault: ours ? 'missing' : /^(time|memory|output)$/.test(why) ? 'compiler' : verdict !== 'compile' ? 'error' : read ? 'spelling' : 'compile', text: why === 'time' ? `${error} Try again in a moment.` : read ? error.replace(/^SyntaxError: /, '') : error, line } }),
    }
  } finally { clearTimeout(late); signal?.removeEventListener('abort', stop); signal?.removeEventListener('abort', end) }
}
