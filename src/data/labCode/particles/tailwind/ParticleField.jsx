// A field of glowing particles that you pull, push, spawn or trail with the pointer. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startParticles } from './startParticles'

const COLORS = ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600']

export default function ParticleField({
  mode = 'attract', // what a press does: attract, repel, spawn or trail
  colors = COLORS,
  limit = 800,      // particles at most
  size = 3,         // px
  gravity = 50,     // 0 to 200
  lines = false,    // between particles that are close
}) {
  const canvas = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const field = startParticles(canvas.current, { mode, colors, limit, size, gravity, lines })
    return field.stop
  }, [mode, colors, limit, size, gravity, lines])

  return (
    <canvas
      ref={canvas}
      className="block h-[min(70vh,560px)] w-full rounded-2xl cursor-crosshair bg-black"
      aria-hidden="true"
    />
  )
}
