// What the frame has to know about a game to show its two players: the colours of the
// mat, what the pieces of either side are called and look like, and what a player has
// got so far. side 1 is who began, 2 the other one.
import { DISCS } from '../../arcade/BoardTable'
import { chosenPieces } from '../games/chess/pieces'
import { stonesOf } from '../shared/games/nine-mens-morris.js'

const SLATE = { ...DISCS.dark, '--hi': '#8b98a6', '--mid': '#3b4652', '--low': '#141a21' }
const PEARL = { ...DISCS.light, '--hi': '#ffffff', '--mid': '#f1e8d8', '--low': '#bfae93' }
const RED = { ...DISCS.red, '--hi': '#ff8a74', '--mid': '#d8302a', '--low': '#8f1410' }
const UMBER = { ...DISCS.dark, '--hi': '#8d7a6c', '--mid': '#3d3029', '--low': '#1a120e' }

const TERRA = { '--hi': '#ffc08a', '--mid': '#ef6a26', '--low': '#a42a0e', '--edge': '#571205' }
const LAPIS = { '--hi': '#8fb0ff', '--mid': '#2a52cc', '--low': '#101f63', '--edge': '#070d30' }

const START = { p: 8, n: 2, b: 2, r: 2, q: 1 }, WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 }
const count = (fen) => { const n = {}; for (const c of fen.split(' ')[0]) n[c] = (n[c] ?? 0) + 1; return n }
const own = (type, side) => (side === 1 ? type.toUpperCase() : type)

/** The pieces this side has taken, and by how much it is ahead. */
function Taken({ view, side }) {
  const n = count(view.fen), other = 3 - side
  const worth = (s) => Object.keys(WORTH).reduce((sum, t) => sum + WORTH[t] * (n[own(t, s)] ?? 0), 0)
  const taken = Object.keys(START).flatMap((t) => Array(Math.max(0, START[t] - (n[own(t, other)] ?? 0))).fill(t)), ahead = worth(side) - worth(other)
  if (!taken.length && ahead <= 0) return null
  const picture = (t) => `url(/piece/${chosenPieces()}/${side === 1 ? 'b' : 'w'}${t.toUpperCase()}.svg)`
  return (
    <p className="tb-taken" aria-label={`${taken.length} pieces taken${ahead > 0 ? `, ahead by ${ahead}` : ''}`}>
      {taken.map((t, i) => <i key={`${t}${i}`} data-again={taken[i - 1] === t || undefined} style={{ backgroundImage: picture(t) }} />)}
      {ahead > 0 && <b>+{ahead}</b>}
    </p>
  )
}

const Count = (what, of) => function Counted({ view, side }) { const n = of(view, side); return <p className="tb-count" aria-label={`${n} ${what}`}><b key={n}>{n}</b></p> }

export const SIDES = {
  chess: { mat: ['#5b2a1c', '#a35a34', '#e9c58c'], names: ['White', 'Black'], discs: [PEARL, UMBER], Got: Taken },
  'connect-four': { standing: true, mat: ['#23479c', '#5a88f0', '#ffc53d'], names: ['Gold', 'Red'], discs: [DISCS.gold, DISCS.red] },
  reversi: {
    mat: ['#5a3a1e', '#a87a42', '#ecd9ae'], names: ['Slate', 'Pearl'], discs: [SLATE, PEARL],
    Got: Count('stones', (view, side) => view.board.filter((v) => v === side).length),
    note: (view, side) => (view.passed === side ? 'No move, passed over' : ''),
  },
  checkers: {
    mat: ['#1d4438', '#4d8a6a', '#e8d3a0'], names: ['Red', 'Dark'], discs: [RED, UMBER],
    Got: Count('pieces', (view, side) => view.board.filter((v) => v && (v > 2 ? 2 : 1) === side).length),
  },
  'nine-mens-morris': {
    mat: ['#3a3450', '#7d6b9a', '#e8cfa8'], names: ['Orange', 'Blue'], discs: [TERRA, LAPIS],
    Got: Count('stones', stonesOf),
    note: (view, side) => {
      const lay = 9 - view.placed[side === 1 ? 'human' : 'ai']
      return view.end ? '' : view.mustRemove && view.turn === side ? 'A mill, takes a stone' : view.phase === 'placing' && view.last ? (lay ? `${lay} still to lay` : 'All stones laid') : ''
    },
  },
}
