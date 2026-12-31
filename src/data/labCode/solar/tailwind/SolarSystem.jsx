// Eight planets around the sun, in three.js. Drag to look around. Needs Tailwind CSS 3.4 or 4, and three 0.180 or newer: npm install three
import { useEffect, useRef } from 'react'
import { startSolarSystem } from './startSolarSystem'

const BUTTON = [
  'size-12 rounded-full border border-white/25 bg-[#0a0a0ebf] text-2xl text-white',
  'pointer-events-auto cursor-pointer hover:bg-[#26262e]',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white',
].join(' ')

export default function SolarSystem() {
  const box = useRef(null)
  const system = useRef(null)

  useEffect(() => {
    const started = startSolarSystem(box.current)
    system.current = started
    return started.stop
  }, [])

  return (
    <div className="relative h-[min(70vh,560px)] overflow-hidden rounded-2xl bg-[#000010]">
      <div ref={box} className="h-full cursor-grab touch-pan-y active:cursor-grabbing" role="img" aria-label="The solar system" />
      <div className="pointer-events-none absolute bottom-5 right-5 flex gap-2">
        <button type="button" className={BUTTON} aria-label="Zoom out" onClick={() => system.current.zoom(1 / 1.3)}>−</button>
        <button type="button" className={BUTTON} aria-label="Zoom in" onClick={() => system.current.zoom(1.3)}>+</button>
      </div>
    </div>
  )
}
