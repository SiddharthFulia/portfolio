// The moves as people write them down: a sheet of paper beside the board, one line of
// it on a phone. A press on a move shows the board as it was then.
import { useEffect, useRef } from 'react'
import { Button } from '../../../ui'
import { withGlyph } from '../../../chess/MoveList'
import './sheet.css'

export default function Sheet({ sans, ply, names, onPly }) {
  const box = useRef(null), at = ply ?? sans.length
  useEffect(() => {
    const el = box.current, cell = el.querySelector('[aria-current]')
    if (!cell) { el.scrollTo(0, 0); return }
    el.scrollTo({ left: cell.offsetLeft - el.clientWidth / 2 + cell.offsetWidth / 2, top: cell.offsetTop - el.clientHeight + cell.offsetHeight * 2 })
  }, [at, sans.length])

  return (
    <div className="sheet" data-back={ply !== null || undefined}>
      <p className="sheet-head" aria-hidden="true"><span /><b>{names[0]}</b><b>{names[1]}</b></p>
      <div ref={box} className="sheet-moves" data-lenis-prevent tabIndex={-1}>
        {sans.length ? (
          <ol aria-label="Moves">
            {sans.map((san, i) => (
              <li key={i} data-white={i % 2 === 0 || undefined}>
                {i % 2 === 0 && <span>{i / 2 + 1}.</span>}
                <Button variant="bare" onClick={() => onPly(i + 1 === sans.length ? null : i + 1)} aria-current={i + 1 === at ? 'step' : undefined}>{withGlyph(san)}</Button>
              </li>
            ))}
          </ol>
        ) : <p>The moves are written down here.</p>}
      </div>
      {ply !== null && <Button className="sheet-now" variant="primary" onClick={() => onPly(null)}>Back to the game</Button>}
    </div>
  )
}
