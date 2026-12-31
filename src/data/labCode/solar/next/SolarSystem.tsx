'use client'

// Eight planets around the sun, in three.js. Drag to look around. Needs three 0.180 or newer: npm install three @types/three
import { useEffect, useRef } from 'react'
import { startSolarSystem } from './startSolarSystem'
import styles from './SolarSystem.module.css'

export default function SolarSystem() {
  const box = useRef<HTMLDivElement>(null)
  const system = useRef<ReturnType<typeof startSolarSystem> | null>(null)

  useEffect(() => {
    const started = startSolarSystem(box.current!)
    system.current = started
    return started.stop
  }, [])

  return (
    <div className={styles.solar}>
      <div ref={box} className={styles.space} role="img" aria-label="The solar system" />
      <div className={styles.buttons}>
        <button type="button" aria-label="Zoom out" onClick={() => system.current?.zoom(1 / 1.3)}>−</button>
        <button type="button" aria-label="Zoom in" onClick={() => system.current?.zoom(1.3)}>+</button>
      </div>
    </div>
  )
}
