// The Mandelbrot set. A click falls into it, a drag moves it. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startMandelbrot } from './startMandelbrot'

const BUTTON = [
  'min-h-[44px] rounded-full border border-white/25 bg-[#0a0a0ebf] px-[18px] text-[15px] font-semibold text-white',
  'pointer-events-auto cursor-pointer hover:bg-[#26262e]',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white',
].join(' ')

export default function Mandelbrot() {
  const canvas = useRef(null)
  const fractal = useRef(null)

  useEffect(() => {
    const started = startMandelbrot(canvas.current)
    fractal.current = started
    return started.stop
  }, [])

  return (
    <div className="relative h-[min(70vh,560px)] overflow-hidden rounded-2xl bg-black">
      <canvas ref={canvas} className="block h-full w-full cursor-zoom-in touch-none">The Mandelbrot set</canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center gap-2">
        <button type="button" className={BUTTON} onClick={() => fractal.current.closer()}>Zoom in</button>
        <button type="button" className={BUTTON} onClick={() => fractal.current.back()}>Zoom out</button>
        <button type="button" className={BUTTON} onClick={() => fractal.current.home()}>Start again</button>
      </div>
    </div>
  )
}
