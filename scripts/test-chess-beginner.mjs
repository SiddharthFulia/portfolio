// The easiest levels of /chess: people play against the engine as the page asks it below
// 1320 (src/lib/chessBeginner.js), with the engine file the browser loads.
//
//   node scripts/test-chess-beginner.mjs [elo] [games] [beginner|practised|random]
import { spawn } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { Chess } from 'chess.js'
import { KING, PIECE_VAL, SQ120, createBoard, evaluate, generateLegalMoves, isInCheck, makeMove, undoMove } from '../src/components/lab/chessSearch.js'
import { LOOK, pickBeginner } from '../src/lib/chessBeginner.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647

/* ── The engine, as in the browser ───────────────── */
const home = mkdtempSync(join(tmpdir(), 'chess-'))
for (const file of ['stockfish.js', 'stockfish.wasm']) copyFileSync(new URL(`../public/stockfish/${file}`, import.meta.url), join(home, file))
writeFileSync(join(home, 'package.json'), '{"type":"commonjs"}')
const engine = spawn(process.execPath, [join(home, 'stockfish.js')], { stdio: ['pipe', 'pipe', 'ignore'] })
let heard = () => {}
createInterface({ input: engine.stdout }).on('line', (line) => heard(line))
const say = (text) => engine.stdin.write(`${text}\n`)
function analyse(fen) {
  return new Promise((done) => {
    const lines = new Map(), sign = fen.split(' ')[1] === 'b' ? -1 : 1
    heard = (line) => {
      const m = /multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)$/.exec(line)
      if (m) lines.set(+m[1], { rank: +m[1], score: { type: m[2], value: m[3] * sign }, pv: m[4].split(' ') })
      if (line.startsWith('bestmove')) done([...lines.values()].sort((a, b) => a.rank - b.rank))
    }
    say(`setoption name MultiPV value ${LOOK.multiPv}`); say('ucinewgame'); say(`position fen ${fen}`); say(`go depth ${LOOK.depth}`)
  })
}

// From 1320 on Stockfish limits itself.
function itself(fen, elo) {
  return new Promise((done) => {
    heard = (line) => { if (line.startsWith('bestmove')) { say('setoption name UCI_LimitStrength value false'); done(line.split(' ')[1]) } }
    say('setoption name MultiPV value 1'); say('setoption name UCI_LimitStrength value true'); say(`setoption name UCI_Elo value ${elo}`); say('ucinewgame'); say(`position fen ${fen}`); say('go movetime 60')
  })
}

/* ── People ──────────────────────────────────────────
 * The beginner sees their own next move: they take what is offered, look for good squares
 * and for mate in one, and look whether the piece can be taken where they put it. What
 * else the answer may do, a fork or a piece that was attacked before, they do not see.
 * The practised one sees every answer. In one of ten (twenty) turns they overlook half of the moves. With nothing but a
 * king against them they know to drive it to the edge.                                */
