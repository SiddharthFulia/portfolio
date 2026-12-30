'use client'

// A lens of glass that bends the page under it. Drag it, or use the arrow keys. No packages needed.
// It bends in Chrome, Edge and Opera. Firefox and Safari can't do that yet and show frosted glass.
import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'
import { startGlass } from './startGlass'
import styles from './LiquidGlass.module.css'

type Props = {
  width?: number // px, of the lens
  height?: number
  zoom?: number  // how much larger things are in the middle
  rim?: number   // px over which that ends: less looks thicker
  children?: ReactNode
}

export default function LiquidGlass({
  width = 280,
  height = 170,
  zoom = 1.4,
  rim = 45,
  children = <><h2>Glass bends what lies under it</h2><p>Drag the lens, or move it with the arrow keys.</p></>,
}: Props) {
  const lens = useRef<HTMLButtonElement>(null)

  useEffect(() => startGlass(lens.current!, { zoom, rim }).stop, [zoom, rim])

  return (
    <div className={styles.page} style={{ '--width': `${width}px`, '--height': `${height}px` } as CSSProperties}>
      {children}
      <button ref={lens} type="button" className={styles.lens} aria-label="Glass lens, the arrow keys move it" />
    </div>
  )
}
