// A sheet of silk that hangs from its top edge, sways and gives way to the pointer. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startSilk } from './startSilk'

const SHINE = ['#ffe6c4', '#c04bff']

export default function Silk({
  color = '#2b2536', // of the cloth
  shine = SHINE,     // a light from the left and one from the right
  fold = 110,        // px, how wide a fold is
  wind = 1,          // 0 is still air
}) {
  const canvas = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const cloth = startSilk(canvas.current, { color, shine, fold, wind })
    return cloth.stop
  }, [color, shine, fold, wind])

  return <canvas ref={canvas} className="block h-[min(70vh,560px)] w-full touch-pan-y" aria-hidden="true" />
}
