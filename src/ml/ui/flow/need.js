// What a run would need in each place, and whether the place can give it. Numbers only, no page.
//
//   placesFor(job, model, status, speeds) → [{ id, can, code, say, fit, need, most, state, wait }]
//     job      { rows, columns, classes?, params, way, file?, bytes?, from? }      bytes: of the file
//     status   the answer of GET /api/ml/status, null while it is asked, { error } when it did not come
//     can      false with `code` and `say`: why not. fit: { rows } that would do
//     need     { rows, bytes, ms }      ms: null for a file that is learned in pieces, cost() counts training with all rows in memory
//     most: the same of the place, null where there is no limit
//     sample   so many rows are taken from a file that is larger than the model can hold
//     state    { tone: 'good' | 'warm' | 'bad' | 'quiet', word }     wait: { ahead, ms }
import { about, many, rows as count, size, time } from './fmt.js'

const MB = 1048576, MINUTE = 60_000
// Until the server has said it itself (GET /status).
export const LIMITS = {
  server: { bytes: 300 * MB, planned: 200 * MB, ms: 5 * MINUTE, streamMs: 15 * MINUTE, ops: 3e11, cells: 2e7 },
  gpu: { bytes: 3072 * MB, planned: 3072 * MB, ms: 10 * MINUTE, streamMs: 30 * MINUTE, ops: 1e14, cells: 2e8 },
  pack: 7.5 * MB,
}
const limitOf = (id, status) => {
  const own = LIMITS[id], said = status?.limits?.[id]
  if (!own || !said) return own
  return { bytes: said.memory ?? own.bytes, planned: said.plan ?? said.memory ?? own.planned, ms: said.runMs ?? own.ms, streamMs: said.streamMs ?? own.streamMs, ops: said.ops ?? own.ops, cells: said.cells ?? own.cells }
}
const HERE = 1024 * MB      // a browser gives a page about that much without trouble
const PIECE = 300 * MB      // the most a run from a file takes, whatever its size
const SLOW = 2048 * MB      // at 20 Mbit/s that is a quarter of an hour, as long as a run with a file may take on the server

const costOf = (model, job, n) => {
  try {
    const c = model?.cost?.({ n: Math.max(1, Math.round(n * 0.8)), d: job.columns || 1, params: job.params ?? {}, way: job.way ?? model.ways?.[0]?.id, classes: job.classes ?? 2, look: false })
    return { ops: c?.ops || 0, bytes: c?.bytes || 0 }
  } catch { return { ops: 0, bytes: 0 } }
}
/** How often a run reads its file when nobody chose it: [least, most, usual] of the model, as in core/stream.js. */
const passesOf = (model, job) => {
  const given = Object.fromEntries((model.params ?? []).map((p) => [p.id, p.def])), say = model.stream.passes
  const [least, , usual] = (typeof say === 'function' ? say({ params: { ...given, ...job.params }, way: job.way ?? model.ways?.[0]?.id }) : say) ?? [1]
  return job.params?.passes ?? usual ?? least
}
const held = (job, n) => n * ((job.columns || 1) + 1) * 8

/** The most rows for which `fits` is true, in numbers people like: 40,000 and not 41,383. */
export function mostRows(fits, top) {
  if (fits(top)) return top
  let low = 0, high = top
  while (high - low > Math.max(1, low / 200)) { const mid = Math.floor((low + high) / 2); if (fits(mid)) low = mid; else high = mid }
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(low || 1)) - 1)
  return Math.floor(low / unit) * unit
}

