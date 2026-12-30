// Glass Hockey on the screen. The drawing is in scene.js, the puck's clock in puckClock.js.
import { useEffect, useRef, useState } from 'react'
import useSound from '../../../arcade/useSound'
import makeScene from './scene.js'

export default function GlassHockey({ live, me }) {
  const canvas = useRef(null)
  const [score, setScore] = useState(null), [begun, setBegun] = useState(false), [broken, setBroken] = useState(false)
  useSound()
  useEffect(() => {
    setBegun(false)
    const scene = makeScene(canvas.current, { live, seat: me, onBegin: () => setBegun(true), onScore: setScore, onLost: () => setBroken(true) })
    if (!scene) setBroken(true)
    return () => scene?.dispose()
  }, [live, me])
  const [a, b] = score || [0, 0], mine = me >= 0 && me % 2 ? [b, a] : [a, b]
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#050508]">
      <canvas ref={canvas} className={`h-full w-full touch-none select-none ${me >= 0 ? 'cursor-none' : ''}`} role="img" aria-label="The table of Glass Hockey" />
      <p className="sr-only" aria-live="polite">{me >= 0 ? `You ${mine[0]}, the others ${mine[1]}` : `${a} to ${b}`}</p>
      {me >= 0 && !begun && !broken && (
        <p className="pointer-events-none absolute bottom-[12%] left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-2xl bg-black/70 px-5 py-3 text-center text-base text-white">
          <span className="[@media(pointer:coarse)]:hidden">Your mallet follows the mouse, or the arrow keys.</span>
          <span className="hidden [@media(pointer:coarse)]:inline">Your mallet stays just above your finger.</span>
        </p>
      )}
      {broken && (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-white/80">
          Your browser stopped drawing the table. Reload the page, or try another browser.
        </p>
      )}
    </div>
  )
}
