// Glass Hockey on the screen. The drawing is in scene.js, the puck's clock in puckClock.js.
import { useState } from 'react'
import useSound from '../../../arcade/useSound'
import { useLying } from '../lying'
import useScene from '../useScene'
import makeScene from './scene.js'
import './glass-hockey.css'

export default function GlassHockey({ live, me }) {
  const [score, setScore] = useState(null), [begun, setBegun] = useState(false), { across } = useLying('glass-hockey')
  useSound()
  const { canvas, turn, broken } = useScene((el, onLost) => {
    setBegun(false)
    const scene = makeScene(el, { live, seat: me, onBegin: () => setBegun(true), onScore: setScore, onLost })
    return scene && (() => scene.dispose())
  }, [live, me])
  const [a, b] = score || [0, 0], mine = me >= 0 && me % 2 ? [b, a] : [a, b]
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#050508]">
      {!broken && <canvas key={turn} ref={canvas} className={`h-full w-full touch-none select-none ${me >= 0 ? 'cursor-none' : ''}`} role="img" aria-label="The table of Glass Hockey" />}
      <p className="sr-only" aria-live="polite">{me >= 0 ? `You ${mine[0]}, the others ${mine[1]}` : `${a} to ${b}`}</p>
      {me >= 0 && !begun && !broken && (
        <p className="hockey-hint" data-upright={!across || undefined}>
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
