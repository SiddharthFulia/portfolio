'use client'

// The light is out, and a torch follows the pointer or the finger. No packages needed.
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { startTorch } from './startTorch'
import styles from './Flashlight.module.css'

type Props = {
  radius?: number   // px of light
  lag?: number      // ms the light is behind the hand
  darkness?: number // 0.8 lets you guess what is there
  color?: string    // of the bulb
  children?: ReactNode
}

export default function Flashlight({
  radius = 190,
  lag = 90,
  darkness = 1,
  color = '#ffd08a',
  children = <><h2>Who turned off the light?</h2><p>Look around. Escape or the button brings it back.</p></>,
}: Props) {
  const room = useRef<HTMLDivElement>(null)
  const [out, setOut] = useState(true)

  useEffect(() => startTorch(room.current!, { lag }).stop, [lag])

  useEffect(() => {
    if (!out) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOut(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [out])

  const look = { '--radius': `${radius}px`, '--darkness': darkness, '--color': color } as CSSProperties
  return (
    <div ref={room} className={`${styles.room} ${out ? styles.out : ''}`} style={look}>
      {children}
      <button type="button" className={styles.switch} onClick={() => setOut(!out)}>{out ? 'Light on' : 'Light out'}</button>
      <div className={styles.dark} aria-hidden="true" />
    </div>
  )
}
