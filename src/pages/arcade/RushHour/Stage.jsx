import { useEffect, useRef, useState } from 'react'
import { fillStage } from '../../../components/arcade/stageCanvas'
import makeBoard from './board'
import { nameOf } from './deal'

// The whole stage: the top deck on one canvas (board.js), the pay station as
// `children(upright)` where the deck has room for it, and a list of the vehicles
// for those who listen instead of looking.
export default function Stage({ puzzle, looks, spots, won, leaves, picked, cursor, nudge, onPick, onSlide, children }) {
  const canvas = useRef(null), board = useRef(null), host = useRef(null)
  const [at, setAt] = useState(null)
  host.current = { onPick, onSlide, onPlaces: setAt }

  useEffect(() => {
    board.current = makeBoard(canvas.current, host)
    return () => board.current.close()
  }, [])
  useEffect(() => { board.current.show({ puzzle, looks, spots, won, leaves, picked, cursor, nudge }) }, [puzzle, looks, spots, won, leaves, picked, cursor, nudge])

  return (
    <div className="rh">
      <canvas ref={canvas} data-scenery style={fillStage} aria-hidden="true" />
      {at?.puddles.map(([x, y, r], i) => <i key={i} className="rh-rain" aria-hidden="true" style={{ left: x, top: y, '--r': `${r}px`, '--i': i }} />)}
      <div className="sr-only" role="group" aria-label={`Car park, 6 by 6. The way out is on the right of row ${puzzle.cars[0][2] + 1}.`}>
        {puzzle.cars.map(([across, len, line], i) => {
          const [r, c] = across ? [line, spots[i]] : [spots[i], line]
          return (
            <div
              key={i} role="button" aria-pressed={picked === i} onClick={() => { if (!won) onPick(picked === i ? null : i) }}
              aria-label={`${nameOf(puzzle, i)}, ${across ? `row ${r + 1}, columns ${c + 1} to ${c + len}` : `column ${c + 1}, rows ${r + 1} to ${r + len}`}`}
            />
          )
        })}
      </div>
      {at && <div className="rh-station" data-upright={at.upright || undefined} style={at.station}>{children}</div>}
    </div>
  )
}
