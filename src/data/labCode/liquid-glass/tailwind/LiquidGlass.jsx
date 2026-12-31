// A lens of glass that bends the page under it. Drag it, or use the arrow keys. Needs Tailwind CSS 3.4 or 4.
// It bends in Chrome, Edge and Opera. Firefox and Safari can't do that yet and show frosted glass.
import { useEffect, useRef } from 'react'
import { startGlass } from './startGlass'

const PAGE = [
  'relative grid min-h-[min(62vh,560px)] content-center gap-4 overflow-hidden rounded-2xl px-[clamp(20px,6vw,72px)] py-12',
  'text-lg font-medium text-white [&_h2]:max-w-[12em] [&_h2]:text-[clamp(40px,8vw,72px)] [&_h2]:font-bold [&_h2]:leading-[1.1]',
].join(' ')

// Straight lines and round shapes show best what the glass does.
const PAPER = `
  repeating-linear-gradient(#fff3 0 2px, transparent 2px 28px),
  repeating-linear-gradient(90deg, #fff3 0 2px, transparent 2px 28px),
  radial-gradient(circle at 88% 18%, #ff5d5d 130px, transparent 131px),
  radial-gradient(circle at 6% calc(100% + 70px), #f59e0b 150px, transparent 151px),
  radial-gradient(circle at 66% calc(100% + 40px), #0d9488 140px, transparent 141px),
  #1b1464
`

// Frosted glass, for every browser that can't bend what lies behind. In the others the script puts
// its filter in this place. A finger on the glass moves it, and not the page (touch-none).
const LENS = [
  'absolute top-[18%] cursor-grab touch-none rounded-full backdrop-blur-[7px] backdrop-saturate-[1.6] active:cursor-grabbing',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-white',
].join(' ')

// A thin edge, light from above, and a trace of colour where thick glass splits it.
const SHINE = {
  background: 'linear-gradient(165deg, #ffffff40, #ffffff0a 40%, #ffffff1f)',
  boxShadow: `inset 0 0 0 1px #ffffff4d, inset 0 2px 3px -1px #ffffffe6, inset 0 -3px 5px -2px #ffffff8c,
    inset 7px 0 9px -7px #ff9a6b, inset -7px 0 9px -7px #6bd0ff, 0 20px 40px -14px #0009`,
}

export default function LiquidGlass({
  width = 280, // px, of the lens
  height = 170,
  zoom = 1.4,  // how much larger things are in the middle
  rim = 45,    // px over which that ends: less looks thicker
  children = <><h2>Glass bends what lies under it</h2><p>Drag the lens, or move it with the arrow keys.</p></>,
}) {
  const lens = useRef(null)

  useEffect(() => startGlass(lens.current, { zoom, rim }).stop, [zoom, rim])

  return (
    <div className={PAGE} style={{ background: PAPER }}>
      {children}
      <button
        ref={lens}
        type="button"
        className={LENS}
        style={{ ...SHINE, width, height, left: `calc(50% - ${width / 2}px)` }}
        aria-label="Glass lens, the arrow keys move it"
      />
    </div>
  )
}
