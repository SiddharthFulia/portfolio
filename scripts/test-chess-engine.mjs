// Checks the engine of /chess-classic (src/components/lab/chessSearch.js) against
// a plain search that leaves nothing out, and counts the positions it looks at.
// The numbers in the engine book (effects/book-flip/pages.jsx) are those of 240 positions.
//
//   node scripts/test-chess-engine.mjs [positions, 60]
import {
  cloneState, createBoard, evaluate, generateLegalMoves, isInCheck, makeMove, orderMoves, searchBestMove, undoMove, PIECE_VAL,
} from '../src/components/lab/chessSearch.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more && ` (${more})`}`) }
const name = (m) => m && `${m.from}-${m.to}-${m.promoted || 0}`
const play = (st, m, then) => { const undo = makeMove(st, m), v = then(); undoMove(st, undo); return v }

// The same search in plain words. `cut`: with alpha-beta. `order`: which move first.
function plain(st, depth, how, count, alpha = -1e6, beta = 1e6, quiet = 0, top = depth) {
  count.n++
  const all = depth > 0 ? generateLegalMoves(st) : null
  if (all && !all.length) return isInCheck(st) ? -99999 + top - depth : 0
  let best = -1e6, moves = all
  if (!all) {
    best = evaluate(st)
    if (quiet >= 8 || (how.cut && best >= beta)) return best
    moves = generateLegalMoves(st).filter((m) => m.captured || m.promoted)
  }
  const base = best
  for (const m of how.order ? how.order(moves, st.board) : moves) {
    const low = Math.max(alpha, best)
    if (!all && how.delta && !m.promoted && base + PIECE_VAL[m.captured] + 200 < low) continue
    const v = play(st, m, () => -plain(st, depth - 1, how, count, -beta, -low, all ? 0 : quiet + 1, top))
    if (v > best) best = v
    if (how.cut && best >= beta) break
  }
  return best
}
const victimOnly = (moves) => [...moves].sort((a, b) => (PIECE_VAL[b.captured] || 0) - (PIECE_VAL[a.captured] || 0) || (PIECE_VAL[b.promoted] || 0) - (PIECE_VAL[a.promoted] || 0))

// Positions as they come up in games: mostly the best move at first sight, one in four at random.
let seed = 7
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const positions = []
while (positions.length < (+process.argv[2] || 60)) {
  const st = createBoard()
  for (let i = 6 + Math.floor(rnd() * 50); i > 0; i--) {
    const moves = generateLegalMoves(st)
    if (!moves.length) break
    const seen = moves.map((m) => play(st, m, () => -plain(st, 0, { cut: true, order: victimOnly }, { n: 0 })))
    makeMove(st, i % 9 === 0 || rnd() < 0.25 ? moves[Math.floor(rnd() * moves.length)] : moves[seen.indexOf(Math.max(...seen))])
  }
  if (generateLegalMoves(st).length) positions.push(st)
}

// Its move is as good as the best one, when every reply and every exchange is looked at.
let right = 0
for (const st of positions) {
  const { move, score } = searchBestMove(cloneState(st), 2)
  const how = { cut: true }, all = generateLegalMoves(st).map((m) => [name(m), play(st, m, () => -plain(st, 1, how, { n: 0 }, -1e6, 1e6, 0, 2))])
  const best = Math.max(...all.map(([, v]) => v))
  if (score === best && all.find(([n]) => n === name(move))[1] === best) right++
}
ok('two moves deep, the move it picks is the best there is', right === positions.length, `${right} of ${positions.length}`)

// What each trick saves, three moves deep.
const sum = { now: 0, victim: 0, delta: 0, noDelta: 0 }
let agree = 0
for (const st of positions) {
  const now = searchBestMove(cloneState(st), 3)
  sum.now += now.nodes
  const count = (how) => { const c = { n: 0 }, scores = [1, 2, 3].map((d) => plain(st, d, { cut: true, ...how }, c)); return [scores[2], c.n] }
  const [score, n] = count({ delta: true, order: victimOnly }), [full, slow] = count({ order: orderMoves })
  sum.victim += n
  sum.delta += count({ delta: true, order: orderMoves })[1]
  sum.noDelta += slow
  if (score === now.score && full === now.score) agree++
}
ok('three moves deep, its score is that of the search without the order and without delta pruning', agree === positions.length, `${agree} of ${positions.length}`)
const less = (a, b) => `${b} instead of ${a}, ${Math.round((1 - b / a) * 100)}% fewer`
console.log(`     order, cheaper attacker and last best move: ${less(sum.victim, sum.now)}`)
console.log(`     delta pruning: ${less(sum.noDelta, sum.delta)}`)

const st = createBoard()
const board = st.board.slice()
const m = (from, piece, captured, promoted) => { board[from] = piece; return { from, to: 99, captured, promoted } }
const [queen, pawn, quiet, promo, cheap] = [m(21, 5, 4), m(22, 1, 4), m(23, 2, 0), m(24, 1, 0, 5), m(25, 1, 1)]
ok('order: dear victims first, then the cheaper attacker, then promotions', orderMoves([quiet, promo, cheap, queen, pawn], board).join() === [pawn, queen, cheap, promo, quiet].join())
ok('order: the best move of the search before comes first', orderMoves([queen, pawn, quiet], board, quiet)[0] === quiet)

console.log(failed ? `${failed} failed` : 'all right')
process.exit(failed ? 1 : 0)
