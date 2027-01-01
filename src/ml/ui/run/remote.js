// A run on the server or on the graphics card. It goes on there when the page is closed;
// openRemote() finds it again. Same form as a run in this browser (engine.js), and the
// trained model answers in this browser once it is done.
//
//   startRemote(job, ears) → handle        openRemote(run, ears) → handle        run: what getRun() gave
//   handle  { stop, end, predict, save, hold, goOn, move }
//   ears    onFrames(list, { old }) onDone(result) onError(error) as in engine.js, and
//           onRemote(change)   for t.remote
//           onReport(report)   for t.flow: the pieces of a large file
//           onClear()          what was drawn is no longer true, it begins anew
import { followRun, getRunModel, MlError, moveRun, newRun, orderId, pauseRun, putPiece, resumeRun, stopRun } from '../../../api/ml.js'
import { wakeModel } from '../../core/client.js'
import { again, dropRun, keepRun, keptRun } from './kept.js'
import { pack } from './pack.js'
import { sender as sending } from './stream.js'
import { framesOf, framesOfCurves, revive } from './revive.js'

const PACK = 7.5 * 1024 * 1024, SMALL = 4000 // bytes of numbers in one pack, and how many go as JSON

/** What goes to the server: { run } as JSON, or { bytes }: a pack. */
export function wordsOf({ slug, way, params, seed, where, name, data, from, dataset, recipe, order, request, look = true }) {
  const run = { model: slug, way, params, seed, where, name, look, request }
  if (order) return { run: { ...run, data: { file: order.file, stats: order.stats } } }
  if (dataset) return { run: { ...run, data: { dataset, recipe } } }
  if (from?.set) return { run: { ...run, data: { set: from.set, rows: from.rows, seed: from.seed, noise: from.noise } } }
  if (!data?.X) return { run: { ...run, data: null } }
  const { X, y, n, d, classes, columns, target } = data, cells = X.length + (y?.length ?? 0)
  const words = { classes: classes ?? undefined, columns, target: target ?? undefined, from: from?.rows }
  if (cells <= SMALL) return { run: { ...run, data: { d, x: [...X], y: y ? [...y] : undefined, ...words } } }
  if (cells * 4 > PACK) throw new MlError('TOO_LARGE', 'These rows are too many to send at once.', { data: { rows: Math.floor(PACK / 4 / (d + (y ? 1 : 0))) } })
  return { bytes: pack({ n, d, type: cells * 8 <= PACK ? 'f64' : 'f32', y: Boolean(y), ...words, run }, X, y) }
}

const stateOf = (run) => ({
  id: run.id, where: run.where, status: ['running', 'paused', 'queued', 'feeding'].includes(run.status) ? run.status : 'over',
  position: run.position || null, inLine: run.inLine ?? null, estimateMs: run.estimateMs ?? null, feed: run.feed ?? null, why: run.why ?? null, until: run.until ?? null,
  memory: run.memory ?? null, temperature: run.temperature ?? null, ms: run.ms ?? null,
})

