// The light is out, and a torch follows the pointer or the finger. No packages needed.
import { useEffect, useRef, useState } from 'react'
import { startTorch } from './startTorch'
import styles from './Flashlight.module.css'

export default function Flashlight({
  radius = 190,      // px of light
  lag = 90,          // ms the light is behind the hand
  darkness = 1,      // 0.8 lets you guess what is there
  color = '#ffd08a', // of the bulb
  children = <><h2>Who turned off the light?</h2><p>Look around. Escape or the button brings it back.</p></>,
}) {
  const room = useRef(null)
  const [out, setOut] = useState(true)

  useEffect(() => startTorch(room.current, { lag }).stop, [lag])

  useEffect(() => {
    if (!out) return
    const onKey = (event) => { if (event.key === 'Escape') setOut(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [out])

  const look = { '--radius': `${radius}px`, '--darkness': darkness, '--color': color }
  return (
    <div ref={room} className={`${styles.room} ${out ? styles.out : ''}`} style={look}>
      {children}
      <button type="button" className={styles.switch} onClick={() => setOut(!out)}>{out ? 'Light on' : 'Light out'}</button>
      <div className={styles.dark} aria-hidden="true" />
    </div>
  )
}
