// A run in this browser out of a file that is too large to be held, or out of rows that are
// made while it runs (src/ml/data/pieces-client.js). It can rest, and go on another day with
// the same file: the look at the file is kept once, what the model has learned every 20 seconds (kept.js).
import { orderId } from '../../../api/ml.js'
import { makeFacts } from './facts.js'
import { again, dropRun, keepRun } from './kept.js'
import { reader } from './stream.js'

const CURVE = 1500 // points of the curves that are kept for later

export async function startHere(job, ears, kept = null) {
  const { startStream, surveyFile } = await reader()
  const id = kept?.id ?? `here-${orderId()}`, options = kept?.options ?? { params: job.params, way: job.way, seed: job.seed, share: job.share, show: job.show, auto: Boolean(job.auto) }
  const curve = kept?.curve ?? []
  let rests = false // frames of the piece that was being learned still come after a pause
  let run = null, gone = false, over = false, keep = kept?.keep ?? null
  let from = kept?.from ?? (job.file ? { file: job.file, recipe: job.recipe, survey: job.survey, asked: job.asked } : { made: job.large })

  const facts = makeFacts((lines) => { if (!gone) ears.onLog?.(lines) }, { auto: job.auto, resumed: Boolean(keep) })
  const tell = (change) => { if (!gone) ears.onRemote(change) }
  const entry = () => { const { file, ...rest } = from; return { id, where: 'browser', slug: job.slug, name: job.file?.name ?? kept?.name ?? null, print: from.survey?.print ?? null, from: rest, options, keep, curve: thin(curve) } }
  let unkept = false, writing = null, rested = null // rested: whoever pressed Pause waits for this
  const keepNow = () => { writing = keepRun(entry()).then((ok) => { if (ok !== unkept || over) return; unkept = !ok; tell({ unkept }) }) }
  const learn = (list) => { for (const { phase, step, of, values } of list) if (values) curve.push({ phase, step, of, values }) }

  /** The first look at the whole file is asked for by itself, because going on another day needs it. */
  async function look() {
    if (!from.file || from.survey) return
    run = surveyFile(from.file, { asked: from.asked, onReport: (report) => { if (!gone && !over) { facts.report(report); ears.onReport(report) } } })
    const survey = await run.result
    run.drop()
    facts.looked(survey.n, survey.columns?.length, from.file.size)
    from = { ...from, survey }
    if (!over && !gone) keepNow()
  }
  function begin() {
    const mine = startStream(job.slug, from, { ...options, resume: keep ?? undefined }, {
      onFrames: (list) => { if (run !== mine || gone) return; learn(list); facts.frames(list); if (!rests) tell({ status: 'running', why: null }); ears.onFrames(list, { old: false }) },
      onReport: (report) => { if (run === mine && !gone) { facts.report(report); ears.onReport(report) } },
      onOpen: (classes) => { if (run === mine && classes) tell({ classes }) },
      onSettled: (settled) => { if (run !== mine || over) return; from = { ...from, settled }; keepNow() },
      onKeep: (now) => { if (run !== mine || over) return; keep = now; facts.kept(now); keepNow() },
      onRest: () => { if (run === mine) Promise.race([writing, new Promise((go) => { setTimeout(go, 5000) })]).then(() => rested?.()) },
      onResult: (result) => { if (run !== mine || gone) return; over = true; rested?.(); dropRun(id); facts.done(result); tell({ status: 'over' }); ears.onDone(result) },
      onError: (error) => { if (run !== mine || gone || over) return; over = true; rested?.(); facts.failed(error); tell({ status: 'over' }); ears.onError(error) },
    })
    run = mine
    if (!from.file && !keep) keepNow() // a file was kept after the look at it
  }
  tell({ id, where: 'browser', link: 'open', status: kept ? 'paused' : 'reading', why: kept ? 'away' : null })
  if (kept) {
    if (from.survey) tell({ file: { name: kept.name, size: from.survey.print.size } })
    if (curve.length) ears.onFrames(curve, { old: true })
  } else {
    facts.begin()
    look().then(() => { if (!over && !gone) begin() }, (e) => { if (over || gone) return; over = true; facts.failed(e); tell({ status: 'over' }); ears.onError(e) })
  }

  return {
    stop() { over = true; rested?.(); run?.stop(); facts.stopped(); dropRun(id); tell({ status: 'over', file: null }) },
    /** What it has learned by now is kept already; the worker goes with the page. */
    end() { gone = true; rested?.(); run?.drop() },
    predict: (X, n, how) => run.predict(X, n, how),
    save: () => run.save(),
    /** It rests when what it has learned is written down. Not before it learns: half a look at the file is of no use later. */
    async hold() {
      if (!run || over || (!from.survey && !from.made)) return
      rests = true
      const still = new Promise((go) => { rested = go })
      run.pause()
      await still
      rested = null
      if (!over && rests) { facts.gave('visitor'); tell({ status: 'paused', why: 'visitor' }) }
    },
    async goOn(file) {
      if (run && !file) { rests = false; facts.goesOn(); run.resume(); tell({ status: 'running', why: null }); return }
      from = (await again(entry(), file)).from
      rests = false
      facts.goesOn()
      begin()
      tell({ status: 'running', why: null, file: null })
    },
  }
}
const thin = (list) => { const every = Math.ceil(list.length / CURVE); return every > 1 ? list.filter((_, i) => i % every === 0 || i === list.length - 1) : list }
