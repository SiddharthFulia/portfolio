// stockfishLocal — pure client-side Stockfish wrapper.
//
// We bundle stockfish.js's lite single-threaded WASM build (≈7 MB) into
// /public/stockfish/, spawn it as a Web Worker, and expose a tiny Promise
// API. Everything runs in the browser — no fetch, no BE call, no CORS
// headers. Same-origin worker → no cross-origin worker complications.
//
// Why lite-single rather than the full 113 MB multi-threaded build:
//   • The multi-threaded engine needs Cross-Origin-Isolation headers
//     (COOP + COEP) on every response so SharedArrayBuffer is available.
//     We're hosted on Vercel with default headers — we'd have to add
//     vercel.json header rules AND it would break embeds. Not worth it.
//   • Lite single-threaded is still far stronger than any non-GM human,
//     loads in well under a second on a typical connection, and Just Works.
//
// Also the fallback for standard chess when the server's Stockfish binary
// is missing or unreachable (see Chess.jsx).
//
// UCI exchange model — Stockfish takes commands as strings via worker
// postMessage('uci'), and emits lines via worker.onmessage as plain
// strings. We listen for 'uci', 'readyok', 'bestmove …' to drive a
// per-call Promise. Calls are serialised; only one search runs at a time.

import { LOOK, pickBeginner } from './chessBeginner.js'

// Singleton — we boot a single worker for the page lifetime. Bestmove
// requests are queued so a second call while one is in flight doesn't
// confuse the engine (UCI is stateful: 'position ...' must precede 'go').
let _worker = null
let _awake = false           // True once the engine has answered 'readyok'.
let _ready = null            // Promise that resolves once 'uciok' + 'readyok' both seen.
let _busy = false            // True while a 'go' is in flight.
const _queue = []            // Array of () => void thunks waiting their turn.

function nextInQueue() {
  if (_busy) return
  const job = _queue.shift()
  if (job) job()
}

function bootWorker() {
  if (_worker) return _worker
  // Same-origin worker — file is in /public so it serves from the root.
  // We don't use { type: 'module' } because Stockfish.js is a classic
  // script that uses importScripts/global wasm loading, not ES modules.
  const w = new Worker('/stockfish/stockfish.js')
  _worker = w

  _ready = new Promise((resolve, reject) => {
    let uciok = false
    let readyok = false
    const onBootMsg = (e) => {
      const line = typeof e.data === 'string' ? e.data : ''
      if (line === 'uciok') uciok = true
      if (line === 'readyok') readyok = true
      if (uciok && readyok) {
        w.removeEventListener('message', onBootMsg)
        _awake = true
        resolve()
      }
    }
    w.addEventListener('message', onBootMsg)
    // A failed script / wasm download would otherwise leave _ready pending
    // forever. Drop the worker so the next call boots a fresh one.
    w.addEventListener('error', () => {
      w.terminate()
      _worker = null
      reject(new Error('Browser engine failed to load'))
    }, { once: true })
    // Handshake — 'uci' triggers an 'id …' burst ending with 'uciok'.
    // 'isready' triggers 'readyok' once the engine is initialised.
    w.postMessage('uci')
    w.postMessage('isready')
  })

  return _worker
}

/** False until the engine file (about 7 MB) has arrived and started. */
export const localEngineAwake = () => _awake

// Parse one 'info …' line. Returns null for lines without a score + pv
// (currmove spam, 'info string …').
function parseInfo(line) {
  const num = (re) => { const m = line.match(re); return m ? parseInt(m[1], 10) : null }
  const score = line.match(/\bscore (cp|mate) (-?\d+)/)
  const pv = line.match(/ pv (.+)$/)
  if (!score || !pv) return null
  return {
    rank: num(/\bmultipv (\d+)/) || 1,
    score: { type: score[1], value: parseInt(score[2], 10) },
    pv: pv[1].trim().split(/\s+/),
    depth: num(/\bdepth (\d+)/),
    seldepth: num(/\bseldepth (\d+)/),
    nodes: num(/\bnodes (\d+)/),
    nps: num(/\bnps (\d+)/),
    hashfull: num(/\bhashfull (\d+)/),
  }
}

// Every search sets the full option list: UCI options are sticky, so a 960
// or strength-limited game would otherwise leak into the next analysis.
const DEFAULT_OPTIONS = {
  UCI_Chess960: false,
  UCI_LimitStrength: false,
  MultiPV: 1,
}

