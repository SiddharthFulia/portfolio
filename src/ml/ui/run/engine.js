// Where a run happens. Every place has the same form, so nobody else has to know which it is.
//
//   startRun(job, ears) → { stop, end, predict(X, n, { proba }) → { values, proba }, save() → plain JSON, hold?, goOn?, move? }
//     job    { slug, data, params, way, seed, where: 'browser' | 'server' | 'gpu', name?,
//              from: { set, rows, seed, noise } | dataset: id, recipe | file, recipe | large: { id, bytes, seed },
//              look, show, share, budget }          data: as src/ml/data loads it
//              auto: the place was chosen by itself (flow/auto.js). Away from this browser the server may then take the better of its two places
//     ears   onFrames(list, { old }) onDone(result) onError(error) onRemote(change) onReport(report) onLog(facts) onClear()
//   findRun(id) → { job, live, open(ears) }         a run that goes on somewhere, rests, or is over
//   goingOn() → [Run] or null                       those of this visitor that wait, work or rest
//   fileOf(id) → { name, size } or null            the file a run began with, for "pick the same file again"
import { getRun, listRuns, MlError } from '../../../api/ml.js'
import { startRun as begin } from '../../core/client.js'
import { makeFacts } from './facts.js'
import { keptRun, keptRuns } from './kept.js'
import { learnSpeed } from './speed.js'

const AWAY = 'sid-ml-away' // has this browser ever trained anywhere else?
const remote = () => import('./remote.js')
const here = () => import('./here.js')

/** A place whose code still has to be fetched, with the form of a run from the first moment. */
function later(load, ears) {
  let run = null
  const first = [] // stop or end, pressed before the code was there
  const ready = load().then((r) => { run = r; for (const act of first) r[act](); return r })
  ready.catch((e) => { if (!first.length) ears.onError(e) })
  const then = (act) => (...a) => (run ? run[act](...a) : ready.then((r) => r[act](...a)))
  const now = (act) => () => { if (run) run[act](); else first.push(act) }
  return { stop: now('stop'), end: now('end'), predict: then('predict'), save: then('save'), hold: then('hold'), goOn: then('goOn'), move: then('move') }
}

export function startRun(job, ears) {
  const { slug, where = 'browser', auto = false, ...options } = job
  if (where !== 'browser') {
    try { localStorage.setItem(AWAY, '1') } catch { /* then nobody is asked later */ }
    return later(() => remote().then((m) => m.startRemote(where === 'auto' ? { ...job, where: 'server', auto: true } : job, ears)), ears)
  }
  if (job.file || job.large) return later(() => here().then((m) => m.startHere(job, ears)), ears)
  const facts = makeFacts(ears.onLog, { auto })
  facts.begin(job.data)
  const run = begin(slug, options, {
    onFrames: (list) => { facts.frames(list); ears.onFrames(list) },
    onResult: (result) => { facts.done(result); learnSpeed(result); ears.onDone(result) },
    onError: (error) => { facts.failed(error); ears.onError(error) },
  })
  return { stop: run.stop, end: run.drop, predict: run.predict, save: run.save }
}

const isHere = (id) => id.startsWith('here-')
export async function findRun(id) {
  if (isHere(id)) {
    const kept = await keptRun(id)
    if (!kept) throw new MlError('NOT_HERE', 'This run was not found in this browser.')
    const job = { slug: kept.slug, where: 'browser', ...kept.options, name: kept.name }
    return { job, live: true, open: (ears) => later(() => here().then((m) => m.startHere(job, ears, kept)), ears) }
  }
  const run = await getRun(id), { model: slug, params, way, seed, where, name, data } = run
  return { job: { slug, params, way, seed, where, auto: Boolean(run.auto), name, of: data }, live: !run.finishedAt, run, open: (ears) => later(() => remote().then((m) => m.openRemote(run, ears)), ears) }
}

export async function goingOn() {
  const resting = (await keptRuns()).filter((e) => e.where === 'browser').map((e) => ({ id: e.id, where: 'browser', model: e.slug, status: 'paused', name: e.name, createdAt: e.at, data: { kind: 'file' } }))
  let asked = false
  try { asked = localStorage.getItem(AWAY) === '1' } catch { /* storage refused */ }
  const { items } = asked ? await listRuns({ status: 'queued,feeding,running,paused' }).catch(() => ({ items: [] })) : { items: [] }
  const all = [...items.filter((r) => !r.finishedAt), ...resting]
  return all.length || asked ? all : null
}

export async function fileOf(id) {
  const kept = await keptRun(id)
  return kept?.from?.survey ? { name: kept.name, size: kept.from.survey.print.size } : null
}
