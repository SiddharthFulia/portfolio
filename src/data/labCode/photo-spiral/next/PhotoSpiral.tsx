'use client'

// Pictures on a spiral, seen from inside. It turns by itself, with the scroll and with a drag. No packages needed.
import { type CSSProperties, useEffect, useRef } from 'react'
import { PICTURES } from './pictures'
import { startSpiral } from './startSpiral'
import styles from './PhotoSpiral.module.css'

type Props = {
  round?: number // pictures in one turn
  speed?: number // of its own slow movement, 0 is none
  light?: string // at the far end
}

const ROWS = 8 // of pictures, from the front into the light

export default function PhotoSpiral({ round = 14, speed = 1, light = '#ffd9a0' }: Props) {
  const stage = useRef<HTMLDivElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const spiral = startSpiral(stage.current!, { round, speed, repeat: PICTURES.length })
    return spiral.stop
  }, [round, speed])

  return (
    <div ref={stage} className={styles.stage} style={{ '--light': light } as CSSProperties} aria-hidden="true">
      <div className={styles.tube}>
        {Array.from({ length: round * ROWS }, (_, i) => (
          <div key={i} style={{ background: PICTURES[i % PICTURES.length] }} />
        ))}
      </div>
    </div>
  )
}
