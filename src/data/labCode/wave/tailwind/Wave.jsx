// Layers of glowing waves, drawn on one canvas. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startWave } from './startWave'

export default function Wave({
  shape = 'sine', // sine, triangle, square or sawtooth
  amplitude = 90, // px from the middle to the top
  frequency = 2,  // more is narrower waves
  speed = 1.5,
  layers = 3,     // up to 5
  color = '#22d3ee',
  background = '#0a0a1a',
  grid = true,
}) {
  const canvas = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const wave = startWave(canvas.current, { shape, amplitude, frequency, speed, layers, color, background, grid })
    return wave.stop
  }, [shape, amplitude, frequency, speed, layers, color, background, grid])

  return <canvas ref={canvas} className="block h-[min(70vh,560px)] w-full rounded-2xl" aria-hidden="true" />
}
