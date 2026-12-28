// Crazyhouse reserve — the captured pieces one side can drop. Click a piece,
// then a dotted square on the board, to drop it.
//
// Props:
//   color    — 'white' | 'black'
//   pieces   — { p, n, b, r, q } counts
//   pieceSet — active set id, so the reserve matches the board
//   active   — true when it's this side's turn
//   selected — piece char currently held, or null
//   onSelect — (pieceChar) => void

import { Button } from '../ui'

const PIECES = [['q', 'queen'], ['r', 'rook'], ['b', 'bishop'], ['n', 'knight'], ['p', 'pawn']]

export default function Pocket({ color, pieces, pieceSet, active, selected, onSelect }) {
  return (
    <div className="flex items-center gap-1 my-1.5" role="group" aria-label={`${color} reserve`}>
      {PIECES.map(([char, name]) => (
        <Button key={char}
          disabled={!active || !pieces[char]}
          aria-pressed={selected === char}
          onClick={() => onSelect(char)}
          variant={selected === char ? 'tonal' : 'ghost'}
          title={`Drop a ${name}`}
          aria-label={`${color} ${name}, ${pieces[char]} in reserve`}
          className="!h-11 !px-1.5 !rounded-lg">
          <img src={`/piece/${pieceSet}/${color[0]}${char.toUpperCase()}.svg`} alt=""
            className={`w-7 h-7 ${pieces[char] ? '' : 'opacity-25'}`} />
          <span className="text-[11px] font-mono">{pieces[char]}</span>
        </Button>
      ))}
    </div>
  )
}
