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

const PIECES = [['q', 'queen'], ['r', 'rook'], ['b', 'bishop'], ['n', 'knight'], ['p', 'pawn']]

export default function Pocket({ color, pieces, pieceSet, active, selected, onSelect }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`${color} reserve`}>
      {PIECES.map(([char, name]) => {
        const n = pieces[char]
        const held = selected === char
        return (
          <button key={char} type="button"
            disabled={!active || !n}
            aria-pressed={held}
            onClick={() => onSelect(char)}
            title={`Drop a ${name}`}
            aria-label={`${color} ${name}, ${n} in reserve`}
            className={`relative grid h-10 w-10 place-items-center rounded-lg border transition-[background-color,border-color,transform] duration-150 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 ${
              held ? '-translate-y-1 border-accent bg-accent/25' : n ? 'border-line-strong bg-surface-2 enabled:hover:-translate-y-0.5 enabled:hover:border-accent/70' : 'border-line bg-transparent'
            }`}>
            {/* A new piece in the reserve lands with a small bounce. */}
            <img key={n} src={`/piece/${pieceSet}/${color[0]}${char.toUpperCase()}.svg`} alt="" width="30" height="30"
              className={`h-[30px] w-[30px] ${n ? 'gb-pop' : 'opacity-20'}`} />
            {n > 1 && <b className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold tabular-nums text-accent-ink">{n}</b>}
          </button>
        )
      })}
    </div>
  )
}
