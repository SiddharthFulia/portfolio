// How a game ended, in one shape for every rule set: { winner, kind }.
// winner is 'white' | 'black' | null (a draw).
import { placement } from './chessTrack'

const VARIANT_WIN = {
  koth: 'hill', threeCheck: 'checks', atomic: 'blast', antichess: 'gone', horde: 'horde', racingKings: 'race',
}

/** `ended` is an end the rules can't see: time, resignation, an agreed draw. */
export function resultOf(game, mode, ended) {
  if (ended) return ended
  if (!game?.isGameOver()) return null
  const toMove = game.turn() === 'w' ? 'white' : 'black'
  if (game.isCheckmate()) return { winner: toMove === 'white' ? 'black' : 'white', kind: 'mate' }
  if (game.variantOutcome) {
    const winner = game.variantOutcome()?.winner || null
    if (winner) {
      const kind = VARIANT_WIN[mode] || 'mate'
      const empty = ![...placement(game.fen()).values()].some(p => p.color === winner)
      return { winner, kind: kind === 'gone' && !empty ? 'stuck' : kind }
    }
    if (mode === 'racingKings' && !game.isStalemate()) return { winner: null, kind: 'race' }
  }
  if (game.isStalemate()) return { winner: null, kind: 'stalemate' }
  if (game.isInsufficientMaterial()) return { winner: null, kind: 'material' }
  if (game.isThreefoldRepetition?.()) return { winner: null, kind: 'repetition' }
  return { winner: null, kind: 'fifty' }
}

const REASON = {
  mate: 'Checkmate',
  hill: 'King on the hill',
  checks: 'Three checks',
  blast: 'The king blew up',
  gone: 'Every piece given away',
  stuck: 'No move left to make',
  horde: 'Every pawn taken',
  race: 'First to the eighth rank',
  time: 'On time',
  resign: 'By resignation',
  stalemate: 'Stalemate',
  material: 'Not enough material left',
  repetition: 'The same position three times',
  fifty: 'Fifty moves without progress',
  agreed: 'By agreement',
}
export const reasonOf = (r) => (r.kind === 'race' && !r.winner ? 'Both kings got there' : REASON[r.kind] || '')

/** Out of time, but the other side has only a king: a draw by the rules. */
export function timeResult(loser, game, mode) {
  const winner = loser === 'white' ? 'black' : 'white'
  const pieces = [...placement(game.fen()).values()].filter(p => p.color === winner)
  const bare = !game.pockets?.() && !['koth', 'antichess', 'racingKings'].includes(mode) && pieces.length === 1
  return bare ? { winner: null, kind: 'material' } : { winner, kind: 'time' }
}

export const pgnResult = (r) => (!r ? '*' : r.winner === 'white' ? '1-0' : r.winner === 'black' ? '0-1' : '1/2-1/2')
