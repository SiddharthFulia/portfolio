import { useEffect, useImperativeHandle, useRef } from 'react'
import makePlace from './makePlace'

// The place a puzzle lies in, as `scene` of a PuzzleDesk (makePlace.js draws it).
//   board       ref of the element the board is played on; it measures itself
//   of          the puzzle: with a new one what stands still is painted again
//   still(g, view, of)               live(g, view, now, now's `state`)
//   state       what `live` has to know; every change of it wakes the picture
//   handle      ref that gets { wake } for what changes without React
export default function Place({ board, of, still, live, state, handle }) {
  const host = useRef(null), place = useRef(null), last = useRef(null)
  last.current = { of, still, live, state }
  useEffect(() => {
    const [ground, top] = host.current.children
    place.current = makePlace({
      ground, top, board: board.current, side: host.current.parentElement.querySelector('.desk-side'),
      still: (g, view) => last.current.still(g, view, last.current.of),
      live: (g, view, now) => last.current.live(g, view, now, last.current.state),
    })
    return place.current.stop
  }, [board])
  const first = useRef(of)
  useEffect(() => { if (first.current !== of) { first.current = of; place.current.paint() } }, [of])
  useEffect(() => { place.current.wake() }, [state])
  useImperativeHandle(handle, () => ({ wake: () => place.current?.wake() }), [])
  return <div ref={host} className="desk-place" aria-hidden="true"><canvas data-scenery="" /><canvas /></div>
}
