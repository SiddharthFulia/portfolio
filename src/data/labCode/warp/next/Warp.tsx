'use client'

// Stars that stretch into light at the press of a button. No packages needed.
import { useEffect, useRef, useState } from 'react'
import { startWarp } from './startWarp'
import styles from './Warp.module.css'

type Props = {
  stars?: number
  cruise?: number // speed before the button is pressed
  warp?: number   // and after
}

export default function Warp({ stars = 1000, cruise = 4, warp = 50 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const flight = useRef<ReturnType<typeof startWarp> | null>(null)
  const [engaged, setEngaged] = useState(false)

  useEffect(() => {
    const started = startWarp(canvas.current!, { stars, cruise, warp })
    flight.current = started
    return () => started.stop()
  }, [stars, cruise, warp])

  const toggle = () => {
    flight.current?.engage(!engaged)
    setEngaged(!engaged)
  }

  return (
    <div className={styles.warp}>
      <canvas ref={canvas} />
      <button type="button" className={styles.button} onClick={toggle}>
        {engaged ? 'Drop out of warp' : 'Engage warp drive'}
      </button>
    </div>
  )
}
