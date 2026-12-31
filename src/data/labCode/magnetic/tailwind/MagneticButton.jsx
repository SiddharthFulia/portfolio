// A button that leans towards the pointer, in a field of needles that point at it. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef, useState } from 'react'
import { startMagnet } from './startMagnet'

// A finger pulls the button and still scrolls the page (touch-pan-y).
const STAGE = 'relative grid h-[min(62vh,560px)] min-h-80 touch-pan-y place-items-center overflow-hidden rounded-2xl bg-[#0a0a0e]'

// The frame is a pill with 3px of padding. What shows there is a large disc of colours
// that turns behind the button.
const FRAME = 'relative overflow-hidden rounded-full p-[3px] shadow-[0_18px_50px_-12px_#000] [transition:scale_0.2s]'
const DISC = [
  'absolute left-1/2 top-1/2 -m-[200px] size-[400px] transition-opacity duration-300',
  'animate-[spin_3s_linear_infinite] motion-reduce:animate-none',
  '[background:conic-gradient(#fbbf24,#f43f5e,#d946ef,#22d3ee,#fbbf24)]',
].join(' ')
const BUTTON = [
  'relative min-h-[88px] cursor-pointer rounded-full bg-[#0d0d13] px-9 text-[22px] font-semibold text-white sm:px-16 sm:text-3xl',
  'active:bg-[#1c1c27] focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-8 focus-visible:outline-white',
].join(' ')

export default function MagneticButton({
  reach = 190, // px around the button where it starts to lean
  pull = 0.35, // 0 to 1, how far it goes along
  gap = 34,    // px between two needles
  onClick,
  children = 'Come closer',
}) {
  const stage = useRef(null)
  const magnet = useRef(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    magnet.current = startMagnet(stage.current, { reach, pull, gap, onNear: setNear })
    return () => magnet.current.stop()
  }, [reach, pull, gap])

  const press = (event) => {
    magnet.current.ripple()
    onClick?.(event)
  }

  return (
    <div ref={stage} className={STAGE}>
      <canvas aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div className={`${FRAME} ${near ? '[scale:1.06]' : ''}`}>
        <i aria-hidden="true" className={`${DISC} ${near ? '' : 'opacity-60 [animation-play-state:paused]'}`} />
        <button type="button" className={BUTTON} onClick={press}>{children}</button>
      </div>
    </div>
  )
}
