// A small server of the section for the browser tests: it trains with the real models, in this process, and keeps everything
// in memory. Contract: sid-be/services/ml/README.md. For open(path, { api: standIn().answer }).
//
//   standIn({ card: true, line: false, ms, slow })   card: is the graphics card on?   line: a run waits until go() is called
//                                              ms: how long a run may learn   slow: so many ms pass between two frames
//                                              left: seconds on the card that are left for today
//                                              cut: after so many frames the time of a run is up
//                                              takes: the place for a run that was ordered with where: 'auto'; move(id, where) puts one that waits into the other line
//                                              old: a server from before 'auto', that refuses it
//                                              rounds: pictures that only the card has are learned from in reports like those of the card
import { gunzipSync } from 'node:zlib'
import { mergeViews } from '../../../src/ml/core/fit.js'
import { runModel } from '../../../src/ml/core/run.js'
import { loadSet } from '../../../src/ml/data/index.js'
import { unpack } from '../../../src/ml/ui/run/pack.js'
import { BASE } from './kit.mjs'

const plain = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v, (x) => (Number.isFinite(x) ? x : null)) : v)
const MB = 1048576
/** In the place of Fashion-MNIST, which only the card has: 200 digits drawn on 28 × 28 points. */
async function pictures() {
  const { X, y } = await loadSet('digits'), n = 200, d = 784, big = new Float64Array(n * d)
  for (let i = 0; i < n; i++) for (let p = 0; p < d; p++) big[i * d + p] = X[i * 64 + Math.floor(Math.floor(p / 28) * 8 / 28) * 8 + Math.floor((p % 28) * 8 / 28)] * 16
  return { X: big, y: y.slice(0, n), n, d, classes: Array.from({ length: 10 }, (_, k) => String(k)), columns: Array.from({ length: d }, (_, j) => ({ name: `p${j}`, kind: 'number' })), target: { name: 'y', kind: 'class' } }
}

/** The share that is right after a round, in those reports. */
export const rightAfter = (round) => 0.8 + 0.1 * (1 - 0.6 ** round)
/** As the card reports: what was measured on rows kept aside is repeated until the next round, and the steps are first counted without keeping any aside. */
async function asOnCard({ params: p }, say) {
  const learns = 56000, aside = Math.round(learns * (p.aside ?? 0)), per = Math.ceil((learns - aside) / p.size), all = p.rounds * per, parts = 8
  await new Promise((go) => setTimeout(go, 700)) // it loads the pictures first
  for (let k = 0, points = []; k <= p.rounds * parts; k++) {
    const step = k ? Math.round(k * per / parts) : 1, over = Math.floor(k / parts), loss = 0.3 + 2 * 0.8 ** k
    points.push({ step, loss, ...(p.aside ? { right: over ? rightAfter(over) : 0.09, held: over ? 0.35 - 0.005 * over : 2.39 } : p.middle ? {} : { right: k ? rightAfter(Math.ceil(k / parts)) + (k % 2 ? 0.05 : -0.05) : 0.09, slope: 0.1 }) })
    if (k % 2 && k < p.rounds * parts) continue
    say('run.progress', { phase: 'step', step, of: k < p.rounds * parts ? p.rounds * Math.ceil(learns / p.size) : all, points, ms: 400 + 30000 * step / all, memory: 120 * MB, temperature: 51 }); points = []
    await new Promise((go) => setTimeout(go, 90))
  }
}

