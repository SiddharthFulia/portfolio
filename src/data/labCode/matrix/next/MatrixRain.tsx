'use client'

// Glyphs that fall like rain and fade behind themselves, on one canvas. No packages needed.
import { useEffect, useRef } from 'react'
import { startMatrixRain } from './startMatrixRain'
import styles from './MatrixRain.module.css'

type Props = {
  color?: string // of the trails, the tips are white
  size?: number  // px, one glyph
  speed?: number // rows a second
}

export default function MatrixRain({ color = '#00ff41', size = 14, speed = 20 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const rain = startMatrixRain(canvas.current!, { color, size, speed })
    return rain.stop
  }, [color, size, speed])

  return <canvas ref={canvas} className={styles.rain} aria-hidden="true" />
}
