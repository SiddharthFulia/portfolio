// A lens of glass that bends the page under it. Drag it, or use the arrow keys. No packages needed.
// It bends in Chrome, Edge and Opera. Firefox and Safari can't do that yet and show frosted glass.
import { useEffect, useRef } from 'react'
import { startGlass } from './startGlass'
import styles from './LiquidGlass.module.css'

export default function LiquidGlass({
  width = 280, // px, of the lens
  height = 170,
  zoom = 1.4,  // how much larger things are in the middle
  rim = 45,    // px over which that ends: less looks thicker
  children = <><h2>Glass bends what lies under it</h2><p>Drag the lens, or move it with the arrow keys.</p></>,
}) {
  const lens = useRef(null)

  useEffect(() => startGlass(lens.current, { zoom, rim }).stop, [zoom, rim])

  return (
    <div className={styles.page} style={{ '--width': `${width}px`, '--height': `${height}px` }}>
      {children}
      <button ref={lens} type="button" className={styles.lens} aria-label="Glass lens, the arrow keys move it" />
    </div>
  )
}
