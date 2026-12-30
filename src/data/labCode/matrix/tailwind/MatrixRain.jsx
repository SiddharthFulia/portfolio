// Glyphs that fall like rain and fade behind themselves, on one canvas. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startMatrixRain } from './startMatrixRain'

export default function MatrixRain({
  color = '#00ff41', // of the trails, the tips are white
  size = 14,         // px, one glyph
  speed = 20,        // rows a second
}) {
  const canvas = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const rain = startMatrixRain(canvas.current, { color, size, speed })
    return rain.stop
  }, [color, size, speed])

  return (
    <canvas
      ref={canvas}
      className="block h-[min(70vh,560px)] w-full rounded-2xl bg-black"
      aria-hidden="true"
    />
  )
}
