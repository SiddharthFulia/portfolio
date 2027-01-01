// The browser's side of a run on the server or the graphics card that learns from a large file: the run says which pieces it wants, this sends them.
//   orderOf(from, options, { onReport, onError }) → { result: { file, stats, survey, settled, recipe, columns }, stop() }      file and stats: what the order needs
//   sendRun({ runId, from, put, options }, { onReport, onError }) → { want(feed), learned(pieces), pause(), resume(), stop(all) }
//       from      as in pieces-client.js. With survey and settled of the order the file is not looked through again
//       options   slug, params, way, seed, passes: those of the order, they decide which rows make a piece
//       put       (runId, pass, number, bytes, { gzip, check, signal }) → the answer of the server, or throws { code, status, retryAfterMs, data }
//       want      every `run.feed` of the run, the newest counts
//       learned   the pieces of `run.progress`: once everything is sent there is no wish any more, and it still learns. stop(true): it has learned from all of them
// At most four pieces are on their way, fewer where the line is slow: the one that is needed first should not share it. A piece is read when it is its turn and let go
// when it has arrived. The report is that of core/stream.js, its rows and bytes are those the run has learned from; states: 'reading' 'ready' 'sending' 'released'.
import { handle } from './pieces-client.js'

const MOST = 4, QUICK = 1500, SLOW = 6000 // pieces at the same time; ms after which one more or one less is sent
const SETTLES = 2500                      // so long a wish may be older than the piece that has just arrived
const OVER = new Set(['OVER', 'NOT_FOUND', 'NO_RUN']), WRONG = new Set(['VALIDATION', 'TOO_LARGE', 'UNFIT'])
const clock = () => performance.now()

const openFor = (from, { slug, ...options }, hear) => handle({ type: 'open', slug, from, options }, hear)

export function orderOf(from, options, { onReport, onError } = {}) {
  const source = openFor(from, options, { onReport, onError })
  source.result.then(source.drop, source.drop)
  return { result: source.result, pause: source.pause, resume: source.resume, stop: source.stop }
}