// Queue one search. Resolves to { bestmove, variations, depth, nodes, … } —
// the same shape as the BE's /chess/play + /chess/analyze responses, with
// scores normalised to white's perspective.
//   signal — aborting skips a queued search / stops a running one, so stale
//            positions don't hold up the current one.
//   onInfo — called with each line of thought while it searches, so the page
//            can show where the engine is looking.
function search(fen, { depth, movetime, options = {}, signal, onInfo }) {
  return new Promise((resolve, reject) => {
    if (!fen) { reject(new Error('fen is required')); return }
    const run = async () => {
      if (signal?.aborted) { reject(new Error('aborted')); nextInQueue(); return }
      _busy = true
      try {
        const w = bootWorker()
        await _ready
        for (const [k, v] of Object.entries({ ...DEFAULT_OPTIONS, ...options })) {
          w.postMessage(`setoption name ${k} value ${v}`)
        }
        // Tell the engine the new position. ucinewgame clears its tables
        // so a fresh 960 starting position doesn't get evaluated relative
        // to a prior standard-game search.
        w.postMessage('ucinewgame')
        w.postMessage(`position fen ${fen}`)
        const sign = fen.split(/\s+/)[1] === 'b' ? -1 : 1
        const startedAt = performance.now()
        const lines = new Map()   // multipv rank → latest info
        const stop = () => w.postMessage('stop')
        const onMsg = (e) => {
          const line = typeof e.data === 'string' ? e.data : ''
          if (line.startsWith('info ')) {
            const info = parseInfo(line)
            if (info) { lines.set(info.rank, info); if (!signal?.aborted) onInfo?.(info) }
          } else if (line.startsWith('bestmove ')) {
            w.removeEventListener('message', onMsg)
            signal?.removeEventListener('abort', stop)
            _busy = false
            // 'bestmove <uci> ponder <uci>' — keep only the move.
            const bestmove = line.split(/\s+/)[1]
            if (!bestmove || bestmove === '(none)') {
              reject(new Error('Engine returned no move (terminal position)'))
            } else {
              const variations = [...lines.values()]
                .sort((a, b) => a.rank - b.rank)
                .map(v => ({ ...v, score: { ...v.score, value: v.score.value * sign } }))
              const { depth: d, seldepth, nodes, nps, hashfull, score } = variations[0] || {}
              resolve({
                source: 'local', bestmove, variations,
                score: score || null, depth: d, seldepth, nodes, nps, hashfull,
                elapsedMs: Math.round(performance.now() - startedAt),
              })
            }
            nextInQueue()
          }
        }
        w.addEventListener('message', onMsg)
        signal?.addEventListener('abort', stop, { once: true })
        // Whichever limit hits first ends the search.
        w.postMessage(`go${depth ? ` depth ${depth}` : ''} movetime ${movetime}`)
      } catch (err) {
        _busy = false
        reject(err)
        nextInQueue()
      }
    }
    if (_busy) _queue.push(run)
    else run()
  })
}

// Rating-capped move — mirrors the BE's play(): Stockfish limits its own
// strength through UCI_Elo (1320..3190).
//   chess960 — pass true for Fischer-random positions.
export function localPlay(fen, { elo = 1500, movetime = 600, chess960 = false, signal, onInfo } = {}) {
  return search(fen, {
    movetime, signal, onInfo,
    options: { UCI_LimitStrength: true, UCI_Elo: elo, UCI_Chess960: chess960 },
  })
}

// Below 1320, where UCI_Elo ends: a short look at every move, then one of them as a
// beginner would choose (chessBeginner.js). The answer takes as long as any other.
export async function localBeginner(fen, { elo, movetime = 600, chess960 = false, signal, onInfo } = {}) {
  const began = performance.now()
  const data = await search(fen, {
    depth: LOOK.depth, movetime, signal, onInfo,
    options: { MultiPV: LOOK.multiPv, UCI_Chess960: chess960 },
  })
  const { pv: [bestmove], score, depth } = pickBeginner(data.variations, { elo, fen })
  await new Promise((done) => { setTimeout(done, Math.max(0, movetime - (performance.now() - began))) })
  return { ...data, bestmove, score, depth }
}

// Full-strength top-N analysis — mirrors the BE's analyze().
export function localAnalyze(fen, { multiPv = 3, depth = 14, movetime = 700, chess960 = false, signal, onInfo } = {}) {
  return search(fen, {
    depth, movetime, signal, onInfo,
    options: { MultiPV: multiPv, UCI_Chess960: chess960 },
  })
}
