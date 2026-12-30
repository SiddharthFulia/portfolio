'use client'

// Layers of glowing waves, drawn on one canvas. No packages needed.
import { useEffect, useRef } from 'react'
import { startWave } from './startWave'
import styles from './Wave.module.css'

type Props = {
  shape?: 'sine' | 'triangle' | 'square' | 'sawtooth'
  amplitude?: number // px from the middle to the top
  frequency?: number // more is narrower waves
  speed?: number
  layers?: number    // up to 5
  color?: string
  background?: string
  grid?: boolean
}

export default function Wave({
  shape = 'sine',
  amplitude = 90,
  frequency = 2,
  speed = 1.5,
  layers = 3,
  color = '#22d3ee',
  background = '#0a0a1a',
  grid = true,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const wave = startWave(canvas.current!, { shape, amplitude, frequency, speed, layers, color, background, grid })
    return wave.stop
  }, [shape, amplitude, frequency, speed, layers, color, background, grid])

  return <canvas ref={canvas} className={styles.wave} aria-hidden="true" />
}
