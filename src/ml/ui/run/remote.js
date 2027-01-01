// A run on the server or on the graphics card. It goes on there when the page is closed;
// openRemote() finds it again. Same form as a run in this browser (engine.js), and the
// trained model answers in this browser once it is done.
//
//   startRemote(job, ears) → handle        openRemote(run, ears) → handle        run: what getRun() gave
//   handle  { stop, end, predict, save, hold, goOn, move }
//   ears    onFrames(list, { old }) onDone(result) onError(error) as in engine.js, and
//           onRemote(change)   for t.remote
//           onReport(report)   for t.flow: the pieces of a large file
//           onLog(facts)       for t.log: what happened (facts.js)
//           onClear()          what was drawn is no longer true, it begins anew
import { followRun, getRunModel, MlError, moveRun, newRun, orderId, pauseRun, putPiece, resumeRun, stopRun } from '../../../api/ml.js'
import { wakeModel } from '../../core/client.js'
import { makeFacts } from './facts.js'
import { again, keepRun, keptRun, leaveRun } from './kept.js'
import { pack } from './pack.js'
import { sender as sending } from './stream.js'
import { framesOf, framesOfCurves, onlyMeasured, revive } from './revive.js'
import { makeWaits, SPAN } from './waits.js'

const PACK = 7.5 * 1024 * 1024, SMALL = 4000 // bytes of numbers in one pack, and how many go as JSON

/** What goes to the server: { run } as JSON, or { bytes }: a pack. */
export function wordsOf({ slug, way, params, seed, where, auto, name, data, from, dataset, recipe, order, request, look = true }) {
  const run = { model: slug, way, params, seed, where: auto ? 'auto' : where, name, look, request }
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
  id: run.id, where: run.where, auto: Boolean(run.auto), status: run.stopping ? 'stopping' : ['running', 'paused', 'queued', 'feeding'].includes(run.status) ? run.status : 'over',
  position: run.position || null, inLine: run.inLine ?? null, estimateMs: run.estimateMs ?? null, slow: false, feed: run.feed ?? null, why: run.why ?? null, until: run.until ?? null,
  memory: run.memory ?? null, temperature: run.temperature ?? null, ms: run.ms ?? null,
})

