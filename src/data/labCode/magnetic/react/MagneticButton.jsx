// A button that leans towards the pointer, in a field of needles that point at it. No packages needed.
import { useEffect, useRef, useState } from 'react'
import { startMagnet } from './startMagnet'
import styles from './MagneticButton.module.css'

export default function MagneticButton({
  reach = 190, // px around the button where it starts to lean
  pull = 0.35, // 0 to 1, how far it goes along
  gap = 34,    // px between two needles
  onClick,
  children = 'Come closer',
}) {
  const stage = useRef(null)
  const magnet = useRef(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    magnet.current = startMagnet(stage.current, { reach, pull, gap, onNear: setNear })
    return () => magnet.current.stop()
  }, [reach, pull, gap])

  const press = (event) => {
    magnet.current.ripple()
    onClick?.(event)
  }

  return (
    <div ref={stage} className={styles.stage}>
      <canvas aria-hidden="true" />
      <div className={`${styles.frame} ${near ? styles.near : ''}`}>
        <button type="button" className={styles.button} onClick={press}>{children}</button>
      </div>
    </div>
  )
}
