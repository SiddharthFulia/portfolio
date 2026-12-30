// Somebody who has used a stage and stands at its last step is through: the
// line below the stage is told (components/support/Line.jsx). The demo that
// plays by itself does not count.
import { useEffect, useRef } from 'react'
import { finished } from '../../lib/finished'

// Two stages in a row stand close together: the room is below the last one.
function roomBelow(stage) {
  let room = stage?.nextElementSibling
  while (room?.nextElementSibling?.matches('.topic-stage')) room = room.nextElementSibling.nextElementSibling
  return room
}

/** Returns the ref for an element inside the stage. */
export default function useThrough({ step, steps, playing }) {
  const at = useRef(null), used = useRef(false)
  useEffect(() => {
    const stage = at.current.closest('.topic-stage')
    const use = (e) => { if (e.type === 'keydown' || stage?.contains(e.target)) used.current = true }
    window.addEventListener('pointerdown', use)
    window.addEventListener('keydown', use)
    return () => { window.removeEventListener('pointerdown', use); window.removeEventListener('keydown', use) }
  }, [])
  // A new list of steps can stand at its end for a moment before it plays.
  const through = steps > 1 && step === steps - 1 && !playing
  useEffect(() => {
    if (!through) return undefined
    const t = setTimeout(() => { if (used.current) finished('algorithm', roomBelow(at.current.closest('.topic-stage'))) }, 700)
    return () => clearTimeout(t)
  }, [through])
  return at
}
