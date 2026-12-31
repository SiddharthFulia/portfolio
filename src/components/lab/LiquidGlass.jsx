// A lens of glass to drag over a page. Filter, movement and looks are the ones
// the page gives away. Only Chromium bends what lies behind an element.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import { startGlass } from '../../data/labCode/liquid-glass/core/startGlass'
import styles from '../../data/labCode/liquid-glass/core/LiquidGlass.module.css'
import { Deck, Dial, useSettings } from './kit'

const LiquidGlass = () => {
  const lens = useRef(null)
  const [width, setWidth] = useState(280)
  const [height, setHeight] = useState(170)
  const [zoom, setZoom] = useState(1.4)
  const [rim, setRim] = useState(45)
  useSettings({ width, height, zoom, rim })

  useEffect(() => startGlass(lens.current, { zoom, rim }).stop, [zoom, rim])

  return (
    <Deck
      side={
        <>
          <Dial label='Zoom' say={`${zoom.toFixed(2)}x`} min={1} max={2.2} step={0.05} value={zoom} onChange={setZoom} />
          <Dial label='Rim' say={`${rim} px`} min={8} max={120} value={rim} onChange={setRim} />
          <Dial label='Width' say={`${width} px`} min={120} max={420} step={10} value={width} onChange={setWidth} />
          <Dial label='Height' say={`${height} px`} min={90} max={280} step={10} value={height} onChange={setHeight} />
          <p className='text-[15px] text-ink-2'>Chrome, Edge and Opera bend the page. Firefox and Safari can&rsquo;t yet, and show frosted glass.</p>
        </>
      }
    >
      <div className={`lab-glass ${styles.page}`} style={{ '--width': `${width}px`, '--height': `${height}px` }}>
        <h2>Glass bends what lies under it</h2>
        <p>Drag the lens, or move it with the arrow keys.</p>
        <Button ref={lens} variant='bare' className={styles.lens} aria-label='Glass lens, the arrow keys move it' />
      </div>
    </Deck>
  )
}

export default LiquidGlass
