// Pictures on a spiral, seen from inside. It turns by itself, with the scroll and with a drag. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { PICTURES } from './pictures'
import { startSpiral } from './startSpiral'

const ROWS = 8 // of pictures, from the front into the light

// A finger turns it sideways and still scrolls the page (touch-pan-y).
const STAGE = [
  'relative h-[min(80vh,640px)] touch-pan-y select-none overflow-hidden rounded-2xl bg-[#0a0a0e]',
  'cursor-grab active:cursor-grabbing',
].join(' ')

// The light at the end hides where the pictures stop, and the rim outside is dark.
const glow = (light) => `
  radial-gradient(circle, #fff, ${light} calc(var(--radius) * 0.255),
    color-mix(in srgb, ${light} 50%, transparent) calc(var(--radius) * 0.27), transparent calc(var(--radius) * 0.7)),
  radial-gradient(circle, transparent calc(var(--radius) * 0.7), #0a0a0eb3 calc(var(--radius) * 1.25))`

export default function PhotoSpiral({
  round = 14,        // pictures in one turn
  speed = 1,         // of its own slow movement, 0 is none
  light = '#ffd9a0', // at the far end
}) {
  const stage = useRef(null)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const spiral = startSpiral(stage.current, { round, speed, repeat: PICTURES.length })
    return spiral.stop
  }, [round, speed])

  return (
    <div ref={stage} className={STAGE} aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
        {Array.from({ length: round * ROWS }, (_, i) => (
          <div key={i} className="absolute rounded-lg" style={{ background: PICTURES[i % PICTURES.length] }} />
        ))}
      </div>
      <div className="absolute inset-0" style={{ background: glow(light) }} />
    </div>
  )
}
