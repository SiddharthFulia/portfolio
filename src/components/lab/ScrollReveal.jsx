// Pictures and words that open as they come into view, in a box of their own to
// scroll. Script and looks are the ones the page gives away.
import { useLayoutEffect, useRef, useState } from 'react'
import { startReveal } from '../../data/labCode/scroll-reveal/core/startReveal'
import styles from '../../data/labCode/scroll-reveal/core/ScrollReveal.module.css'
import { Act, Choice, Deck, Dial, useSettings } from './kit'

const SIDES = [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right'], ['middle', 'Middle']].map(([key, label]) => ({ key, label }))

const Picture = ({ art, name, wide, from = '' }) => (
  <div data-reveal={from} data-wide={wide} className={styles.picture}>
    <div role='img' aria-label={name} data-art={art} />
  </div>
)

const ScrollReveal = () => {
  const page = useRef(null)
  const [from, setFrom] = useState('bottom')
  const [seconds, setSeconds] = useState(1.2)
  const [gap, setGap] = useState(90)
  const [zoom, setZoom] = useState(1.25)
  const [turn, setTurn] = useState(0)
  useSettings({ from, seconds, gap, zoom })

  // A new setting closes everything, and what is in view opens again at once.
  useLayoutEffect(() => startReveal(page.current, { from, seconds, gap, zoom }).stop, [from, seconds, gap, zoom, turn])

  const again = () => {
    page.current.parentElement.scrollTo({ top: 0 })
    setTurn(turn + 1)
  }

  return (
    <Deck
      side={
        <>
          <Act variant='primary' onClick={again}>Play again</Act>
          <Choice label='Opens from' options={SIDES} value={from} onChange={setFrom} />
          <Dial label='Time' say={`${seconds.toFixed(1)} s`} min={0.4} max={3} step={0.1} value={seconds} onChange={setSeconds} />
          <Dial label='One after the other' say={`${gap} ms`} min={0} max={400} step={10} value={gap} onChange={setGap} />
          <Dial label='Zoom at the start' say={`${zoom.toFixed(2)}x`} min={1} max={1.8} step={0.05} value={zoom} onChange={setZoom} />
        </>
      }
    >
      {/* At its end the page scrolls on: a finger would be stuck in it on a phone. */}
      <div tabIndex={0} role='region' aria-label='Pictures to scroll through' data-lenis-prevent className='lab-reveal h-[min(72svh,640px)] overflow-y-auto !overscroll-auto rounded-2xl'>
        <div ref={page} className={styles.page}>
          <h2 data-reveal='words'>Scroll on</h2>
          <Picture art='dunes' name='Evening dunes' wide />
          <Picture art='peaks' name='Snowy peaks' />
          <Picture art='hills' name='Green hills' />
          <Picture art='sea' name='Night sea' />
          <h2 data-reveal='words'>It opens as you arrive</h2>
          <Picture art='sea' name='Night sea' wide from='middle' />
        </div>
      </div>
    </Deck>
  )
}

export default ScrollReveal
