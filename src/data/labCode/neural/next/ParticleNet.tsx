'use client'

// A net of drifting particles that opens around the pointer. No packages needed.
import { useEffect, useRef } from 'react'
import { startNet } from './startNet'
import styles from './ParticleNet.module.css'

type Props = {
  count?: number // particles
  reach?: number // px, closer ones are joined by a line
  push?: number  // px around the pointer that stay empty
}

export default function ParticleNet({ count = 140, reach = 130, push = 120 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const net = startNet(canvas.current!, { count, reach, push })
    return net.stop
  }, [count, reach, push])

  return <canvas ref={canvas} className={styles.net} aria-hidden="true" />
}
