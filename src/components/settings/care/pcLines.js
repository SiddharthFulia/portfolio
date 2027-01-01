// The logs of the programs on the PC with the graphics card: which lines are kept, which are
// on show, what is said about them, and the stream that brings them. It runs only between
// open() and stop(). No browser and no React in here (scripts/test-pc-logs.mjs).
import { count } from './rules.js'

/* ── The lines that are kept ── */
export const KEPT = 5000
const BEFORE = 200, TAIL = 1000 // what stays above the line somebody reads, and how many of the newest stay in any case
const time = (t) => { const ms = typeof t === 'number' ? t : Date.parse(t ?? ''); return Number.isFinite(ms) ? ms : null }
const LEVELS = new Set(['warn', 'error'])
// eslint-disable-next-line no-control-regex
const CODES = /\u001b\[[0-9;?]*[A-Za-z]|[\u0000-\u0008\u000b-\u001f\u007f]/g // colours of a terminal
const clean = (l) => ({ n: l.n, at: time(l.at), program: l.program ?? 'script', level: LEVELS.has(l.level) ? l.level : 'info', text: String(l.text ?? '').replace(CODES, '').trimEnd() })
const lefts = (lines) => lines.reduce((n, l) => n + (l.left ?? 0), 0)
/** Where the first line stands that isn't before `n`. */
export function indexFrom(lines, n) {
  let low = 0, high = lines.length
  while (low < high) { const mid = (low + high) >> 1; if (lines[mid].n < n) low = mid + 1; else high = mid }
  return low
}

//   lines   in the order of their numbers, each one once. `left` in a line: so many are missing right before it
//   older   lines from before the first one were here and had to go
//   left    so many are missing after the last one
export const emptyBook = { lines: [], older: false, left: 0 }

/** Takes in what came. `reading`: the number of the line somebody reads. It stays, whatever comes. */
export function addLines(book, fresh, { skipped = 0, reading = null } = {}) {
  const old = book.lines, last = old.at(-1)?.n ?? -Infinity, first = book.older ? old[0]?.n ?? -Infinity : -Infinity
  let more = fresh.filter((l) => Number.isFinite(l?.n) && l.n >= first).sort((a, b) => a.n - b.n)
  const late = more.length > 0 && more[0].n <= last, has = new Set(late ? old.map((l) => l.n) : [])
  more = more.filter((l, i) => l.n !== more[i - 1]?.n && !has.has(l.n)).map(clean)
  const left = book.left + Math.max(0, skipped || 0)
  if (!more.length) return left === book.left ? book : { ...book, left }
  if (left) more[0].left = left
  const all = late ? [...old, ...more].sort((a, b) => a.n - b.n) : [...old, ...more]
  return { ...shorter(all, reading, book.older), left: 0 }
}
function shorter(lines, reading, older) {
  let over = lines.length - KEPT
  if (over <= 0) return { lines, older }
  const top = Math.min(over, reading == null ? over : Math.max(0, indexFrom(lines, reading) - BEFORE)), rest = lines.slice(top)
  over -= top
  if (over > 0) { // somebody reads far up: then lines between there and the newest go, and it is said where
    const to = rest.length - TAIL, gone = rest.splice(to - over, over), next = to - over
    rest[next] = { ...rest[next], left: (rest[next].left ?? 0) + gone.length + lefts(gone) }
  }
  return { lines: rest, older: older || top > 0 }
}

/* ── The lines on show ── */
/** Is this line about that program? What the script says about it belongs to it: "comfyui stopped (code 1)". */
export function isAbout(program) {
  const name = new RegExp(`\\b${program}\\b`, 'i')
  return (line) => program === 'all' || line.program === program || (line.program === 'script' && name.test(line.text))
}
/** Rows: { n, line } or { n, left }, where lines are missing. What is missing next to a hidden line is said at the next one on show. */
export function rowsOf(book, { program = 'all', bad = false, word = '' } = {}) {
  const rows = [], find = word.trim().toLowerCase(), about = isAbout(program)
  let left = 0
  for (const line of book.lines) {
    left += line.left ?? 0
    if (!about(line) || (bad && line.level === 'info') || (find && !line.text.toLowerCase().includes(find))) continue
    if (left) rows.push({ n: line.n - 0.5, left })
    left = 0
    rows.push({ n: line.n, line })
  }
  left += book.left
  if (left) rows.push({ n: (book.lines.at(-1)?.n ?? 0) + 0.5, left })
  return rows
}
export const linesIn = (rows) => rows.reduce((n, r) => n + (r.line ? 1 : 0), 0)
/** How many came after the line with this number, with those that had to be left out. `some`: only some are on show, and nobody knows what was in the others. */
export const newSince = (rows, n, some = false) => rows.slice(indexFrom(rows, n + 0.25)).reduce((all, r) => all + (r.line ? 1 : some ? 0 : r.left), 0)

/** Where each row begins, and at the end how high they are together. */
export function offsetsOf(rows, heightOf) {
  const at = new Float64Array(rows.length + 1)
  rows.forEach((r, i) => { at[i + 1] = at[i] + heightOf(r) })
  return at
}
/** The last row that begins at or above `y`. */
export function rowAt(offsets, y) {
  let low = 0, high = Math.max(0, offsets.length - 2)
  while (low < high) { const mid = (low + high + 1) >> 1; if (offsets[mid] <= y) low = mid; else high = mid - 1 }
  return low
}
/** From which row to which one (not included) something can be seen, with a little more on both sides. */
export const onShow = (offsets, top, height, more = 300) => (offsets.length < 2 ? [0, 0] : [rowAt(offsets, top - more), rowAt(offsets, top + height + more) + 1])

/** Does the list go on following the newest line? `below`: so many px are left under what can be seen. */
export const follows = (was, { top, before, below }) => (below < 1 ? true : top < before - 0.5 ? false : below < 24 ? true : was)

/** A text in pieces, [text, is it the word]. */
export function piecesOf(text, word) {
  const find = word.trim().toLowerCase(), low = text.toLowerCase(), pieces = []
  if (!find || low.length !== text.length) return [[text, false]]
  let from = 0
  for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, from)) { if (at > from) pieces.push([text.slice(from, at), false]); from = at + find.length; pieces.push([text.slice(at, from), true]) }
  if (from < text.length || !pieces.length) pieces.push([text.slice(from), false])
  return pieces
}

