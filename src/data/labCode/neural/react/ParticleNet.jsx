// A net of drifting particles that opens around the pointer. No packages needed.
import { useEffect, useRef } from 'react'
import { startNet } from './startNet'
import styles from './ParticleNet.module.css'

export default function ParticleNet({
  count = 140, // particles
  reach = 130, // px, closer ones are joined by a line
  push = 120,  // px around the pointer that stay empty
}) {
  const canvas = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const net = startNet(canvas.current, { count, reach, push })
    return net.stop
  }, [count, reach, push])

  return <canvas ref={canvas} className={styles.net} aria-hidden="true" />
}
