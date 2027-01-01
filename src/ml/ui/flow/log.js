// The log of a run in words: one fact (run/facts.js, or `run.log` from the server) becomes one sentence. Numbers only,
// never what stands in the rows. scripts/ml/test-flow.mjs says every sentence once.
//
//   sayFact(fact, { where, titles }) → a sentence, or null for a fact that this page does not know yet
//       where    'browser' | 'server' | 'gpu'      titles   { [phase]: title }, those of the page of the model
//   groupOf(fact) → 'training' | 'data' | 'machine' | 'all'      `all` stands in every one of them
//   clock(at) → 14:05:09      dayOf(at) → 2 January 2027
//   asText(list, { title, … }) → the whole as a text to keep
import { num, words as plain } from '../../stage/fmt.js'
import { many, rows, size, time } from './fmt.js'
import { PHASE, wordsFor } from './words.js'

export const GROUPS = [['all', 'All'], ['training', 'Training'], ['data', 'Data'], ['machine', 'Machine']]
const GROUP = { ordered: 'machine', line: 'machine', moved: 'machine', slot: 'machine', gave: 'machine', use: 'machine', loaded: 'data', piece: 'data', phase: 'training', round: 'training', test: 'training', kept: 'training', saved: 'training', end: 'all' }
export const groupOf = (f) => GROUP[f.what] ?? null

const NAME = { browser: 'this browser', server: 'the server', gpu: 'the graphics card' }
const count = (n, one) => `${many(n)} ${n === 1 ? one : `${one}s`}`
const list = (parts) => parts.filter(Boolean).join(', ')
const GAVE = {
  visitor: 'It rests now, as you wanted. Nothing it has learned is lost',
  slice: 'Its turn is over and others are waiting. It keeps what it has learned',
  late: 'The next part of the file is not here yet, so somebody else learns in between',
  time: 'It rests, because the time for today is used up',
  card: 'It rests, because the graphics card is away',
  away: 'It rests, because its page was closed',
  restart: 'The server was restarted. It keeps its place',
  busy: 'There was too little room to work. It tries again in a moment',
  room: 'The PC needed its memory for something else. It keeps its turn',
}
const SAY = {
  ordered: ({ where, auto }) => `${where === 'browser' ? 'Begins in' : 'Ordered for'} ${NAME[where] ?? NAME.server}${auto ? ', which Automatic chose' : ''}`,
  line: ({ position, inLine }) => (position > 1 ? `Number ${rows(position)}${inLine > 1 ? ` of ${rows(Math.max(inLine, position))}` : ''} in the line` : position === 1 ? 'Next in the line' : null),
  moved: ({ from, to }) => `Went over from ${NAME[from] ?? 'one line'} to ${NAME[to] ?? 'the other'}, where its turn comes sooner`,
  slot: ({ attempt }, { where }) => (where === 'browser' ? (attempt > 1 ? 'Goes on' : 'Begins') : attempt > 1 ? 'Its turn has come again' : 'Its turn has come'),
  loaded: ({ rows: n, columns, bytes, ms }) => list([n > 0 ? `Loaded ${count(n, 'row')}${columns > 0 ? ` and ${count(columns, 'column')}` : ''}` : 'The data are loaded', bytes > 0 && size(bytes), ms >= 50 && `in ${time(ms)}`]),
  piece: ({ pass, passes, part, parts, rows: n, bytes, ms, count: k }) => `${passes > 1 ? `Pass ${rows(pass)} of ${rows(passes)}, part` : 'Part'}${k > 1 ? `s ${rows(part - k + 1)} to ${rows(part)}` : ` ${rows(part)}`}${parts > 0 ? ` of ${rows(parts)}` : ''} learned: ${list([n > 0 && count(n, 'row'), bytes > 0 && size(bytes), ms > 0 && `in ${time(Math.max(ms, 100))}`]) || 'done'}`,
  phase: ({ phase }, { titles }) => (phase === 'done' ? null : PHASE[phase] ?? titles?.[phase] ?? plain(phase ?? '')), // its end has a line of its own
  round: ({ step, of, loss, score }) => `Step ${rows(step)}${of >= step && of > 0 ? ` of ${rows(of)}` : ''}${Number.isFinite(loss) ? `, loss ${num(loss)}` : ''}${Number.isFinite(score) ? `, ${share(score)} right` : ''}`,
  use: ({ memory, temperature, load, speed }) => { const said = list([memory > 0 && `${size(memory)} of memory`, temperature > 0 && `${Math.round(temperature)} °C`, load >= 0 && `${Math.round(load)}% busy`, speed > 0 && `${count(Math.round(speed) || 1, 'row')} a second`]); return said ? said.replace(/^./, (c) => c.toUpperCase()) : null },
  gave: ({ why }) => GAVE[why] ?? 'Its place went to somebody else for a while. It keeps what it has learned',
  kept: ({ bytes }) => `What it has learned so far is kept${bytes > 0 ? `, ${size(bytes)}` : ''}`,
  test: ({ rows: n }) => `Checked on ${count(n, 'row')} it had not seen`,
  saved: ({ bytes }) => `The trained model is kept${bytes > 0 ? `, ${size(bytes)}` : ''}`,
  end: ({ status, ms, code, reason }) => {
    const after = ms >= 50 ? ` after ${time(ms)}` : ''
    if (status === 'failed') return `It broke off${after}: ${wordsFor({ code: code ?? 'FAILED', reason }).title.replace(/^./, (c) => c.toLowerCase())}`
    if (status === 'stopped') return `Stopped${after}`
    return EARLY[code] ? `Ended early${after}, ${EARLY[code]}` : `Done${after}`
  },
}
const EARLY = { time: 'its time was up', TIMEOUT: 'its time was up', memory: 'no memory was left', MEMORY: 'no memory was left' }
const share = (v) => { const p = Math.round(v * 1000) / 10; return `${p >= 100 && v < 1 ? 99.9 : p}%` }

/** One sentence without its full stop. A number that is missing leaves out its part, not the sentence. */
export const sayFact = (f, more = {}) => SAY[f.what]?.(f, more) || null

const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }), DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
export const clock = (at) => TIME.format(at)
export const dayOf = (at) => DAY.format(at)

/** As it stands on the page, with the day where a new one begins. */
export function asText(facts, { title, ...more } = {}) {
  const out = title ? [title] : []
  let day = null
  for (const f of facts) {
    const said = sayFact(f, more), now = dayOf(f.at)
    if (!said) continue
    if (now !== day) { if (out.length) out.push(''); out.push(now); day = now }
    out.push(`${clock(f.at)}  ${said}`)
  }
  return `${out.join('\n')}\n`
}
