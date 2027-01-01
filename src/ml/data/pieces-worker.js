// The web worker that reads files of any size and trains on them a piece at a time (pieces.js, core/stream.js).
// The page's side is pieces-client.js. serve(port, load) answers messages; in a worker it starts by itself.
//   in   { type: 'survey', id, file, asked }
//        { type: 'train', id, slug, from, options }          from: { file, survey?, settled?, recipe, asked? } | { made } | { data }
//        { type: 'open', id, slug, from, options }           the same source for a run somewhere else: its pieces are asked for one by one
//        { type: 'write', id, sample }                       a file to download (samples-large.js)
//        { type: 'pause' | 'resume' | 'stop' | 'drop', id }
//        { type: 'predict', id, ask, X, n, proba }   { type: 'save', id, ask }   { type: 'piece', id, ask, pass, part }
//   out  { type: 'report', id, report }   { type: 'frames', id, frames }   { type: 'keep', id, keep }
//        { type: 'place', place }: the text of a packed file lies on the disk there, to be deleted when the page is closed
//        { type: 'rests', id }: after a pause, once nothing moves any more and `keep` (if there is one in this phase) is out
//        { type: 'opened', id, classes }: the names behind the numbers of the target in the order of this run, null for a number
//        { type: 'settled', id, settled }: what openFile found out with a pass of its own
//        { type: 'result', id, result }   { type: 'answer', id, ask, … }   { type: 'error', id, ask?, message, code, reason, friendly }
import { planOf, problemOf, runStream } from '../core/stream.js'
import { pack, squeeze } from '../ui/run/pack.js'
import { hearPlaces, openFrom, survey } from './pieces.js'
import { crc32 } from './crc.js'

let models = {}
try { models = import.meta.glob('../models/*/model.js') } catch { /* Node has no glob: the caller gives `load` */ }
const loadModel = async (slug) => {
  const open = models[`../models/${slug}/model.js`]
  if (!open) throw Object.assign(new Error(`There is no model called ${slug}.`), { code: 'model' })
  return (await open()).default
}

/** Lets a reading rest between two parts, or ends it: the `control` of pieces.js. */
function makeControl() {
  let gate = null, open = null
  const control = {
    stopped: false,
    wait: () => gate,
    hold() { if (!control.stopped) gate ??= new Promise((go) => { open = go }) },
    go() { open?.(); gate = open = null },
    end() { control.stopped = true; control.go() },
  }
  return control
}

