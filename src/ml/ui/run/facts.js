// What happens in a run, as facts: one for each line of the log. The server and the card send them (`run.log`), a run in this
// browser gets the same ones from here, out of its frames and the reports about its file. flow/log.js has the words.
//
//   const facts = makeFacts(onLog, { auto, resumed })      onLog([{ at, what, … }])     resumed: it goes on from another day
//   facts.begin(data)   facts.frames(list)   facts.report(report)   facts.kept(keep)   facts.looked(rows, columns, bytes)
//   facts.reads(report)   facts.gave(why)   facts.goesOn()
//   facts.done(result)  facts.failed(error)  facts.stopped()
//
// Numbers only: no value, no name of a file or a column. A quick run has a thousand steps in a moment, so steps and pieces
// are told once a second at the most, the first and the last one always, and a phase when it comes for the first time.
const SECOND = 1000, USE = 5000, READS = ['unpack', 'survey', 'measure'] // the last are passes that only read: nothing is learned

export const roundOf = ({ step, of, values }) => ({ what: 'round', step, of, ...(Number.isFinite(values?.loss) && { loss: values.loss }), ...(Number.isFinite(values?.accuracy) && { score: values.accuracy }) })
/** The bytes of all rows of numbers somewhere inside of this. */
export function bytesIn(v) {
  if (ArrayBuffer.isView(v)) return v.byteLength
  if (typeof v === 'string') return v.length
  return v && typeof v === 'object' ? Object.values(v).reduce((sum, x) => sum + bytesIn(x), 0) : 0
}

export function makeFacts(onLog, { auto = false, resumed = false, clock = Date.now } = {}) {
  const phases = new Set()
  let began = clock(), rounds = -Infinity, waits = null // the newest step that was not told
  let same = null // the step that was told last: several pictures of it are one line
  const news = (round) => { const now = `${round.step} ${round.loss} ${round.score}`; if (now === same) return []; same = now; return [round] }
  let told = -Infinity, seen = null, sum = null // pieces: up to where they were seen, and those that were not told
  let used = null, over = false, last = 0, turn = 1

  const say = (...lines) => { if (over || !lines.length) return; for (const l of lines) last = l.at = Math.max(last, l.at); onLog?.(lines) } // what waited is told late: the time never goes back
  const phase = (id, at) => (id && !phases.has(id) ? [(phases.add(id), { at, what: 'phase', phase: id })] : [])
  const turnTo = (id, at) => { const now = phase(id, at); return now.length ? [...rest(), ...now] : now } // what was learned before it stands before it
  const rest = () => { const left = [sum, ...(waits ? news(waits) : [])].filter(Boolean).sort((a, b) => a.at - b.at); sum = waits = null; return left }
  const end = (status, { ms = clock() - began, test = 0, code, reason } = {}) => { const at = clock(); say(...rest(), ...(test > 0 ? [{ at, what: 'test', rows: test }] : []), { at, what: 'end', status, ms, ...(code && { code }), ...(reason && { reason }) }); over = true }

  /** A report says how far this pass is. What has come since the last one: one line, a second apart from the next. */
  function pieces(r, at) {
    if (!phases.has('train') || READS.includes(r.phase) || r.pass >= r.passes) return []
    const from = (pass, { piece = 0, rows = 0, bytes = 0 } = {}) => ({ pass, piece, rows, bytes, at })
    seen ??= resumed ? from(r.pass, r) : { ...from(0), at: began }
    const out = [], add = (to) => {
      const count = to.piece - seen.piece
      if (count > 0) sum = { at, what: 'piece', pass: seen.pass + 1, passes: r.passes, part: to.piece, parts: r.pieces, rows: to.rows - seen.rows + (sum?.rows ?? 0), bytes: to.bytes - seen.bytes + (sum?.bytes ?? 0), ms: at - seen.at + (sum?.ms ?? 0), count: count + (sum?.count ?? 0) }
      seen = from(seen.pass, to)
    }
    if (r.pass !== seen.pass) { // the end of the pass before
      add({ piece: r.pieces, rows: Math.max(seen.rows, r.rowsAll ?? 0), bytes: Math.max(seen.bytes, r.bytesAll ?? 0) })
      if (sum) out.push(sum)
      sum = null; seen = from(r.pass)
    }
    add(r)
    if (sum && at - told >= SECOND) { out.push(sum); sum = null; told = at }
    return out
  }

  return {
    begin(data) { began = clock(); say({ at: began, what: 'ordered', where: 'browser', auto }, ...(data?.X ? [{ at: began, what: 'loaded', rows: data.n, columns: data.d, bytes: bytesIn([data.X, data.y]) }] : [])) },
    /** The look at a whole file, before anything is learned. */
    looked: (rows, columns, bytes) => say({ at: clock(), what: 'loaded', rows, columns, bytes, ms: clock() - began }),
    frames(list) {
      const at = clock(), out = []
      for (const f of list) {
        out.push(...turnTo(f.phase, at))
        if (!(f.step >= 0)) continue
        if (at - rounds >= SECOND) { out.push(...news({ at, ...roundOf(f) })); rounds = at; waits = null } else waits = { at, ...roundOf(f) }
      }
      say(...out)
    },
    report(r) {
      const at = clock(), out = [...(r.phase === 'done' ? [] : turnTo(r.phase, at)), ...pieces(r, at)]
      if (r.phase === 'train') {
        used ??= at
        if (at - used >= USE) { used = at; out.push({ at, what: 'use', memory: r.memory, speed: r.rowsPerSecond }) }
      }
      say(...out)
    },
    /** Only its phases: what comes before an order goes out. */
    reads: (r) => say(...phase(r.phase, clock())),
    kept: (keep) => say(...rest(), { at: clock(), what: 'kept', bytes: bytesIn(keep) }),
    gave: (why) => say(...rest(), { at: clock(), what: 'gave', why }),
    goesOn() { const at = clock(); if (seen) seen.at = at; used = at; say({ at, what: 'slot', attempt: ++turn }) },
    done: (result) => end(result?.stopped === 'user' ? 'stopped' : 'done', { ms: result?.ms, test: result?.scored?.test ?? result?.n?.test ?? 0, code: result?.stopped && result.stopped !== 'user' ? result.stopped : null }),
    failed: (error) => (['user', 'stopped', 'left'].includes(error?.code) ? end('stopped') : end('failed', { code: error?.code ?? 'FAILED', reason: error?.reason })),
    stopped: () => end('stopped'),
    get over() { return over },
  }
}
