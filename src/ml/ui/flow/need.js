// What a run would need in each place, and whether the place can give it. Numbers only, no page.
//
//   placesFor(job, model, status, speed) → [{ id, can, code, say, fit, need, most, cut, state, wait }]
//     job      { slug, rows, columns, classes?, params, way, file?, bytes?, from? }      bytes: of the file
//     status   the answer of GET /api/ml/status, null while it is asked, { error } when it did not come
//     speed    of this browser, run/speed.js. The server and the card say their own pace
//     can      false with `code` and `say`: why not. fit: { rows } that would do
//     need     { rows, bytes, ms, send }      ms: null for a file that is learned in pieces, cost() counts training with all rows in memory. send: bytes that go there
//     cut      let in, although it is expected to take longer than a run may: it may end early
//     most: the same of the place, null where there is no limit
//     sample   so many rows are taken from a file that is larger than the model can hold
//     state    { tone: 'good' | 'warm' | 'bad' | 'quiet', word }     wait: { ahead, ms }
//
// The server decides with the same numbers, in services/ml/plan.js. What is changed here has to change there too, or a
// visitor is refused what was offered: scripts/ml/test-flow.mjs compares both.
import { cleanParams, splitOf } from '../../core/run.js'
import { about, IN, many, rows as count, size, time } from './fmt.js'

const MB = 1048576, MINUTE = 60_000
// Until the server has said it itself (GET /status).
export const LIMITS = {
  server: { bytes: 300 * MB, planned: 200 * MB, ms: 5 * MINUTE, streamMs: 15 * MINUTE, ops: 1e12, cells: 2e7 },
  gpu: { bytes: 3072 * MB, planned: 3072 * MB, ms: 10 * MINUTE, streamMs: 30 * MINUTE, ops: 1e14, cells: 2e8 },
  pack: 7.5 * MB,
}
const limitOf = (id, status) => {
  const own = LIMITS[id], said = status?.limits?.[id]
  if (!own || !said) return own
  return { bytes: said.memory ?? own.bytes, planned: said.plan ?? said.memory ?? own.planned, ms: said.runMs ?? own.ms, streamMs: said.streamMs ?? own.streamMs, ops: said.ops ?? own.ops, cells: said.cells ?? own.cells }
}
// How long a run takes there: startMs and then stepMs for each step of cost(). Above mostMs it is refused.
const PACE = { server: { startMs: 600, stepMs: 1.5e-6, mostMs: 510_000 }, gpu: { startMs: 5000, stepMs: 7e-8, mostMs: 6_000_000 } }
function paceOf(id, slug, status) {
  const said = status?.[id]?.pace, ops = status?.limits?.[id]?.ops
  if (said) return { ...said, ...said.models?.[slug], ops: LIMITS[id].ops } // limits.ops is made of the usual pace, for pages that don't know this one
  return ops ? { ...PACE[id], mostMs: Infinity, ops } : { ...PACE[id], ops: LIMITS[id].ops } // a server from before it had a pace decides by the steps
}
const HERE = 1024 * MB      // a browser gives a page about that much without trouble
const PIECE = 300 * MB      // the most a run from a file takes, whatever its size
const SLOW = 2048 * MB      // at 20 Mbit/s that is a quarter of an hour, as long as a run with a file may take on the server

/** What n rows of this job need: weigh(n) → { ops, bytes }. The steps are those of the rows that are learned from, the memory is that of all. */
function costOf(model, job) {
  if (!model?.cost) return () => ({ ops: 0, bytes: 0 })
  const wish = { d: job.columns || 1, params: cleanParams(model, job.params), way: job.way ?? model.ways?.[0]?.id ?? null, classes: job.classes ?? 0, look: false }, all = splitOf(model) === 'none'
  const cost = (n, what) => { try { const v = model.cost({ n, ...wish })?.[what]; return v > 0 && v < Infinity ? v : 0 } catch { return 0 } }
  return (n) => ({ ops: cost(all ? n : Math.ceil(n * 0.8), 'ops'), bytes: cost(n, 'bytes') })
}
/** How often a run reads its file when nobody chose it: [least, most, usual] of the model, as in core/stream.js. */
const passesOf = (model, job) => {
  const given = Object.fromEntries((model.params ?? []).map((p) => [p.id, p.def])), say = model.stream.passes
  const [least, , usual] = (typeof say === 'function' ? say({ params: { ...given, ...job.params }, way: job.way ?? model.ways?.[0]?.id }) : say) ?? [1]
  return job.params?.passes ?? usual ?? least
}

