'use client'

// A soft blob behind frosted glass that leans towards the pointer. No packages needed.
import type { CSSProperties, PointerEvent } from 'react'
import styles from './MorphingBlob.module.css'

type Props = {
  colors?: string[]
  hues?: number    // seconds for a walk through all hues, 0 keeps the colours
  size?: number    // px
  seconds?: number // one round through the six shapes
}

// Takes a colour apart and turns its hue. A filter with hue-rotate() would be shorter, but it
// makes green and yellow dark. For browsers from 2024 on.
const turning = (color: string) => `hsl(from ${color} calc(h + var(--hue)) s l)`

// The pointer only leaves a note where it is. The transition in the CSS does the leaning.
function lean({ currentTarget: stage, clientX, clientY }: PointerEvent<HTMLElement>) {
  const { left, top, width, height } = stage.getBoundingClientRect()
  stage.style.setProperty('--x', String((clientX - left) / width - 0.5))
  stage.style.setProperty('--y', String((clientY - top) / height - 0.5))
}

export default function MorphingBlob({
  colors = ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'],
  hues = 36,
  size = 300,
  seconds = 15,
}: Props) {
  const look = {
    '--colors': colors.join(', '),
    '--turning': colors.map(turning).join(', '),
    '--hues': `${hues}s`,
    '--size': `${size}px`,
    '--seconds': `${seconds}s`,
  } as CSSProperties
  return (
    <div className={styles.stage} style={look} onPointerMove={lean} onPointerDown={lean} aria-hidden="true">
      <div className={styles.blob} />
      <div className={styles.glass} />
    </div>
  )
}
