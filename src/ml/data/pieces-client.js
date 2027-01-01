// The page's side of pieces-worker.js: files of any size, looked through and learned from a piece at a time. Nothing of a file is ever held as a whole.
//   surveyFile(file, { onReport, onResult, onError, asked })      → handle      result: the Survey of pieces.js
//   startStream(slug, from, options, { onFrames, onReport, onKeep, onRest, onSettled, onResult, onError })      → handle
//       from      { file, survey?, settled?, recipe, asked? } | { made: { id, bytes | rows, seed } } | { data }
//       options   params, way, seed, passes, share, show, look (usual: true), resume: the newest keep, to go on after the page was closed
//   handle = { id, result, pause(), resume(), stop(), kill(), drop() }, after a training also { predict(X, n, { proba }), save() }
//   makeFile(id, { onPart })      → { result: Blob, stop() … }: a file of samples-large.js
//   printOf(file), samePrint(a, b) → 'same' | 'touched' | 'other'
// onKeep comes every 20 s and at each pause, onRest after it. onOpen: the names of the classes, before the first frame. onSettled: what a second look at the file gave, put into from.settled it saves that look the next time.
// An error has `reason` (FILE, OTHER, EMPTY …) and `friendly` beside message and code. One worker for all of it, made when it is first needed.
export { printOf, samePrint } from './pieces.js'

let worker = null, count = 0, places = []
const ears = new Map()
const EAR = { report: ['onReport', 'report'], frames: ['onFrames', 'frames'], keep: ['onKeep', 'keep'], rests: ['onRest'], opened: ['onOpen', 'classes'], settled: ['onSettled', 'settled'] }

function wake() {
  if (worker) return worker
  worker = new Worker(new URL('./pieces-worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => { if (data.type === 'place') places.push(data.place); else ears.get(data.id)?.(data) }
  worker.onerror = (e) => { const all = [...ears]; quit(); for (const [id, hear] of all) hear({ type: 'error', id, message: e.message || 'The calculation could not start.', code: 'worker' }) }
  return worker
}
function quit() { worker?.terminate(); worker = null; ears.clear(); clear() }
/** What was unpacked onto the disk goes with the worker. A page that may come back from the memory of the browser keeps it. */
function clear() { for (const { folder, name } of places) folder.removeEntry(name).catch(() => {}); places = [] }
globalThis.addEventListener?.('pagehide', (e) => { if (!e.persisted) clear() })

const errorOf = ({ message, code, reason = null, friendly = false }) => Object.assign(new Error(message), { code, reason, friendly })

/** Something the worker does for the page. send.js uses it too. */
export function handle(begin, hear = {}) {
  const id = `piece-${++count}`, asks = new Map()
  let nextAsk = 0, yes, no, over = false
  const result = new Promise((a, b) => { yes = a; no = b })
  result.catch(() => {})
  ears.set(id, (m) => {
    const ear = EAR[m.type]
    if (ear) { hear[ear[0]]?.(m[ear[1]]); return }
    if (m.ask !== undefined) { const ask = asks.get(m.ask); asks.delete(m.ask); if (m.type === 'error') ask?.no(errorOf(m)); else ask?.yes(m); return }
    over = true
    if (m.type === 'error') { const e = errorOf(m); no(e); for (const a of asks.values()) a.no(e); asks.clear(); hear.onError?.(e); return }
    yes(m.result); hear.onResult?.(m.result)
  })
  wake().postMessage({ id, ...begin })
  const say = (type) => () => worker?.postMessage({ type, id })
  const ask = (message) => new Promise((a, b) => {
    if (!worker || !ears.has(id)) { b(new Error('The worker was ended.')); return }
    asks.set(++nextAsk, { yes: a, no: b })
    worker.postMessage({ id, ask: nextAsk, ...message })
  })
  return {
    id, result, ask, pause: say('pause'), resume: say('resume'), stop: say('stop'),
    kill() { if (!over) quit() },
    drop() { worker?.postMessage({ type: 'drop', id }); ears.delete(id); const e = errorOf({ message: 'This was left.', code: 'left' }); for (const a of asks.values()) a.no(e); asks.clear() },
  }
}

export const surveyFile = (file, { asked, ...hear } = {}) => handle({ type: 'survey', file, asked }, hear)

export const makeFile = (id, { onPart } = {}) => handle({ type: 'write', sample: id }, { onReport: (r) => onPart?.(r.part) })

export function startStream(slug, from, options = {}, hear = {}) {
  const { ask, ...run } = handle({ type: 'train', slug, from, options }, hear)
  return { ...run, predict: (X, n, { proba = false } = {}) => ask({ type: 'predict', X, n, proba }), save: () => ask({ type: 'save' }).then((m) => m.saved) }
}