/* ── Words ── */
const format = (options) => new Intl.DateTimeFormat('en-GB', options), CLOCK = format({ hour: '2-digit', minute: '2-digit', second: '2-digit' }), SHORT = format({ hour: '2-digit', minute: '2-digit' }), DAY = format({ day: 'numeric', month: 'long' })
export const clockOf = (at) => (at == null ? '' : CLOCK.format(at))
/** '14:02', and from another day '1 January, 14:02' */
export const since = (at, now = Date.now()) => (DAY.format(at) === DAY.format(now) ? SHORT.format(at) : `${DAY.format(at)}, ${SHORT.format(at)}`)

const NAMES = { script: 'The script', comfyui: 'ComfyUI', pictures: 'Pictures and videos', sound: 'Sound', downloads: 'Downloads', sentinel: 'Live video', learning: 'Machine learning' }
/** name -> how it is called. */
export const namesOf = (programs = []) => ({ ...NAMES, ...Object.fromEntries(programs.map((p) => [p.name, p.label])) })
export const nameOf = (names, program) => names[program] ?? program
export const LEVEL = { warn: 'Warning', error: 'Error' }

export const leftSays = (n) => `${count(n, 'line was', 'lines were')} left out here, because too many came at once`
export const newSays = (n) => (n > 0 ? count(n, 'new line', 'new lines') : 'To the newest line')
/** What stands over the lines: how many they are, and how many of them are bad. */
export function sumSays(rows, { bad = false, word = '' } = {}) {
  const all = linesIn(rows), errors = rows.filter((r) => r.line?.level === 'error').length, warnings = rows.filter((r) => r.line?.level === 'warn').length
  if (!all) return ''
  const worse = [errors && count(errors, 'error', 'errors'), warnings && count(warnings, 'warning', 'warnings')].filter(Boolean).join(' and ')
  return [!bad && `${count(all, 'line', 'lines')}${word.trim() ? ' with this word' : ''}`, worse || (!bad && 'no errors')].filter(Boolean).join(', ')
}
export function nothingSays({ asked = true, kept = 0, bad = false, word = '' }) {
  const find = word.trim()
  if (kept && find) return `No ${bad ? 'warning or error' : 'line'} with “${find}”`
  if (kept && bad) return 'No warnings and no errors'
  return asked ? 'Nothing was written yet. New lines show up here as they come.' : ''
}

