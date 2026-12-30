// Stars that stretch into light at the press of a button. No packages needed.
import { useEffect, useRef, useState } from 'react'
import { startWarp } from './startWarp'
import styles from './Warp.module.css'

export default function Warp({ stars = 1000, cruise = 4, warp = 50 }) {
  const canvas = useRef(null)
  const flight = useRef(null)
  const [engaged, setEngaged] = useState(false)

  useEffect(() => {
    flight.current = startWarp(canvas.current, { stars, cruise, warp })
    return () => flight.current.stop()
  }, [stars, cruise, warp])

  const toggle = () => {
    flight.current.engage(!engaged)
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
