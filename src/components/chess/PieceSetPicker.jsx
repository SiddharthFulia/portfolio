// How the board looks: its colour and its pieces. Every choice is shown as the
// real thing and changes the board on the page at once.
//
// Props:
//   value     — current piece set id
//   onChange  — (setId) => void
//
// Source: SVGs are copied from Lichess's lila/public/piece/ at build
// time → lived under portfolio/public/piece/{set}/{wK,wQ,...}.svg.

import { PIECE_SETS } from './usePieceSet'
import useBoardLook, { BOARDS, setBoardLook } from './boardLook'
import { stepFocus } from './Segmented'

const CHOICE = 'relative overflow-hidden rounded-xl border-2 transition-[border-color,transform] duration-150 hover:-translate-y-0.5'

export default function PieceSetPicker({ value, onChange }) {
  const look = useBoardLook()
  const board = BOARDS.find(b => b.id === look) || BOARDS[0]
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-ink-1">Board</p>
      <div className="grid grid-cols-4 gap-2" role="radiogroup" onKeyDown={stepFocus} aria-label="Board colour">
        {BOARDS.map(b => (
          <button key={b.id} type="button" role="radio" aria-checked={look === b.id} aria-label={b.label} title={b.label}
            onClick={() => setBoardLook(b.id)}
            className={`${CHOICE} h-12 ${look === b.id ? 'border-accent' : 'border-line hover:border-line-strong'}`}
            style={{ background: `repeating-conic-gradient(${b.dark} 0% 25%, ${b.light} 0% 50%) 0 0 / 24px 24px` }} />
        ))}
      </div>
      <p className="mb-2 mt-4 text-[13px] font-semibold text-ink-1">Pieces</p>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-9 lg:grid-cols-6 xl:grid-cols-9" role="radiogroup" onKeyDown={stepFocus} aria-label="Piece set">
        {PIECE_SETS.map(set => (
          <button
            key={set.id}
            type="button"
            role="radio"
            aria-checked={value === set.id}
            aria-label={set.label}
            onClick={() => onChange(set.id)}
            title={set.label}
            className={`${CHOICE} aspect-square min-h-[44px] ${value === set.id ? 'border-accent' : 'border-line hover:border-line-strong'}`}
            style={{ background: board.dark }}
          >
            <img src={`/piece/${set.id}/wN.svg`} alt="" className="absolute inset-0 h-full w-full object-contain p-1" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  )
}
