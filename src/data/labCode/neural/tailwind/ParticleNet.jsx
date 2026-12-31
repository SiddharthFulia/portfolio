// A net of drifting particles that opens around the pointer. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startNet } from './startNet'

export default function ParticleNet({
  count = 140, // particles
  reach = 130, // px, closer ones are joined by a line
  push = 120,  // px around the pointer that stay empty
}) {
  const canvas = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const net = startNet(canvas.current, { count, reach, push })
    return net.stop
  }, [count, reach, push])

  return (
    <canvas
      ref={canvas}
      className="block h-[min(70vh,560px)] w-full rounded-2xl touch-pan-y bg-[#030712]"
      aria-hidden="true"
    />
  )
}
