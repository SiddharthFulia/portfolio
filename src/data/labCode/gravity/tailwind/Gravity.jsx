// Bodies that pull on each other. A click adds one more. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef, useState } from 'react'
import { startGravity } from './startGravity'

const BUTTON = [
  'min-h-[44px] rounded-full border border-white/25 bg-[#0a0a0ebf] px-[18px] text-[15px] font-semibold text-white',
  'pointer-events-auto cursor-pointer hover:bg-[#26262e]',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white',
].join(' ')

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
    <div className="relative h-[min(70vh,560px)] overflow-hidden rounded-2xl bg-[#03070c]">
      <canvas ref={canvas} className="block h-full w-full cursor-crosshair">Bodies that pull on each other</canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center gap-2">
        <button type="button" className={BUTTON} onClick={toggle}>{paused ? 'Go on' : 'Pause'}</button>
        <button type="button" className={BUTTON} onClick={() => sky.current.restart()}>Start again</button>
      </div>
    </div>
  )
}