export function serve(port, load = loadModel) {
  const jobs = new Map() // id → { control, run, model, state, source, line }
  const post = (type, id, more, move) => port.postMessage({ type, id, ...more }, move ?? [])
  const fail = (id, ask, e) => post('error', id, { ask, message: String(e?.message ?? e), code: e?.code ?? 'model', reason: e?.reason ?? null, friendly: e?.friendly === true })

  async function train(id, job, { slug, from, options: { resume = null, ...options } }) {
    const { control } = job, onReport = (report) => post('report', id, { report }), onKeep = (keep) => post('keep', id, { keep })
    job.model = await load(slug)
    job.source = await openFrom(from, { control, onReport })
    post('opened', id, { classes: job.source.info.classes ?? null })
    if (job.source.settled && !from.settled) post('settled', id, { settled: job.source.settled })
    for (let keep = resume; ;) {
      await control.wait()
      if (!jobs.has(id)) return
      const run = job.run = runStream(job.model, job.source, { look: true, ...options, resume: keep, onReport, onKeep })
      if (control.stopped) run.stop('user')
      let list = [], sent = 0
      const flush = () => { if (list.length) post('frames', id, { frames: list }); list = []; sent = performance.now() }
      try {
        for await (const frame of run) { list.push(frame); if (performance.now() - sent > 16) flush() }
      } catch (e) {
        flush()
        if (e.paused) onKeep(e.paused.keep) // the file is gone: what was learned until then is not
        throw e
      }
      flush()
      const { state, save, predict, proba, ...result } = await run.result
      if (result.paused) { keep = result.paused.keep; onKeep(keep); post('rests', id); continue }
      Object.assign(job, { state, run: null, source: null })
      post('result', id, { result })
      return
    }
  }

  async function open(id, job, { slug, from, options: { params, way, passes, seed = 1 } = {} }) {
    const model = await load(slug), plan = planOf(model, params, way, passes), source = await openFrom(from, { control: job.control, onReport: (report) => post('report', id, { report }) })
    const { rows, parts, size, d, classes, columns, target, stats } = source.info, print = source.survey?.print ?? await source.print()
    const problem = problemOf(model, { rows, d, k: classes?.length ?? 0, y: target, stats })
    if (problem) throw Object.assign(new Error(problem), { code: 'input', friendly: true })
    Object.assign(job, { source, mix: plan.mix, seed, line: Promise.resolve() })
    post('result', id, { result: { file: { print, size, rows, parts, bytes: rows * (d + (target ? 1 : 0)) * 4, d, classes, columns, target }, stats, whole: source.info.bytes, survey: source.survey ?? null, settled: source.settled ?? null, recipe: source.recipe ?? null, columns: source.used ?? null } })
  }

  /** One piece as the bytes that travel. The source has room for one at a time. */
  async function piece({ source, mix, seed }, { id, ask, pass, part }) {
    const { X, y, n, spans, bytes } = await source.next({ pass, part, mix, seed }), { d, parts } = source.info
    const head = { n, d, type: 'f32', y: Boolean(y), pass, part, of: parts, ...(spans.length === 1 ? { from: spans[0][0] } : { spans }) }
    const all = pack(head, X.subarray(0, n * d), y?.subarray(0, n)), check = crc32(all), { bytes: small, gzip } = await squeeze(all)
    post('answer', id, { ask, piece: { bytes: small, gzip, check, rows: n, size: bytes } }, [small.buffer])
  }

  async function handle(m) {
    const { id, type } = m, job = jobs.get(id)
    if (type === 'pause') { job?.control.hold(); if (job?.run?.keep()) job.run.pause(); else { job?.run?.hold(); post('rests', id) } return }
    if (type === 'resume') { job?.control.go(); job?.run?.go(); return }
    if (type === 'stop') { job?.control.end(); job?.run?.stop('user'); return }
    if (type === 'drop') { jobs.delete(id); job?.control.end(); job?.run?.stop('user'); return }
    if (type === 'predict' || type === 'save') {
      if (job?.state === undefined) throw new Error('This model is not trained yet.')
      const { model, state } = job
      if (type === 'save') post('answer', id, { ask: m.ask, saved: model.save(state) })
      else post('answer', id, { ask: m.ask, values: model.predict(state, m.X, m.n), proba: m.proba && model.proba ? model.proba(state, m.X, m.n) : null })
      return
    }
    if (type === 'piece') {
      if (!job?.source) throw new Error('This file is not open.')
      await (job.line = job.line.catch(() => {}).then(() => piece(job, m)))
      return
    }
    const mine = { control: makeControl() }, { control } = mine, onReport = (report) => post('report', id, { report })
    jobs.set(id, mine)
    if (type === 'train') await train(id, mine, m)
    else if (type === 'open') await open(id, mine, m)
    else if (type === 'survey') post('result', id, { result: await survey(m.file, { control, onReport, asked: m.asked ?? {} }) })
    else if (type === 'write') { const { write } = await import('./samples-large.js'); post('result', id, { result: await write(m.sample, { control, onPart: (part) => onReport({ part }) }) }) }
  }
  hearPlaces((place) => port.postMessage({ type: 'place', place }))
  port.onmessage = ({ data }) => { handle(data).catch((e) => { if (data.ask !== undefined || jobs.has(data.id)) fail(data.id, data.ask, e) }) }
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) serve(globalThis)