/** How things stand: { tone: 'live' | 'wait' | 'bad', say }. `held` and `gone` are CareErrors. */
export function standSays({ asking, away, lost, back, can, runs, held, gone }, now = Date.now()) {
  if (gone) return gone.code === 'VAULT' ? { tone: 'bad', say: 'The vault is closed, so no more lines come.' } : gone.code === 'CARE_KEY' ? { tone: 'wait', say: 'The password is needed for this.' } : { tone: 'bad', say: 'This version of the server can\'t show them yet.' }
  if (held) return { tone: 'wait', say: held.code === 'TOO_MANY_OPEN' ? 'These logs are open in too many places. Close one of them, and the lines come here.' : 'The lines can\'t be read right now. This page tries again by itself.' }
  if (away) return { tone: 'wait', say: `${away.offline ? 'This device has been offline' : 'The server hasn\'t answered'} since ${since(away.since, now)}. The lines go on by themselves as soon as it is back.` }
  if (lost) return { tone: 'wait', say: `The PC has no connection${lost.since === null ? '' : ` since ${since(lost.since, now)}`}. It goes on by itself as soon as it is back.` }
  if (!runs) return { tone: 'wait', say: 'The script isn\'t running right now. Its lines come here by themselves as soon as it does.' }
  if (!can) return { tone: 'wait', say: 'The script on the PC is older than this page and can\'t send its lines yet. Once the newer one runs there, they show up here by themselves.' }
  if (asking) return { tone: 'wait', say: 'Asking the PC for its lines' }
  return { tone: 'live', say: back === null ? 'Live' : `Live, connected again since ${since(back, now)}` }
}

/* ── To take along ── */
const stamp = (at) => { const d = new Date(at), two = (n) => String(n).padStart(2, '0'); return { day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, clock: `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` } }
const full = (at) => (at == null ? '' : `${stamp(at).day} ${stamp(at).clock}`)
export const asText = (rows, names) => rows.map((r) => (r.line ? [full(r.line.at), nameOf(names, r.line.program), ...(LEVEL[r.line.level] ? [LEVEL[r.line.level].toUpperCase()] : []), r.line.text].join('  ') : `(${leftSays(r.left)})`)).join('\n')
export const fileName = (at = Date.now()) => `pc-logs-${stamp(at).day}-${stamp(at).clock.replaceAll(':', '').slice(0, 4)}.txt`

/* ── An order that is being carried out ── */
const DONE = new Set(['stopped', 'started', 'finished', 'done', 'picked-up'])
/** What an order does, and how. One that was given elsewhere says it in its first line: 'Restart at once: The script'. */
export const verbOf = (job) => job.verb ?? /^(start|stop|restart)/i.exec(job.lines[0]?.say ?? '')?.[1].toLowerCase() ?? null
export const isForced = (job) => (job.mode ? job.mode === 'force' : /at once|by force/i.test(job.lines[0]?.say ?? ''))
/** The newest order that is shutting something down or restarting it right now. `jobs` are those of pcStore.js. */
export const goesDown = (jobs = {}) => Object.entries(jobs).filter(([, j]) => !j.end && ['stop', 'restart'].includes(verbOf(j))).map(([id, j]) => ({ id, ...j })).at(-1) ?? null
/** Its steps, as Steps.jsx shows them. */
export const stepsOf = (order) => [...order.lines, ...(order.end ? [{ ok: order.end.end === 'done', ...order.end }] : [])].filter((l) => l.say).map((l) => ({ ...l, ok: l.ok ?? (DONE.has(l.state) ? true : l.state === 'failed' ? false : undefined) }))

