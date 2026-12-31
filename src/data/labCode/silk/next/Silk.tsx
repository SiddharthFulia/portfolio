'use client'

// A sheet of silk that hangs from its top edge, sways and gives way to the pointer. No packages needed.
import { useEffect, useRef } from 'react'
import { startSilk } from './startSilk'
import styles from './Silk.module.css'

type Props = {
  color?: string   // of the cloth
  shine?: string[] // a light from the left and one from the right
  fold?: number    // px, how wide a fold is
  wind?: number    // 0 is still air
}

const SHINE = ['#ffe6c4', '#c04bff']

export default function Silk({ color = '#2b2536', shine = SHINE, fold = 110, wind = 1 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const cloth = startSilk(canvas.current!, { color, shine, fold, wind })
    return cloth.stop
  }, [color, shine, fold, wind])

  return <canvas ref={canvas} className={styles.silk} aria-hidden="true" />
}
