'use client'

// A button that leans towards the pointer, in a field of needles that point at it. No packages needed.
import { type MouseEventHandler, type ReactNode, useEffect, useRef, useState } from 'react'
import { startMagnet } from './startMagnet'
import styles from './MagneticButton.module.css'

type Props = {
  reach?: number // px around the button where it starts to lean
  pull?: number  // 0 to 1, how far it goes along
  gap?: number   // px between two needles
  onClick?: MouseEventHandler<HTMLButtonElement>
  children?: ReactNode
}

export default function MagneticButton({ reach = 190, pull = 0.35, gap = 34, onClick, children = 'Come closer' }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const magnet = useRef<ReturnType<typeof startMagnet> | null>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const started = startMagnet(stage.current!, { reach, pull, gap, onNear: setNear })
    magnet.current = started
    return () => started.stop()
  }, [reach, pull, gap])

  const press: MouseEventHandler<HTMLButtonElement> = (event) => {
    magnet.current?.ripple()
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
