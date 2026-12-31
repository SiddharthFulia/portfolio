// Pictures on a spiral, seen from inside. It turns by itself, with the scroll and with a drag. No packages needed.
import { useEffect, useRef } from 'react'
import { PICTURES } from './pictures'
import { startSpiral } from './startSpiral'
import styles from './PhotoSpiral.module.css'

const ROWS = 8 // of pictures, from the front into the light

export default function PhotoSpiral({
  round = 14,        // pictures in one turn
  speed = 1,         // of its own slow movement, 0 is none
  light = '#ffd9a0', // at the far end
}) {
  const stage = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const spiral = startSpiral(stage.current, { round, speed, repeat: PICTURES.length })
    return spiral.stop
  }, [round, speed])

  return (
    <div ref={stage} className={styles.stage} style={{ '--light': light }} aria-hidden="true">
      <div className={styles.tube}>
        {Array.from({ length: round * ROWS }, (_, i) => (
          <div key={i} style={{ background: PICTURES[i % PICTURES.length] }} />
        ))}
      </div>
    </div>
  )
}