export function placeFor(id, job, model, status, speed) {
  const [least, top = 1e7] = model?.needs?.rows ?? [0, 1e7], plain = model?.needs === null, limit = limitOf(id, status)
  const streams = Boolean(job.file || job.large) && Boolean(model?.stream), n = job.rows ?? 0
  const sent = !job.from?.set && !job.dataset && !streams && !plain // as in wordsOf() of run/remote.js: the rows themselves go along, also those of a sample
  const fits = (k) => {
    const c = costOf(model, job, k)
    if (id === 'browser') return c.bytes + held(job, k) <= HERE
    return c.bytes + held(job, k) <= limit.planned && c.ops <= limit.ops && k * (job.columns || 1) <= limit.cells && (!sent || k * ((job.columns || 1) + 1) * 4 <= LIMITS.pack)
  }
  const most = plain ? null : mostRows(fits, top), large = Boolean(job.file || job.large)
  // A model that can't learn in pieces gets a fair sample of a large file, as many rows as it can take.
  const sample = large && !streams && n > most ? most : null, used = sample ?? n, cost = costOf(model, job, used)
  const passes = streams ? passesOf(model, job) : 1
  const out = {
    id, can: true, code: null, say: null, fit: null, sample, streams,
    need: { rows: plain ? null : used, bytes: streams ? PIECE * 0.6 : cost.bytes + held(job, used), ms: cost.ops && !streams ? cost.ops / speed : null, passes },
    most: { rows: plain || streams ? null : most, bytes: id === 'browser' ? (streams ? PIECE : HERE) : limit.bytes, ms: id === 'browser' ? null : streams ? limit.streamMs : limit.ms },
    state: { tone: 'good', word: 'Ready' }, wait: null,
  }
  const not = (code, say, fit = null) => Object.assign(out, { can: false, code, say, fit })

  if (id !== 'browser') {
    const s = status?.[id]
    if (!status) out.state = { tone: 'quiet', word: 'Asking' }
    else if (status.error) { out.state = { tone: 'bad', word: 'No answer' }; return not(status.error.code ?? 'AWAY', 'The server does not answer right now. This browser works as always.') }
    else if (!s?.on) { out.state = { tone: 'quiet', word: 'Off right now' }; return not(id === 'gpu' ? 'GPU_OFF' : 'NOT_AVAILABLE', id === 'gpu' ? 'The PC with the card is not on all day. Look again later.' : 'The server takes no runs right now.') }
    else {
      const ahead = (s.waiting ?? 0) + (s.running ?? (s.busy === 'ml' ? 1 : 0)), ms = s.estimateMs ?? null
      out.wait = { ahead, ms }
      out.state = s.warm ? { tone: 'warm', word: 'Cooling down' } : s.busy === 'other' ? { tone: 'warm', word: 'Busy with other work' } : ahead ? { tone: 'warm', word: ms ? `Free in ${about(ms)}` : 'At work' } : { tone: 'good', word: 'Free now' }
    }
    if (model && !(model.where ?? ['browser']).includes(id)) return not('NO_MODEL', id === 'gpu' ? 'This model gains nothing from a graphics card, so it is not offered there.' : 'This model is only trained in the browser.')
    if (id === 'gpu' && s?.models && job.slug && !s.models.includes(job.slug)) return not('NO_MODEL', 'This model does not run on the card yet.')
    const left = status?.you?.secondsLeft?.[id]
    if (left !== undefined && left <= 0) { out.state = { tone: 'quiet', word: 'Used up today' }; return not('TIME_USED', 'Your time there is used up for today. Tomorrow there is new time.') }
  }
  if (plain || !model || !n) return out
  if (n < least) return not('UNFIT', `This model needs at least ${count(least)} rows, here are ${count(n)}.`)
  if (!large && n > most) {
    const k = Math.min(n, top), c = costOf(model, job, k), all = c.bytes + held(job, k), room = limit?.planned ?? HERE
    const why = most === top ? `This model takes at most ${count(top)} rows.`
      : sent && id !== 'browser' && k * ((job.columns || 1) + 1) * 4 > LIMITS.pack ? 'These rows are too many to send at once.'
        : all > room ? `It would need ${size(all)} of memory, and one run may take ${size(room)}.`
          : `It would take longer than the ${time(limit?.ms ?? 0)} a run may have.`
    return most >= Math.max(least, 1) ? not('TOO_BIG', most === top ? why : `${why} ${count(most)} rows would fit.`, { rows: most }) : not('TOO_BIG', `${why} Smaller settings would help.`)
  }
  const left = status?.you?.pieceBytesLeft, heavy = streams ? n * ((job.columns || 1) + 1) * 4 * passes : 0 // as the server counts it, before the pieces are compressed
  // The rows of a file are a guess until it was read to its end: near the limit the server decides, which counts exactly.
  if (id !== 'browser' && Number.isFinite(left) && heavy > left * 1.1) return not('PIECES_USED', `${job.file ? 'This file' : 'These rows'} would be ${passes > 1 ? `sent ${passes} times, about ${size(heavy)} in all` : `about ${size(heavy)} to send`}. You have ${size(left)} left for today. In this browser nothing has to be sent.`)
  const here = id === 'browser', fair = sample ? `Learns from a fair sample of ${many(sample)} rows out of ${many(n)}.` : ''
  if (streams) out.say = here ? 'Reads the file piece by piece. It stays on this device.' : `The file is sent there piece by piece, at most ${size(heavy)}${passes > 1 ? ` in ${passes} passes` : ''}. The file itself is not kept.${heavy > SLOW ? ' On a slow line that can take long. In this browser nothing has to be sent.' : ''}`
  else if (sent) out.say = `${fair} ${here ? 'The rows stay on this device.' : `${sample ? 'These rows' : 'The rows'}, the names of the columns and the name of the table are sent there for this run.`}`.trim()
  else if (sample) out.say = fair
  return out
}
export const placesFor = (job, model, status, speeds) => ['browser', 'server', 'gpu'].map((id) => placeFor(id, job, model, status, speeds[id]))
