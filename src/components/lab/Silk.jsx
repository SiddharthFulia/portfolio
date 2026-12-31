import { useEffect, useRef, useState } from 'react'
import { startSilk } from '../../data/labCode/silk/core/startSilk'
import GestureHint from '../ui/GestureHint'
import { Act, Choice, Deck, Dial, Screen, useSettings } from './kit'

const CLOTHS = [
  { key: 'night', label: 'Night', color: '#2b2536', shine: ['#ffe6c4', '#c04bff'] },
  { key: 'ruby', label: 'Ruby', color: '#6d1230', shine: ['#ffd0b0', '#ff6a3d'] },
  { key: 'jade', label: 'Jade', color: '#0f4a4a', shine: ['#d9fff0', '#5b8cff'] },
  { key: 'gold', label: 'Gold', color: '#7a5524', shine: ['#fff0c8', '#e0627e'] },
].map((cloth) => ({ ...cloth, swatch: `linear-gradient(90deg, ${cloth.color}, ${cloth.shine[0]}, ${cloth.shine[1]})` }))

const SWEEP = [150, 80] // px the hint's hand moves from the middle

const Silk = () => {
  const canvas = useRef(null)
  const [cloth, setCloth] = useState(CLOTHS[0])
  const [fold, setFold] = useState(110)
  const [wind, setWind] = useState(1)
  // A slider only counts once it is let go: every new setting hangs a new cloth.
  const [dial, setDial] = useState({ fold: 110, wind: 1 })
  const [drop, setDrop] = useState(0)
  const { color, shine } = cloth
  useSettings({ color, shine, fold, wind })

  useEffect(() => startSilk(canvas.current, { color, shine, fold, wind }).stop, [color, shine, fold, wind, drop])

  // The hint strokes the silk as a hand would.
  const stroke = (_, x, y) => {
    const { left, top, width, height } = canvas.current.getBoundingClientRect()
    canvas.current.dispatchEvent(x || y
      ? new PointerEvent('pointermove', { clientX: left + width / 2 + x * SWEEP[0], clientY: top + height / 2 + y * SWEEP[1] })
      : new PointerEvent('pointerleave'))
  }

  return (
    <Deck side={<>
      <Choice label='Cloth' options={CLOTHS} value={cloth.key} onChange={(key) => setCloth(CLOTHS.find((c) => c.key === key))} />
      <Dial label='Folds' say={`${dial.fold} px`} min={60} max={200} step={10} value={dial.fold} onChange={(v) => setDial({ ...dial, fold: v })} onChangeComplete={setFold} />
      <Dial label='Wind' min={0} max={3} step={0.5} value={dial.wind} onChange={(v) => setDial({ ...dial, wind: v })} onChangeComplete={setWind} />
      <Act variant='primary' onClick={() => setDrop(drop + 1)}>Let it fall again</Act>
    </>}>
      <Screen style={{ '--sweep-x': `${SWEEP[0]}px`, '--sweep-y': `${SWEEP[1]}px` }}>
        <canvas ref={canvas} aria-hidden className='block h-full w-full' style={{ touchAction: 'pan-y' }} />
        <GestureHint
          id='lab-silk' of={canvas} steps={['sweep']} over bare className='inset-0 items-center'
          say='Stroke the silk with the cursor.' sayTouch='Stroke the silk with a finger.' act={stroke}
        />
      </Screen>
    </Deck>
  )
}

export default Silk
