// The light is out, and a torch follows the pointer or the finger. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef, useState } from 'react'
import { startTorch } from './startTorch'

// A finger leads the light and still scrolls the page (touch-pan-y).
const ROOM = [
  'relative isolate grid min-h-[min(62vh,560px)] touch-pan-y place-content-center gap-3 overflow-hidden rounded-2xl',
  'px-6 pb-[104px] pt-12 text-center text-[17px] font-medium text-[#fff6df]',
  '[&_h2]:text-[clamp(28px,6vw,48px)] [&_h2]:font-bold [&_h2]:leading-[1.15]',
].join(' ')

// Wallpaper, so that the light has something to fall on.
const PAPER = `
  radial-gradient(circle, #c08a45 2px, transparent 3px) 0 0 / 56px 56px,
  radial-gradient(circle, transparent 13px, #853243 14px, transparent 16px) 28px 28px / 56px 56px,
  #6b2233
`

// The dark is twice as wide and as high as the room, with the light in its middle. So it covers
// every corner wherever the light goes, and following is only a move: the page below is never
// painted again. It lets every click through to what lies under it.
const DARK = [
  'pointer-events-none absolute -left-full -top-full z-[1] h-[200%] w-[200%] [translate:25%_21%]',
  'transition-opacity duration-300 [will-change:translate] motion-reduce:transition-none',
].join(' ')

const light = (color, radius) => `radial-gradient(circle ${radius}px,
  color-mix(in srgb, ${color} 26%, transparent),
  color-mix(in srgb, ${color} 10%, transparent) 36%,
  rgb(0 0 0 / 0.45) 66%, rgb(0 0 0 / 0.88) 86%, #000)`

// In front of the dark: the way out has to be seen.
const SWITCH = [
  'absolute bottom-6 left-1/2 z-[2] min-h-12 cursor-pointer rounded-full px-6 font-semibold text-[#1b1408] [translate:-50%]',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-white',
].join(' ')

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

  return (
    <div ref={room} className={ROOM} style={{ background: PAPER }}>
      {children}
      <button type="button" className={SWITCH} style={{ background: color }} onClick={() => setOut(!out)}>
        {out ? 'Light on' : 'Light out'}
      </button>
      <div className={DARK} style={{ background: light(color, radius), opacity: out ? darkness : 0 }} aria-hidden="true" />
    </div>
  )
}
