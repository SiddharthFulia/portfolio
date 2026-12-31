// Bodies that pull on each other. A click adds one more. No packages needed.
import { useEffect, useRef, useState } from 'react'
import { startGravity } from './startGravity'
import styles from './Gravity.module.css'

export default function Gravity({ pull = 500, most = 12 }) {
  const canvas = useRef(null)
  const sky = useRef(null)
  const [paused, setPaused] = useState(false)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const started = startGravity(canvas.current, { pull, most })
    sky.current = started
    setPaused(started.paused)
    return started.stop
  }, [pull, most])

  const toggle = () => {
    sky.current.pause(!paused)
    setPaused(!paused)
  }

  return (
    <div className={styles.gravity}>
      <canvas ref={canvas}>Bodies that pull on each other</canvas>
      <div className={styles.buttons}>
        <button type="button" onClick={toggle}>{paused ? 'Go on' : 'Pause'}</button>
        <button type="button" onClick={() => sky.current.restart()}>Start again</button>
      </div>
    </div>
  )
}
