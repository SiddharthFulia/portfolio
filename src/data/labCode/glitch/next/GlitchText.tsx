'use client'

// A word on a broken screen: coloured ghosts, tears and static, drawn on a canvas. No packages needed.
import { useEffect, useRef } from 'react'
import { startGlitch } from './startGlitch'
import styles from './GlitchText.module.css'

type Props = {
  text?: string
  damage?: number  // 0 is a clean text, 100 is full static
  size?: number    // px, a long text shrinks to fit
  font?: string
  color?: string
  split?: string[] // the two ghosts, the first one glows too
  background?: string
}

const SPLIT = ['#ff0040', '#00ffff']

export default function GlitchText({
  text = 'GLITCH',
  damage = 50,
  size = 120,
  font = 'Courier New, monospace',
  color = '#ffffff',
  split = SPLIT,
  background = '#0a0a0a',
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const glitch = startGlitch(canvas.current!, { text, damage, size, font, color, split, background })
    return glitch.stop
  }, [text, damage, size, font, color, split, background])

  // What stands inside a canvas isn't shown, but screen readers find it.
  return <canvas ref={canvas} className={styles.glitch}>{text}</canvas>
}