/** The most rows for which `fits` is true, in numbers people like: 41,000 and not 41,383. 0 when that is fewer than a model needs. */
export function mostRows(fits, top, least = 0) {
  if (fits(top)) return top
  let low = 0, high = top
  while (high - low > 1) { const mid = Math.floor((low + high) / 2); if (fits(mid)) low = mid; else high = mid }
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(low || 1)) - 1)
  return low < least ? 0 : Math.max(least, Math.floor(low / unit) * unit)
}

export function placeFor(id, job, model, status, speed) {
  const [least, top = 1e7] = model?.needs?.rows ?? [0, 1e7], plain = model?.needs === null, limit = limitOf(id, status)
  const streams = Boolean(job.file || job.large) && Boolean(model?.stream), n = job.rows ?? 0
  const sent = !job.from?.set && !job.dataset && !streams && !plain // as in wordsOf() of run/remote.js: the rows themselves go along, also those of a sample
  const here = id === 'browser', d = job.columns || 1, room = here ? HERE : limit.planned, cost = costOf(model, job)
  const pace = here ? { startMs: 0, stepMs: 1 / speed, mostMs: Infinity, ops: Infinity } : paceOf(id, job.slug, status)
  // In the process of the server the numbers are there twice: as a whole, and split into rows to learn from and rows held back.
  const weigh = (k) => { const { ops, bytes } = cost(k); return { ops, bytes: bytes + k * (d + 1) * (id === 'server' ? 16 : 8), ms: pace.startMs + ops * pace.stepMs, pack: sent && !here ? k * (d + 1) * 4 : 0 } }
  const fits = (k) => { const { ops, bytes, ms, pack } = weigh(k); return bytes <= room && ms <= pace.mostMs && ops <= pace.ops && pack <= LIMITS.pack && (here || k * d <= limit.cells) }
  const whole = plain || (n <= top && fits(n)), most = plain ? null : mostRows(fits, whole ? top : Math.min(n, top), least), large = Boolean(job.file || job.large)
  // A model that can't learn in pieces gets a fair sample of a large file, as many rows as it can take.
  const sample = large && !streams && n > most ? most : null, used = sample ?? n, all = weigh(used)
  const passes = streams ? passesOf(model, job) : 1
  const out = {
    id, can: true, code: null, say: null, fit: null, sample, streams, sent: sent && !here,
    need: { rows: plain ? null : used, bytes: streams ? PIECE * 0.6 : all.bytes, ms: all.ops && !streams ? all.ms : null, passes, send: streams && !here ? n * (d + 1) * 4 * passes : all.pack },
    most: { rows: plain || streams ? null : whole ? Math.max(most, n) : most, bytes: here ? (streams ? PIECE : HERE) : limit.bytes, ms: here ? null : streams ? limit.streamMs : limit.ms },
    cut: false, state: { tone: 'good', word: 'Ready' }, wait: null,
  }
  const not = (code, say, fit = null) => Object.assign(out, { can: false, code, say, fit })

  if (!here) {
    const s = status?.[id]
    if (!status) out.state = { tone: 'quiet', word: 'Asking' }
    else if (status.error) { out.state = { tone: 'bad', word: 'No answer' }; return not(status.error.code ?? 'AWAY', 'The server does not answer right now. This browser works as always.') }
    else if (!s?.on) { out.state = { tone: 'quiet', word: 'Off right now' }; return s?.closed ? not('PLACE_OFF', 'It was switched off for a while. This browser works as always.') : not(id === 'gpu' ? 'GPU_OFF' : 'NOT_AVAILABLE', id === 'gpu' ? 'The PC with the card is not on all day. Look again later.' : 'The server takes no runs right now.') }
    else {
      const ahead = (s.waiting ?? 0) + Number(s.running ?? (s.busy === 'ml' ? 1 : 0)), ms = s.estimateMs ?? null, other = s.busy === 'other' || Boolean(s.waits) // waits: the PC needs its memory for something else, and nobody new begins
      const free = s.estimateMs === undefined ? !ahead : ms !== null && ms < 1000 // one may work and another still find room. Null: nobody can say
      out.wait = { ahead, ms: s.estimateMs === undefined && !ahead && !other && !s.warm ? 0 : ms }
      out.state = s.warm ? { tone: 'warm', word: 'Cooling down' } : other ? { tone: 'warm', word: 'Busy with other work' } : !free ? { tone: 'warm', word: ms ? `Free in ${about(ms)}` : ahead ? 'At work' : 'Not free right now' } : { tone: 'good', word: 'Free now' }
    }
    if (model && !(model.where ?? ['browser']).includes(id)) return not('NO_MODEL', id === 'gpu' ? 'This model gains nothing from a graphics card, so it is not offered there.' : 'This model is only trained in the browser.')
    if (id === 'gpu' && s?.models && job.slug && !s.models.includes(job.slug)) return not('NO_MODEL', 'This model does not run on the card yet.')
    const left = status?.you?.secondsLeft?.[id]
    if (left !== undefined && left <= 0) { out.state = { tone: 'quiet', word: 'Used up today' }; return not('TIME_USED', 'Your time there is used up for today. Tomorrow there is new time.') }
  }
  if (plain || !model || !n) return out
  if (n < least) return not('UNFIT', `This model needs at least ${count(least)} rows, here are ${count(n)}.`)
  if (!large && !whole) {
    if (most === top) return not('TOO_BIG', `This model takes at most ${count(top)} rows.`, { rows: top })
    const { bytes, ms, pack } = weigh(Math.min(n, top)), long = ms > pace.mostMs
    const why = long ? `That would take ${about(ms)}${ms > limit.ms ? `, and a training ${IN[id]} may take ${time(limit.ms)}.` : `. Of the ${time(limit.ms)} a training ${IN[id]} may take, its scores need some too.`}`
      : pack > LIMITS.pack ? 'These rows are too many to send at once.' : bytes > room ? `It would need ${size(bytes)} of memory, and one run may take ${size(room)}.` : `That is too much ${IN[id]}.`
    const less = model.params?.some((p) => p.id === 'rounds') ? 'rounds' : 'smaller settings', fit = `ith these settings ${count(most)} rows fit.`
    return most ? not('TOO_BIG', `${why} ${long ? `Fewer rows or ${less} help: w${fit}` : `W${fit}`}`, { rows: most }) : not('TOO_BIG', `${why} Smaller settings help.`)
  }
  const left = status?.you?.pieceBytesLeft, heavy = streams && !here ? out.need.send : 0 // as the server counts it, before the pieces are compressed
  // The rows of a file are a guess until it was read to its end: near the limit the server decides, which counts exactly.
  if (!here && Number.isFinite(left) && heavy > left * 1.1) return not('PIECES_USED', `${job.file ? 'This file' : 'These rows'} would be ${passes > 1 ? `sent ${passes} times, about ${size(heavy)} in all` : `about ${size(heavy)} to send`}. You have ${size(left)} left for today. In this browser nothing has to be sent.`)
  const fair = sample ? `Learns from a fair sample of ${many(sample)} rows out of ${many(n)}.` : ''
  if (streams) out.say = here ? 'Reads the file piece by piece. It stays on this device.' : `The file is sent there piece by piece, at most ${size(heavy)}${passes > 1 ? ` in ${passes} passes` : ''}. The file itself is not kept.${heavy > SLOW ? ' On a slow line that can take long. In this browser nothing has to be sent.' : ''}`
  else if (sent) out.say = `${fair} ${here ? 'The rows stay on this device.' : `${sample ? 'These rows' : 'The rows'}, the names of the columns and the name of the table are sent there for this run.`}`.trim()
  else if (sample) out.say = fair
  out.cut = !here && out.need.ms > limit.ms
  if (out.cut) out.say = `${out.say ?? ''} It may need longer than ${time(limit.ms)}. Then it ends there, with what it has learned by then.`.trim()
  return out
}
export const LONG = 10 * MINUTE // whoever would wait longer reads first that this browser can begin at once (auto.js, Waiting.jsx)
export const placesFor = (job, model, status, speed) => ['browser', 'server', 'gpu'].map((id) => placeFor(id, job, model, status, speed))
