import { useEffect, useRef, useState } from 'react'
import { PICTURES } from '../../data/labCode/photo-spiral/core/pictures'
import { startSpiral } from '../../data/labCode/photo-spiral/core/startSpiral'
import styles from '../../data/labCode/photo-spiral/core/PhotoSpiral.module.css'
import GestureHint from '../ui/GestureHint'
import { Deck, Dial, Ink, Screen, useSettings } from './kit'

const ROWS = 8 // of pictures, as in the code

const PhotoSpiral = () => {
  const stage = useRef(null)
  const [round, setRound] = useState(14)
  const [speed, setSpeed] = useState(1)
  const [light, setLight] = useState('#ffd9a0')
  useSettings({ round, speed, light })

  useEffect(() => startSpiral(stage.current, { round, speed, repeat: PICTURES.length }).stop, [round, speed])

  return (
    <Deck side={<>
      <Dial label='Pictures in one turn' min={8} max={16} step={2} value={round} onChange={setRound} />
      <Dial label='Speed' say={speed ? `${speed}x` : 'Only by hand'} min={0} max={4} step={0.5} value={speed} onChange={setSpeed} />
      <Ink label='Light at the end' value={light} onChange={setLight} />
      <p className='text-[15px] leading-relaxed text-ink-2'>Scroll the page to fall into it, or drag to turn it. The pictures are drawn with CSS, and photos of your own fit in their place.</p>
    </>}>
      <Screen>
        <div ref={stage} className={`${styles.stage} !h-full !rounded-none`} style={{ '--light': light }} aria-hidden>
          <div className={styles.tube}>
            {Array.from({ length: round * ROWS }, (_, i) => (
              <div key={i} style={{ background: PICTURES[i % PICTURES.length] }} />
            ))}
          </div>
        </div>
        <GestureHint
          id='lab-photo-spiral' of={stage} steps={['drag']} over bare
          say='Drag the pictures to turn the spiral.' sayTouch='Drag the pictures sideways to turn the spiral.'
        />
      </Screen>
    </Deck>
  )
}

export default PhotoSpiral