export function standIn({ card = true, line = false, ms = Infinity, slow = 0, left = 900, rounds = false, cut = Infinity, takes = 'server', old = false } = {}) {
  const runs = new Map(), tables = new Map(), asked = []
  let count = 0, waits = line, free = []
  const newId = (kind) => `${kind}${String(++count).padStart(21, '0')}`
  const status = () => ({
    you: { signedIn: false, runsLeft: 60, secondsLeft: { server: 1200, gpu: left }, bytesLeft: 200 * MB, waiting: 0, bytes: 0, maxBytes: 40 * MB, datasets: tables.size, runs: runs.size, models: runs.size, left: null },
    server: { on: true, running: false, waiting: 0, estimateMs: 0 },
    gpu: { on: card, busy: null, waiting: 0, estimateMs: 0, temperature: 45, warm: false, memoryFree: 17e9, memoryTotal: 32e9, models: null, seenAt: Date.now() }, limits: {},
  })

  async function train(run, order, rows) {
    const model = (await import(`../../../src/ml/models/${order.model}/model.js`)).default
    let data = rows
    const far = order.data?.set === 'fashion-mnist' // as the real card: scores, curves and the answers for the rows held back come, but no row and no view
    if (far) data = await pictures()
    else if (order.data?.set) data = await loadSet(order.data.set, { rows: order.data.rows, seed: order.data.seed, noise: order.data.noise })
    if (order.data?.x) { const { x, y, d, ...rest } = order.data; data = { ...rest, X: Float64Array.from(x), y: y && Float64Array.from(y), n: x.length / d, d } }
    run.data = { kind: order.data?.set ? 'set' : 'own', id: order.data?.set ?? null, rows: data?.n ?? 0, features: data?.d ?? 0, classes: data?.classes?.length ?? 0, from: order.data?.set ? { seed: order.data.seed, noise: order.data.noise } : data?.from ?? null }
    if (far) run.data = { ...run.data, rows: order.data.rows, from: null }
    if (waits) await new Promise((go) => free.push(go))
    const say = (type, more) => run.events.push({ seq: run.events.length + 1, type, at: Date.now(), ...more }), log = (what, more) => say('run.log', { lines: [{ at: Date.now(), what, ...more }] })
    run.status = 'running'; log('slot', { attempt: 1 })
    say('run.started', { attempt: 1, goesOn: false, rows: run.data.rows, features: data?.d })
    try {
      const work = runModel(model, { data, params: order.params, way: order.way, seed: order.seed, look: !far, budget: { ms } })
      let n = 0, sum = null, list = []
      if (far && rounds) await asOnCard(order, say)
      const send = () => { const last = list.at(-1); if (last && !(far && rounds)) say('run.progress', { phase: last.phase, step: last.step, of: last.of, frames: far ? undefined : list, points: list.map((f) => ({ step: f.step, ...f.values })), ms: n, memory: 120 * MB, temperature: run.where === 'gpu' ? 51 : undefined }); list = [] }
      // views hold only what changed: what is left out of one frame goes into the next that is drawn
      for await (const f of work) {
        if (slow) await new Promise((go) => setTimeout(go, slow))
        if (run.finishedAt || run.stopping) return // it was stopped
        if (n + 1 === cut) work.stop('time')
        const { views: seen, ...words } = f, views = far ? null : seen, drawn = n++ < 60 || f.step === f.of
        if (views) sum = sum ? mergeViews(sum, views) : views
        list.push(drawn && sum ? { ...words, views: sum } : words)
        if (drawn) sum = null
        if (list.length >= 20) send()
      }
      if (sum && list.length) list.at(-1).views = sum
      send()
      const { state, save, predict, proba, ...result } = await work.result // eslint-disable-line no-unused-vars
      run.state = JSON.parse(JSON.stringify(save(), plain))
      Object.assign(run, { status: 'done', finishedAt: Date.now(), scores: result.scores, modelId: `m${run.id}`, early: result.stopped, ms: far && rounds ? 30400 : n, memory: 120 * MB, temperature: run.where === 'gpu' ? 51 : null })
      run.result = JSON.parse(JSON.stringify(far ? { ...result, rows: { train: null, test: result.rows.test }, held: { ...result.held, every: 1, y: Array.from(result.rows.test, (i) => data.y[i]) }, n: { train: 56000, test: 14000 } } : result, plain))
      log('end', { status: 'done', ms: run.ms }); say('run.done', { run: shown(run), result: run.result })
    } catch (e) { Object.assign(run, { status: 'failed', finishedAt: Date.now(), code: 'FAILED', error: e.message }); say('run.failed', { run: shown(run), code: 'FAILED', message: e.message }) }
  }
  const shown = ({ events, state, result, order, ...run }) => run // eslint-disable-line no-unused-vars

  async function answer(route) {
    const ask = route.request(), url = new URL(ask.url()), method = ask.method(), path = url.pathname.replace(/^.*?\/api\/ml/, '')
    const head = { 'access-control-allow-origin': new URL(BASE).origin, 'access-control-allow-credentials': 'true' }
    const json = (data, code = 200) => route.fulfill({ status: code, headers: head, contentType: 'application/json', body: JSON.stringify({ status: true, data }, plain) })
    const no = (code, state) => route.fulfill({ status: state, headers: head, contentType: 'application/json', body: JSON.stringify({ status: false, code, message: code }) })
    if (!url.pathname.includes('/api/ml')) return route.abort()
    asked.push(`${method} ${path}`)
    const body = () => { const b = ask.postDataBuffer(); return ask.headers()['content-encoding'] === 'gzip' ? gunzipSync(b) : b }
    const packed = () => { const b = body(); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
    const [, kind, id, part] = path.split('/')

    if (kind === 'status') return json(status())
    if (kind === 'runs' && method === 'POST' && !id) {
      let order, rows = null
      if (ask.headers()['content-type'] === 'application/json') order = JSON.parse(body().toString())
      else { const { head: h, X, y } = packed(); order = h.run; rows = { ...h, X: Float64Array.from(X), y: y && Float64Array.from(y) } }
      if (old && order.where === 'auto') return route.fulfill({ status: 400, headers: head, contentType: 'application/json', body: JSON.stringify({ status: false, code: 'VALIDATION', message: 'where', field: 'where' }) })
      const run = { id: newId('r'), auto: order.where === 'auto', name: order.name ?? null, model: order.model, way: order.way, params: order.params, seed: order.seed, where: order.where === 'auto' ? takes : order.where, look: true, status: 'queued', position: 1, inLine: 1, estimateMs: 4000, data: null, createdAt: Date.now(), finishedAt: null, events: [], order }
      runs.set(run.id, run)
      run.events.push({ seq: 1, type: 'run.queued', position: 1, inLine: 1, estimateMs: 4000, where: run.where, why: 'new' })
      run.events.push({ seq: 2, type: 'run.log', lines: [{ at: Date.now(), what: 'ordered', where: run.where, auto: run.auto }] })
      const first = { ...shown(run) }
      train(run, order, rows)
      return json({ run: first }, 202)
    }
    if (kind === 'runs' && !id) { const want = url.searchParams.get('status')?.split(','); return json({ items: [...runs.values()].filter((r) => !want || want.includes(r.status)).map(shown).reverse(), next: null }) }
    if (kind === 'runs' && id === 'compare') {
      const list = (url.searchParams.get('ids') ?? '').split(',').map((x) => runs.get(x))
      return list.length > 1 && list.every(Boolean) ? json({ runs: list.map((r) => ({ ...shown(r), result: r.result ?? null, curves: null })), differ: [] }) : no('NOT_FOUND', 404)
    }
    if (kind === 'runs') {
      const run = runs.get(id)
      if (!run) return no('NOT_FOUND', 404)
      if (part === 'events') {
        const after = +url.searchParams.get('after')
        for (let n = 0; n < 40 && !run.events.some((e) => e.seq > after); n++) await new Promise((r) => setTimeout(r, 50))
        return route.fulfill({ status: 200, headers: head, contentType: 'text/event-stream', body: run.events.filter((e) => e.seq > after).map((e) => `id: ${e.seq}\nevent: ${e.type}\ndata: ${JSON.stringify(e, plain)}\n\n`).join('') || ': hb\n\n' }).catch(() => {})
      }
      if (part === 'model') return run.state ? json({ ...shown(run), state: run.state }) : no('NO_RESULT', 404)
      if (part === 'stop') { // one that learns says at once that it ends, and a moment later that it is over
        const note = (type, more) => run.events.push({ seq: run.events.length + 1, type, at: Date.now(), ...more })
        const over = () => { Object.assign(run, { status: 'stopped', stopping: false, finishedAt: Date.now() }); note('run.stopped', { run: shown(run), result: null }) }
        if (!run.finishedAt && !run.stopping) { if (run.status === 'running') { run.stopping = true; note('run.stopping', { within: 5000 }); setTimeout(over, 1200) } else over() }
        return json({ run: shown(run) })
      }
      if (method === 'DELETE') { runs.delete(id); return json({ deleted: true }) }
      return json({ run: { ...shown(run), result: run.result ?? null, curves: null } })
    }
    if (kind === 'models' && !id) return json({ items: [...runs.values()].filter((r) => r.state).map((r) => ({ id: `m${r.id}`, runId: r.id, name: r.name, model: r.model, way: r.way, params: r.params, data: r.data, scores: r.scores, bytes: 2000, createdAt: r.finishedAt })), next: null })
    if (kind === 'datasets' && method === 'POST') { const b = body(), { head: h } = packed(), set = { id: newId('d'), name: h.name, source: h.source, rows: h.n, columns: h.columns, recipe: h.recipe ?? null, bytes: b.length, createdAt: Date.now(), updatedAt: Date.now() }; tables.set(set.id, { set, bytes: b }); return json({ dataset: set }, 201) }
    if (kind === 'datasets' && !id) return json({ items: [...tables.values()].map((t) => t.set), next: null })
    if (kind === 'datasets') {
      const t = tables.get(id)
      if (!t) return no('NOT_FOUND', 404)
      return part === 'rows' ? route.fulfill({ status: 200, headers: head, contentType: 'application/octet-stream', body: t.bytes }) : json({ dataset: { ...t.set, runs: 0 } })
    }
    return no('NOT_FOUND', 404)
  }
  return { answer: (route) => answer(route).catch((e) => { console.log(`the stand-in: ${e.message.slice(0, 200)}`); return route.abort().catch(() => {}) }), asked, runs, move(id, where) { const run = runs.get(id); run.where = where; run.events.push({ seq: run.events.length + 1, type: 'run.queued', at: Date.now(), position: 1, inLine: 1, estimateMs: 4000, where, why: 'moved' }) }, go() { waits = false; for (const f of free.splice(0)) f() } }
}