function make(slug, ears) {
  const away = new AbortController()
  let id = null, status = null, link = null, sender = null, model = null, over = false, gone = false, drawn = 0, known = -1

  const tell = (change) => { if (gone) return; status = change.status ?? status; ears.onRemote(change) }
  const finish = (change = {}) => { over = true; sender?.stop(); sender = null; if (id) dropRun(id); tell({ status: 'over', position: null, file: null, ...change }) }
  const fail = (error) => { if (gone || over) return; finish(); ears.onError(error) }
  const place = (e) => ({ position: e.position || null, inLine: e.inLine ?? null, estimateMs: e.estimateMs ?? null })
  const most = (run) => ({ memory: run?.memory ?? null, temperature: run?.temperature ?? null, ms: run?.ms ?? null })

  function hear(e) {
    if (gone || over) return
    switch (e.type) {
      case 'run.queued': tell({ status: 'queued', why: e.why ?? null, ...place(e) }); break
      case 'run.place': tell(place(e)); break
      case 'run.started':
        tell({ status: 'running', position: null, estimateMs: null, why: null, until: null })
        if (e.attempt > 1 && !e.goesOn && drawn) { drawn = 0; known = -1; ears.onClear() }
        break
      case 'run.feed': { const { type, at, ...feed } = e; tell({ feed }); sender?.want(e); break }
      case 'run.paused': sender?.pause(); tell({ status: 'paused', position: null, why: e.why, until: e.until ?? null }); break
      case 'run.progress': {
        const list = framesOf(e)
        drawn += list.length
        tell({ status: 'running', memory: e.memory ?? null, temperature: e.temperature ?? null, ms: e.ms ?? null })
        if (e.pieces?.length) ears.onLearned?.(e.pieces)
        ears.onFrames(list, { old: e.step <= known })
        break
      }
      case 'run.done':
      case 'run.stopped':
        finish({ ...most(e.run), notKept: e.notKept ?? null })
        ears.onDone(revive(e.result) ?? { slug, stopped: 'user', scores: { train: {}, test: null }, held: null, seen: null })
        break
      case 'run.failed': fail(new MlError(e.code ?? 'FAILED', e.message ?? '')); break
      default:
    }
  }
  /** The trained model, fetched at the first question. */
  const trained = () => (model ??= getRunModel(id, away.signal).then(async ({ state }) => {
    const woken = wakeModel(slug, state)
    await woken.result
    return { state, predict: woken.predict, drop: woken.drop }
  }).catch((e) => { model = null; throw e }))

  /** From now on the pieces of this file are sent when the run asks for them. */
  async function feed(from, options) {
    const { sendRun } = await sending()
    if (gone || over) return
    sender?.stop()
    sender = sendRun({ runId: id, from, put: putPiece, options }, { onReport: (r) => { if (!gone) ears.onReport(r) }, onError: (e) => fail(e) })
  }

  return {
    away, tell, fail, feed,
    get left() { return gone || over },
    listen(run) {
      id = run.id; known = run.step ?? -1
      tell({ ...stateOf(run), link: 'open' })
      link = followRun(id, { onEvent: hear, onLink: (state) => tell({ link: state }), onGone: fail })
    },
    /** Over for longer than its events are kept: what is left is the result and its curves. */
    remember(run) {
      id = run.id
      const list = framesOfCurves(run.curves, run)
      if (list.length) ears.onFrames(list, { old: true })
      if (run.status === 'failed') { fail(new MlError(run.code ?? 'FAILED', run.error ?? '')); return }
      finish(most(run))
      ears.onDone(revive(run.result) ?? { slug, stopped: 'user', scores: run.scores ?? { train: {}, test: null }, held: null, seen: null })
    },
    handle: {
      /** It says itself when it has ended: what it has learned by then may still be worth something. */
      stop() {
        if (over) return
        sender?.stop(); sender = null
        if (!id) { finish(); away.abort(); return }
        tell({ status: 'stopping' })
        stopRun(id).catch(fail)
      },
      /** The page goes, the run stays. */
      end() { gone = true; link?.stop(); sender?.stop(); away.abort(); model?.then((m) => m.drop(), () => {}) },
      predict: (X, n, how) => trained().then((m) => m.predict(X, n, how)),
      save: () => trained().then((m) => m.state),
      async hold() { sender?.pause(); await pauseRun(id) },
      /** With `file`, the same one again, when the page was closed meanwhile. */
      async goOn(file) {
        const kept = await keptRun(id), ready = sender && !file ? null : await again(kept, file)
        const run = status === 'paused' ? await resumeRun(id, kept?.print) : null // it may still wait for its turn
        if (ready) await feed(ready.from, kept.options)
        else sender.resume()
        tell({ ...(run ? stateOf(run) : {}), file: null })
      },
      async move(where) { tell(stateOf(await moveRun(id, where))) },
    },
  }
}

export function startRemote(job, ears) {
  const run = make(job.slug, ears), large = job.file || job.large
  ;(async () => {
    run.tell({ id: null, where: job.where, status: large ? 'reading' : 'sending', link: 'open' })
    let order = null, from = null
    const options = { params: job.params, way: job.way, seed: job.seed }
    if (large) {
      from = job.file ? { file: job.file, recipe: job.recipe, survey: job.survey } : { made: job.large }
      const { orderOf } = await sending(), reading = orderOf(from, { ...options, slug: job.slug }, { onReport: ears.onReport })
      run.away.signal.addEventListener('abort', () => reading.stop())
      order = await reading.result
      from = { ...from, survey: order.survey }
      if (run.left) return
      run.tell({ status: 'sending' })
    }
    const made = await newRun(wordsOf({ ...job, order, request: orderId() }))
    // Stopped or left while the order was on its way: then it has to end there as well.
    if (run.left) { stopRun(made.id).catch(() => {}); return }
    run.listen(made)
    if (large) {
      const { file, ...rest } = from
      keepRun({ id: made.id, where: job.where, slug: job.slug, name: file?.name ?? null, print: order.file.print, from: rest, options })
      await run.feed(from, options)
    }
  })().catch((e) => { if (!run.left) run.fail(e) })
  return run.handle
}

const KEPT = 20 * 3600_000 // the server keeps the events of a finished run for a day
export function openRemote(run, ears) {
  const mine = make(run.model, ears)
  queueMicrotask(() => {
    if (run.finishedAt && Date.now() - run.finishedAt > KEPT) { mine.remember(run); return }
    mine.listen(run)
    if (run.finishedAt || !run.feed) return
    // Rows that are made from a seed need nobody to pick a file.
    keptRun(run.id).then((kept) => {
      if (kept?.from.made) mine.feed(kept.from, kept.options)
      else mine.tell({ file: kept?.from.survey ? { name: kept.name, size: kept.from.survey.print.size } : 'elsewhere' })
    })
  })
  return mine.handle
}