export function sendRun({ runId, from, put, options = {} }, { onReport, onError } = {}) {
  const ends = new AbortController(), way = new Map(), arrived = new Map(), gone = [], marks = [] // way: pass/part → a piece that is here or on its way
  let source = null, info = null, feed = null, known = 0, slow = 0, lanes = 1, rests = false, over = false, tries = 0, until = 0, timer = 0, told = 0, later = 0, begun = null

  const report = (phase = 'train') => {
    clearTimeout(later); later = 0
    if (!onReport || !info || !feed) return
    const now = clock(), { file, whole } = info, { parts, passes } = feed, done = known, pass = Math.floor(done / parts), part = done % parts, ended = done >= parts * passes
    told = now; begun ??= { done, at: now }
    marks.push([now, done])
    while (marks.length > 2 && now - marks[0][0] > 5000) marks.shift()
    const [t0, d0] = marks[0], speed = now > t0 ? (done - d0) / ((now - t0) / 1000) : 0, here = ended ? parts : part, ms = now - begun.at, learned = done - begun.done
    onReport({
      phase, pass: ended ? passes - 1 : pass, passes, piece: here, pieces: parts, rows: Math.round((file.rows * here) / parts), rowsAll: file.rows, bytes: Math.round((whole * here) / parts), bytesAll: whole,
      rowsPerSecond: (speed * file.rows) / parts, bytesPerSecond: (speed * whole) / parts, msLeft: learned > 0 && !ended ? (ms / learned) * (parts * passes - done) : null,
      memory: [...way.values()].reduce((n, p) => n + p.held, 0), piecesNow: [...[...way.values()].map(({ held, ...p }) => p), ...gone],
    })
  }
  const tell = () => { if (!later && !over) later = setTimeout(report, Math.max(0, 100 - (clock() - told))) }

  /** Every pause longer than the one before, and never the same for two people. */
  const wait = (ms = 0) => { until = clock() + Math.max(ms, Math.min(15000, 500 * 2 ** tries++) * (0.5 + Math.random() / 2)); again(until - clock()) }
  const again = (ms) => { clearTimeout(timer); timer = setTimeout(next, Math.max(20, ms)) }
  const online = () => { until = 0; tries = 0; next() }
  globalThis.addEventListener?.('online', online)

  function end(all = false) {
    if (over) return
    over = true
    if (all && feed) known = feed.parts * feed.passes
    clearTimeout(timer); ends.abort(); globalThis.removeEventListener?.('online', online)
    way.clear(); report('done'); source?.drop()
  }
  const fail = (e) => { if (over) return; end(); onError?.(e) }

  function next() {
    if (over || rests || !info || !feed) return
    const now = clock()
    if (now < until) { again(until - now); return }
    for (const [pass, number] of feed.want ?? []) {
      if (way.size >= lanes) return
      const key = `${pass}/${number}`, since = now - (arrived.get(key) ?? -Infinity)
      if (way.has(key)) continue
      if (since < SETTLES) { again(SETTLES - since); continue }
      bring(key, pass, number)
    }
  }

  async function bring(key, pass, number) {
    const mine = { pass, number, rows: 0, bytes: 0, state: 'reading', held: 0 }, leave = (state) => { if (way.get(key) !== mine) return; way.delete(key); if (state) { gone.unshift({ pass, number, rows: mine.rows, bytes: mine.bytes, state }); gone.length = Math.min(gone.length, 6) } }
    way.set(key, mine); tell()
    let made
    try { made = (await source.ask({ type: 'piece', pass, part: number })).piece } catch (e) { leave(); fail(e); return }
    if (over) return
    const { bytes, gzip, check } = made
    Object.assign(mine, { rows: made.rows, bytes: made.size, held: bytes.length, state: 'ready' })
    for (let damaged = 0; ;) {
      if (rests || !wanted(pass, number)) { leave(); break }
      mine.state = 'sending'; tell()
      const began = clock()
      try {
        await put(runId, pass, number, bytes, { gzip, check, signal: ends.signal })
        const took = clock() - began
        lanes = took < QUICK ? Math.min(MOST, lanes + 1) : took > SLOW ? Math.max(1, lanes - 1) : lanes
        tries = 0; slow = 0; arrived.set(key, clock()); leave('released')
      } catch (e) {
        if (over) return
        if (e.code === 'SUM' && ++damaged < 4) continue
        leave()
        if (e.code === 'NOT_WANTED') { if (e.data?.feed) feed = { ...feed, ...e.data.feed }; else arrived.set(key, clock()) }
        else if (OVER.has(e.code) || e.status === 404 || e.status === 410) { end(); return } // its events say what became of it
        else if (WRONG.has(e.code) || e.code === 'SUM') { fail(e); return }
        else {
          const took = clock() - began // the server closes the line on a piece that is too slow, and then its answer may be lost
          if (e.code === 'TOO_SLOW' || (e.code === 'AWAY' && took > 9000)) {
            if (lanes === 1 && ++slow > 1) { fail(Object.assign(new Error('The connection is too slow for this file.'), { code: 'TOO_SLOW', data: { bytes: bytes.length, ms: took } })); return }
            lanes = 1
          }
          wait(e.retryAfterMs ?? 0)
        }
      }
      break
    }
    tell(); next()
  }
  const wanted = (pass, number) => feed.want?.some(([p, n]) => p === pass && n === number)

  source = openFor(from, options, { onReport: (r) => { if (!over) onReport?.(r) } })
  source.result.then((found) => { if (over) { source.drop(); return } info = found; tell(); next() }, fail)

  return {
    want(event) { if (over) return; feed = { ...feed, ...event }; known = feed.pass * feed.parts + feed.part; tell(); next() },
    learned(pieces) { if (over || !feed) return; for (const [pass, part] of pieces) known = Math.max(known, pass * feed.parts + part + 1); tell() },
    pause() { rests = true },
    resume() { rests = false; until = 0; marks.length = 0; begun = null; next() },
    stop: end,
  }
}
