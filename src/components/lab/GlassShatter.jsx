import { useRef, useState } from 'react'
import { CARDS } from '../../data/labCode/shatter/core/cards'
import { shatter } from '../../data/labCode/shatter/core/shatter'
import styles from '../../data/labCode/shatter/core/ShatterCard.module.css'
import { Button } from '../ui'
import GestureHint from '../ui/GestureHint'
import { Deck, Dial, Screen, useSettings } from './kit'

const HIT = [0.62, 0.36] // where the hint taps, as parts of the card (its className below)

const GlassShatter = () => {
  const button = useRef(null)
  const [at, setAt] = useState(0)
  const [cracks, setCracks] = useState(10)
  const [gravity, setGravity] = useState(2600)
  const [spin, setSpin] = useState(160)
  useSettings({ cracks, gravity, spin })
  const card = CARDS[at % CARDS.length]

  const press = (event) => {
    shatter(button.current, event, { cracks, gravity, spin })
    setAt(at + 1)
  }
  const tap = () => {
    const { left, top, width, height } = button.current.getBoundingClientRect()
    press({ detail: 1, clientX: left + width * HIT[0], clientY: top + height * HIT[1] })
  }

  return (
    <Deck side={<>
      <Dial label='Cracks' min={4} max={20} step={2} value={cracks} onChange={setCracks} />
      <Dial label='Gravity' say={`${gravity} px/s²`} min={600} max={5000} step={200} value={gravity} onChange={setGravity} />
      <Dial label='Spin' say={`${spin}° a second`} min={0} max={600} step={20} value={spin} onChange={setSpin} />
      <p className='text-[15px] leading-relaxed text-ink-2'>Every piece is a copy of the whole card, cut to its own shape. That is why the picture and the words break with it.</p>
    </>}>
      <Screen className='grid place-items-center p-6 [container-type:size]'>
        <div className='relative w-[min(100cqw,320px,75cqh)]'>
          <Button ref={button} variant='bare' className={styles.card} style={{ background: card.look }} onClick={press}>
            <strong>{card.title}</strong>
            <span>{card.line}</span>
          </Button>
          <GestureHint
            id='lab-shatter' of={button} steps={['tap']} over bare className='!bottom-auto !left-[62%] !right-auto !top-[36%] -translate-x-1/2 -translate-y-1/2'
            say='Press the card anywhere to break it.' sayTouch='Tap the card anywhere to break it.' act={tap}
          />
        </div>
      </Screen>
    </Deck>
  )
}

export default GlassShatter
