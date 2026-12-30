'use client'

// A field of glowing particles that you pull, push, spawn or trail with the pointer. No packages needed.
import { useEffect, useRef } from 'react'
import { startParticles } from './startParticles'
import styles from './ParticleField.module.css'

type Props = {
  mode?: 'attract' | 'repel' | 'spawn' | 'trail'
  colors?: string[]
  limit?: number   // particles at most
  size?: number    // px
  gravity?: number // 0 to 200
  lines?: boolean  // between particles that are close
}

const COLORS = ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600']

export default function ParticleField({
  mode = 'attract',
  colors = COLORS,
  limit = 800,
  size = 3,
  gravity = 50,
  lines = false,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const field = startParticles(canvas.current!, { mode, colors, limit, size, gravity, lines })
    return field.stop
  }, [mode, colors, limit, size, gravity, lines])

  return <canvas ref={canvas} className={styles.field} aria-hidden="true" />
}