function make(slug, ears, begun = null) {
  const away = new AbortController()
  let wish = null // the newest one: it may be there before anybody can send
  let mine = null // what goes on needs, as it is kept: also where the browser keeps nothing
  let told = null // recipe and ranges of a file that this browser has read
  let id = begun, status = null, link = null, sender = null, model = null, over = false, gone = false, drawn = 0, known = -1
  let pace = null // where the steps began: { step, ms }, so that the time still to go can be told
  const measured = onlyMeasured()
  let ending = false // told to stop: what still comes does not make it learn again
  let waiting = false, later = 0 // whether the model waits for the file nearly all the time, and when that is looked at again
  const waits = makeWaits()
  let aside = false // a slow line: others learn while its next pieces come. It stands at the front and goes on by itself, so for the visitor it still runs

  const tell = (change) => { if (gone) return; status = change.status ?? status; ears.onRemote(change) }
  const finish = (change = {}, all = false) => { over = true; sender?.stop(all); sender = null; clearTimeout(later); if (id) leaveRun(id); tell({ status: 'over', position: null, file: null, ...change }) }
  const fail = (error) => { if (gone || over) return; finish(); ears.onError(error) }
  const done = (result) => ears.onDone(told ? { ...result, ...told } : result)
  const place = (e) => ({ position: e.position || null, inLine: e.inLine ?? null, estimateMs: e.estimateMs ?? null })
  /** A run that stands in the line or rests wants nothing, until it says so again. Events of before, told once more, don't count. */
  const forget = (e) => { if (!wish || wish.at > e.at) return false; wish = { ...wish, want: [] }; return true }
  /** How long the steps that are left take at the pace of those so far. Null as long as that would be a guess. */
  const toGo = ({ step, of, ms }) => {
    if (!(step > 0) || !(of > step) || !(ms > 0)) return null
    pace ??= { step, ms }
    const took = ms - pace.ms, done = step - pace.step
    return took > 2000 && done > 0 ? (took / done) * (of - step) : null
  }
  const most = (run) => ({ memory: run?.memory ?? null, temperature: run?.temperature ?? null, ms: run?.ms ?? null })

  function hear(e) {
    if (gone || over) return
    switch (e.type) {
      case 'run.queued':
        aside = e.why === 'late' && e.position === 1 && status === 'running'
        if (aside) { tell({ slow: true }); break } // what is on its way still counts: the feed that follows says what is wanted
        if (forget(e)) sender?.forget()
        tell({ status: 'queued', why: e.why ?? null, ...(e.where && { where: e.where }), ...place(e) }); break
      case 'run.place': if (!aside) tell(place(e)); else if (e.position > 1) { aside = false; tell({ status: 'queued', why: 'late', ...place(e) }) } break
      case 'run.started':
        aside = false
        tell({ status: 'running', position: null, estimateMs: null, why: null, until: null, left: null })
        pace = null
        if (e.attempt > 1 && !e.goesOn && drawn) { drawn = 0; known = -1; tell({ loads: true }); ears.onClear() }
        break
      case 'run.feed': { const { type, at, ...feed } = e; wish = e; tell({ feed }); if (feed.window?.max === 0) sender?.forget(); sender?.want(feed); break } // no window: its place for pieces is gone, and what is on its way too
      case 'run.log': ears.onLog?.(e.lines ?? []); break
      case 'run.paused': forget(e); tell({ status: 'paused', position: null, why: e.why, until: e.until ?? null }); sender?.pause(e.why); break
      case 'run.progress': {
        const list = measured(framesOf(e))
        drawn += list.length
        tell({ status: ending ? 'stopping' : 'running', memory: e.memory ?? null, temperature: e.temperature ?? null, ms: e.ms ?? null, loads: !drawn, left: toGo(e) })
        if (e.pieces?.length) sender?.learned(e.pieces)
        if (list.length) ears.onFrames(list, { old: e.step <= known })
        break
      }
      case 'run.stopping': ending = true; sender?.stop(); sender = null; tell({ status: 'stopping', position: null }); break
      case 'run.done':
      case 'run.stopped':
        finish({ ...most(e.run), notKept: e.notKept ?? null }, e.type === 'run.done')
        done(revive(e.result) ?? { slug, stopped: 'user', scores: { train: {}, test: null }, held: null, seen: null })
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

  /** Whether the model waits for the file. Looked at with every report, and once more when none comes because a part takes so long. */
  function look(r) {
    clearTimeout(later)
    const works = status === 'running' && !aside && !over && !gone, now = waits(works ? r : null, Date.now())
    if (now !== waiting) { waiting = now; tell({ waits: now }) }
    if (works && r.phase === 'train') later = setTimeout(look, SPAN, r)
  }

  /** From now on the pieces of this file are sent when the run asks for them. */
  async function feed(from, options) {
    const { sendRun } = await sending()
    if (gone || over) return
    sender?.stop()
    sender = sendRun({ runId: id, from, put: putPiece, options }, { onReport: (r) => { if (!gone) { ears.onReport(r); look(r) } }, onError: (e) => {
      sender = null
      if (from.file && (e.reason === 'FILE' || e.reason === 'OTHER')) { // it was moved or changed meanwhile: the run rests until it is picked again
        tell({ file: { name: from.file.name, size: from.survey?.print.size ?? from.file.size } })
        pauseRun(id).catch(() => {})
        return
      }
      stopRun(id).catch(() => {}); fail(e)
    } })
    if (wish) sender.want(wish)
  }

  return {
    away, tell, fail, feed,
    get left() { return gone || over },
    get id() { return id },
    knows(facts) { told = facts ?? null; const classes = told?.recipe?.target?.classes; if (classes) tell({ classes }) },
    notes(entry) { mine = entry; return keepRun(entry) },
    listen(run) {
      id = run.id; known = run.step ?? -1; wish = run.feed ?? wish
      tell({ ...stateOf(run), link: 'open' })
      link = followRun(id, { onEvent: hear, onLink: (state) => tell({ link: state }), onGone: fail })
    },
    /** Over for longer than its events are kept: what is left is the result and its curves. */
    remember(run) {
      id = run.id
      const list = measured(framesOfCurves(run.curves, run))
      if (list.length) ears.onFrames(list, { old: true })
      if (run.status === 'failed') { fail(new MlError(run.code ?? 'FAILED', run.error ?? '')); return }
      finish(most(run))
      done(revive(run.result) ?? { slug, stopped: 'user', scores: run.scores ?? { train: {}, test: null }, held: null, seen: null })
    },
    handle: {
      /** It says itself when it has ended: what it has learned by then may still be worth something. */
      stop() {
        if (over) return
        sender?.stop(); sender = null
        if (!id) { finish(); away.abort(); return }
        ending = true
        tell({ status: 'stopping' })
        stopRun(id).catch(fail)
      },
      /** The page goes, the run stays. */
      end() { gone = true; clearTimeout(later); link?.stop(); sender?.stop(); away.abort(); model?.then((m) => m.drop(), () => {}) },
      predict: (X, n, how) => trained().then((m) => m.predict(X, n, how)),
      save: () => trained().then((m) => m.state),
      async hold() { if (!id) return; sender?.pause(); try { await pauseRun(id) } catch (e) { sender?.resume(); throw e } },
      /** With `file`, the same one again, when the page was closed meanwhile. */
      async goOn(file) {
        const kept = (await keptRun(id)) ?? mine, ready = sender && !file ? null : await again(kept, file)
        const run = status === 'paused' ? await resumeRun(id, kept?.print) : null // it may still wait for its turn
        if (ready) await feed(ready.from, kept.options)
        else sender.resume()
        tell({ ...(run ? stateOf(run) : {}), file: null })
      },
      async move(where) { tell(stateOf(await moveRun(id, where))) },
    },
  }
}

const PATIENCE = 120_000, turns = (ms) => new Promise((go) => { setTimeout(go, Math.min(20_000, Math.max(500, ms ?? 2000)) * (0.8 + Math.random() * 0.4)) })
/** The order goes out. When a hundred come in the same minute the server asks for patience: that is ours, the visitor hears of it after two minutes. */
async function take(words, left) {
  const from = Date.now()
  for (;;) {
    try { return await newRun(wordsOf(words)) } catch (e) {
      if (words.auto && e.code === 'VALIDATION' && e.field === 'where') words = { ...words, auto: false } // a server of before, that can't choose itself: the place this page has picked
      else if (e.code === 'BUSY' && !left() && Date.now() - from < PATIENCE) { await turns(e.retryAfterMs); if (left()) throw e }
      else throw e
    }
  }
}

export function startRemote(job, ears) {
  const run = make(job.slug, ears), large = job.file || job.large
  const facts = makeFacts(large ? ears.onLog : null) // until the order is out; after that the server tells them
  ;(async () => {
    run.tell({ id: null, where: job.where, status: large ? 'reading' : 'sending', link: 'open' })
    let order = null, from = null
    const options = { slug: job.slug, params: job.params, way: job.way, seed: job.seed }
    if (large) {
      from = job.file ? { file: job.file, recipe: job.recipe, survey: job.survey, asked: job.asked } : { made: job.large }
      const { orderOf } = await sending(), reading = orderOf(from, options, { onReport: (r) => { facts.reads(r); ears.onReport(r) } })
      run.away.signal.addEventListener('abort', () => reading.stop())
      order = await reading.result
      from = { ...from, survey: order.survey, settled: order.settled }
      run.knows({ recipe: order.recipe, columns: order.columns })
      if (run.left) return
      run.tell({ status: 'sending' })
    }
    const made = await take({ ...job, order, request: orderId() }, () => run.left)
    // Stopped or left while the order was on its way: then it has to end there as well.
    if (run.left) { stopRun(made.id).catch(() => {}); return }
    run.listen(made)
    if (large) {
      const { file, survey, ...rest } = from // the rows that were drawn for pictures are not needed to send it
      run.notes({ id: made.id, where: made.where, slug: job.slug, name: file?.name ?? null, print: order.file.print, from: { ...rest, survey: survey && { ...survey, sample: null } }, options, told: { recipe: order.recipe, columns: order.columns } }).then((ok) => { if (!ok && !run.left) run.tell({ unkept: true }) })
      await run.feed(from, options)
    }
  })().catch((e) => { if (run.left) return; if (!run.id) facts.failed(e); run.fail(e) })
  return run.handle
}

const KEPT = 20 * 3600_000 // the server keeps the events of a finished run for a day
export function openRemote(run, ears) {
  const mine = make(run.model, ears, run.id)
  keptRun(run.id).then((kept) => {
    if (mine.left) return
    mine.knows(kept?.told)
    if (run.finishedAt && Date.now() - run.finishedAt > KEPT) { mine.remember(run); return }
    mine.listen(run)
    if (run.finishedAt || !run.feed) return
    // Rows that are made from a seed need nobody to pick a file.
    if (kept?.from?.made) mine.feed(kept.from, kept.options)
    else mine.tell({ file: kept?.from?.survey ? { name: kept.name, size: kept.from.survey.print.size } : 'elsewhere' })
  })
  return mine.handle
}