const PEOPLE = { random: [0, 0], beginner: [1, 0.1], practised: [2, 0.05] }
const place = (sq) => { const i = SQ120.indexOf(sq); return [i % 8, Math.floor(i / 8)] }
function judge(s) { // for the side to move
  let kings = {}, men = [0, 0], extra = 0
  for (const sq of SQ120) if (s.board[sq]) { if (s.board[sq] === KING) kings[s.colors[sq]] = place(sq); else men[s.colors[sq]]++ }
  for (const side of [0, 1]) if (!men[1 - side]) {
    const [x, y] = kings[1 - side], [a, b] = kings[side]
    extra += (side === s.side ? 1 : -1) * (12 * Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)) - 6 * Math.max(Math.abs(x - a), Math.abs(y - b)))
  }
  return evaluate(s) + extra * 2
}
function look(s, depth, alpha, beta) {
  const moves = depth ? generateLegalMoves(s) : null
  if (moves && !moves.length) return isInCheck(s) ? -90000 - depth : 0
  if (!depth) return isInCheck(s) && !generateLegalMoves(s).length ? -90000 : judge(s)
  moves.sort((a, b) => (b.captured || 0) - (a.captured || 0))
  for (const m of moves) {
    const back = makeMove(s, m), v = -look(s, depth - 1, -beta, -alpha)
    undoMove(s, back)
    if (v >= beta) return beta
    alpha = Math.max(alpha, v)
  }
  return alpha
}
function choose(s, [depth, misses], any, seen) {
  let moves = generateLegalMoves(s)
  if (!depth) return moves[Math.floor(any() * moves.length)]
  if (any() < misses) { const some = moves.filter(() => any() < 0.5); if (some.length) moves = some }
  let best = null, top = -Infinity
  for (const m of moves) {
    const back = makeMove(s, m), stale = !isInCheck(s) && !generateLegalMoves(s).length
    let v = stale ? 0 : -look(s, depth - 1, -1e6, 1e6)
    // The square they go to: what does it cost to stand there?
    if (depth === 1) {
      const takers = generateLegalMoves(s).filter((a) => a.to === m.to)
      if (takers.length) {
        const cheap = takers.reduce((a, b) => (PIECE_VAL[s.board[a.from]] <= PIECE_VAL[s.board[b.from]] ? a : b)), price = PIECE_VAL[s.board[cheap.from]], stake = PIECE_VAL[s.board[m.to]], go = makeMove(s, cheap)
        const back2 = generateLegalMoves(s).some((a) => a.to === m.to)
        undoMove(s, go)
        v -= Math.max(0, stake - (back2 ? price : 0))
      }
    }
    // Who is ahead does not go back to where they have been.
    if (seen.has(uci(m) + s.side)) v -= 30
    undoMove(s, back)
    v += any() * 8
    if (v > top) { top = v; best = m }
  }
  return best
}
const square = (sq) => { const [x, y] = place(sq); return 'abcdefgh'[x] + (8 - y) }
const uci = (m) => square(m.from) + square(m.to) + (m.promoted ? ' .nbrq'[m.promoted] : '')

async function play(elo, who, seed) {
  const any = dice(seed * 7919), its = dice(seed * 104729), game = new Chess(), s = createBoard(), mine = seed % 2 ? 'w' : 'b', seen = new Set()
  while (!game.isGameOver() && game.history().length < 300) {
    let move
    if (game.turn() === mine) {
      move = uci(choose(s, PEOPLE[who], any, seen))
      seen.add(move + s.side)
    } else move = elo < 1320 ? pickBeginner(await analyse(game.fen()), { elo, fen: game.fen() }, its).pv[0] : await itself(game.fen(), elo)
    makeMove(s, generateLegalMoves(s).find((m) => uci(m) === move))
    game.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] })
  }
  return { won: game.isCheckmate() && game.turn() !== mine, lost: game.isCheckmate() && game.turn() === mine, moves: Math.ceil(game.history().length / 2) }
}

say('uci')
const [, , only, games = 100, one] = process.argv
for (const [elo, who, least, most] of [[400, 'beginner', 80, 100], [1200, 'practised', 30, 70], [1310, 'practised', 1, 100], [1320, 'practised', 1, 100]]) {
  if (only && +only !== elo && only !== 'all') continue
  const won = {}
  for (const name of one ? [one] : Object.keys(PEOPLE)) {
    const all = []
    for (let i = 1; i <= games; i++) all.push(await play(elo, name, i))
    won[name] = (all.filter((r) => r.won).length * 100) / games
    console.log(`     ${elo}: ${name} wins ${all.filter((r) => r.won).length} of ${games}, ${all.filter((r) => !r.won && !r.lost).length} drawn, ${Math.round(all.reduce((n, r) => n + r.moves, 0) / games)} moves a game`)
  }
  if (!one) ok(`${elo}: the ${who} player wins ${least} to ${most} of 100, any move at all none`, won[who] >= least && won[who] <= most && !won.random)
}
engine.kill()
rmSync(home, { recursive: true, force: true })
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
