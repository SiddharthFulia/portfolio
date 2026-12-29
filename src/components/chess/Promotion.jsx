// Choosing a promotion: the pieces line up on the file where the pawn lands,
// so the choice is one short move away from where the hand already is.
// Rendered inside the board's box. Click beside it, or Escape, to cancel.
import { useEffect, useRef } from 'react'

const CHOICES = [['q', 'Queen'], ['n', 'Knight'], ['r', 'Rook'], ['b', 'Bishop'], ['k', 'King']]

export default function Promotion({ to, color, orientation, pieceSet, allowKing, onPick, onCancel }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onCancel() } }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const file = to.charCodeAt(0) - 97
  const left = orientation === 'white' ? file : 7 - file
  const atTop = (to[1] === '8') === (orientation === 'white')
  const side = color === 'w' || color === 'white' ? 'w' : 'b'
  const list = CHOICES.slice(0, allowKing ? 5 : 4)
  return (
    <div className="absolute inset-0 z-20 rounded-md bg-black/45" onClick={onCancel}>
      <div ref={ref} role="dialog" aria-label="Promote to" onClick={e => e.stopPropagation()}
        className={`gb-rise absolute flex w-[12.5%] overflow-hidden rounded-lg shadow-[0_18px_40px_-12px_rgb(0_0_0/0.8)] ${atTop ? 'top-0 flex-col' : 'bottom-0 flex-col-reverse'}`}
        style={{ left: `${left * 12.5}%`, height: `${list.length * 12.5}%` }}>
        {list.map(([char, name]) => (
          <button key={char} type="button" onClick={() => onPick(char)} aria-label={name} title={name}
            className="group flex min-h-0 flex-1 items-center justify-center bg-[#f2e6cf] transition-colors hover:bg-[#f6b23c] focus-visible:bg-[#f6b23c] focus-visible:outline-none">
            <img src={`/piece/${pieceSet}/${side}${char.toUpperCase()}.svg`} alt="" className="h-[88%] w-[88%] transition-transform duration-150 group-hover:scale-110" />
          </button>
        ))}
      </div>
    </div>
  )
}
