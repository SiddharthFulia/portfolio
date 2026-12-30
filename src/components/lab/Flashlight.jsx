// A room without light, and a torch in the hand. The dark is one layer that is
// only ever moved. Script and looks are the ones the page gives away.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import { startTorch } from '../../data/labCode/flashlight/core/startTorch'
import styles from '../../data/labCode/flashlight/core/Flashlight.module.css'
import { Deck, Dial, Ink, useSettings } from './kit'

const Flashlight = () => {
  const room = useRef(null)
  const [out, setOut] = useState(true)
  const [radius, setRadius] = useState(190)
  const [lag, setLag] = useState(90)
  const [darkness, setDarkness] = useState(1)
  const [color, setColor] = useState('#ffd08a')
  useSettings({ radius, lag, darkness, color })

  useEffect(() => startTorch(room.current, { lag }).stop, [lag])

  useEffect(() => {
    if (!out) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOut(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [out])

  return (
    <Deck
      side={
        <>
          <Dial label='Light' say={`${radius} px`} min={90} max={320} step={10} value={radius} onChange={setRadius} />
          <Dial label='Behind your hand' say={`${lag} ms`} min={0} max={400} step={10} value={lag} onChange={setLag} />
          <Dial label='Darkness' say={`${Math.round(darkness * 100)}%`} min={0.5} max={1} step={0.05} value={darkness} onChange={setDarkness} />
          <Ink label='Bulb' value={color} onChange={setColor} />
        </>
      }
    >
      <div ref={room} className={`lab-dark ${styles.room} ${out ? styles.out : ''}`} style={{ '--radius': `${radius}px`, '--darkness': darkness, '--color': color }}>
        <h2>Who turned off the light?</h2>
        <p>Look around. Escape or the button brings it back.</p>
        <Button variant='bare' className={styles.switch} onClick={() => setOut(!out)}>{out ? 'Light on' : 'Light out'}</Button>
        <div aria-hidden className={styles.dark} />
      </div>
    </Deck>
  )
}

export default Flashlight