/* ── The stream ── */
/** Reads server-sent events together with their names: text in, [{ event, data }] out. */
export function eventParser() {
  let rest = ''
  return (chunk) => {
    const frames = (rest + chunk).replace(/\r\n/g, '\n').split('\n\n')
    rest = frames.pop()
    return frames.flatMap((frame) => {
      const of = (name) => frame.split('\n').filter((l) => l.startsWith(`${name}:`)).map((l) => l.slice(name.length + 1).replace(/^ /, ''))
      const data = of('data').join('\n')
      try { return [{ event: of('event').at(-1) ?? 'message', data: JSON.parse(data) }] } catch { return [] } // without data it is only a sign of life
    })
  }
}

const FOR_GOOD = new Set(['VAULT', 'OLD', 'CARE_KEY'])
const SOON = 300, PAUSE = (tries) => Math.min(2000 * 2 ** Math.max(0, tries - 3), 15_000)
export const HIDDEN_MS = 30_000 // so long a page may be out of sight before its stream ends

//   read({ program, after }, { signal, onOpen, onEvent })   one connection (src/api/care.js). Ends when it ends, throws a CareError without an answer
// → open(program)   begins, or goes on where it was     stop()   ends the stream, the lines stay
//   now()   tries again at once     reading(n)   the line somebody reads, null: they follow the newest
//   get(), listen(f)   the state, for useSyncExternalStore:
//     book      the lines              on     is it open          asking   the PC hasn't heard yet that somebody looks
//     away      { since, offline }: no answer of the server       lost     { since }: the PC has no connection
//     back      since when it has one again   runs   is the script there     can   does it know how to send lines
//     held      why the server refuses for now                    gone     why it refuses for good
export function logWatch({ read, now = Date.now, pause = setTimeout, unpause = clearTimeout }) {
  let state = { book: emptyBook, on: false, asking: true, away: null, lost: null, back: null, runs: true, can: true, held: null, gone: null }
  let turn = 0, line = null, wake = null, reads = null
  const ears = new Set(), reached = { all: 0 } // up to which number everything was seen: of all, or of one program
  const set = (change) => { state = { ...state, ...change }; ears.forEach((f) => f()) }
  const rest = (ms) => new Promise((go) => { const t = pause(() => { wake = null; go() }, ms); wake = () => { unpause(t); wake = null; go() } })

  function take({ event, data }, program) {
    if (event === 'gone' || (event === 'state' && data.online === false)) set({ asking: false, lost: { since: time(data.since) ?? state.lost?.since ?? null } })
    else if (event === 'state') set({ asking: data.watching === false, runs: data.listens === undefined || data.listens === 'script', can: data.can !== false, ...(state.lost && { lost: null, back: now() }) })
    else if (event === 'lines') {
      for (const l of data.lines ?? []) if (l.n > (reached[program] ?? 0)) reached[program] = l.n
      set({ asking: false, book: addLines(state.book, data.lines ?? [], { skipped: data.skipped, reading: reads }) })
    }
  }

  async function run(program) {
    const mine = ++turn
    for (let tries = 0; mine === turn;) {
      let answered = false, heard = false, later = null
      line = new AbortController()
      try {
        await read({ program, after: Math.max(reached.all, reached[program] ?? 0) }, {
          signal: line.signal,
          onOpen: () => { if (mine === turn) { answered = true; tries = 0; set({ away: null, held: null }) } },
          onEvent: (e) => { if (mine === turn) { heard = true; take(e, program) } },
        })
      } catch (e) {
        if (mine !== turn) return
        if (FOR_GOOD.has(e?.code)) { turn += 1; set({ on: false, gone: e, away: null, held: null }); return }
        if (!answered && e?.status && e.code !== 'AWAY') { set({ away: null, held: e }); later = e.retryAfterMs ?? 5000 } else if (!answered && !state.away) set({ held: null, away: { since: now(), offline: e?.code === 'OFFLINE' } })
      }
      if (mine !== turn) return
      await rest(later ?? (heard ? SOON : PAUSE(answered ? 0 : ++tries)))
    }
  }
  const end = () => { turn += 1; line?.abort(); wake?.() }
  return {
    open(program = 'all') { end(); set({ on: true, gone: null, held: null, asking: !state.book.lines.length }); run(program) },
    stop() { end(); if (state.on) set({ on: false, away: null, held: null }) },
    now() { wake?.() },
    reading(n) { reads = n },
    get: () => state,
    listen(f) { ears.add(f); return () => ears.delete(f) },
  }
}
