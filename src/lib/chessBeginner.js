// The levels below 1320, where Stockfish's own scale begins. The engine looks at
// every move for a moment, and this picks one of them as a beginner would: it now and
// then overlooks what a move gives away, the lower the level the more often and the
// more. It never overlooks a mate in one or a piece that can simply be taken.
//
//   pickBeginner(variations, { elo, fen }, any)   variations as stockfishLocal gives them
export const LOWEST = 400, OWN_SCALE = 1320
// How long it looks: all the moves there are, two and a half moves deep.
export const LOOK = { multiPv: 80, depth: 5 }

const sideOf = (fen) => fen.split(' ')[1]
// Is there a piece on this square, 'e4'?
function taken(fen, square) {
  const row = fen.split(' ')[0].split('/')[8 - square[1]].replace(/\d/g, (n) => '.'.repeat(n))
  return row['abcdefgh'.indexOf(square[0])] !== '.'
}

export function pickBeginner(variations, { elo, fen }, any = Math.random) {
  const sign = sideOf(fen) === 'b' ? -1 : 1
  const worth = ({ score: { type, value } }) => (type === 'mate' ? Math.sign(value * sign) * (3000 - Math.abs(value)) : value * sign)
  const all = variations.map((v) => ({ v, is: worth(v) })).sort((a, b) => b.is - a.is), [best, second] = all
  if (!second || best.is === 2999) return best.v
  if (best.is - second.is >= 150 && taken(fen, best.v.pv[0].slice(2, 4))) return best.v
  // In hundredths of a pawn: what the move may give away against the best one.
  const low = (OWN_SCALE - elo) / (OWN_SCALE - LOWEST) // 1 at the lowest level, 0 where the engine takes over
  const most = any() < 0.35 + 0.5 * low ? 250 + 650 * low : 40 + 110 * low
  const some = all.filter((m) => best.is - m.is <= most)
  return some[Math.floor(any() * some.length)].v
}