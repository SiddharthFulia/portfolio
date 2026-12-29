// The fill of a progress bar. Put it in the existing track (rounded, overflow
// hidden). It glides to each new value, a sheen runs over it once when there
// was progress, and it lights up once when it is full. Idle between updates.
//
//   <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden"><Fill pct={42} className="bg-accent" /></div>
import { useEffect, useRef } from 'react'
import { play } from './play'

export default function Fill({ pct = 0, className = '', style }) {
  const to = Math.max(0, Math.min(100, Number(pct) || 0))
  const last = useRef(null)
  const sheen = useRef(null)
  const root = useRef(null)
  useEffect(() => {
    const from = last.current
    last.current = to
    if (from === null || to <= from) return
    if (to >= 100) play(root.current, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], { duration: 560, easing: 'ease-out', id: 'full' })
    else play(sheen.current, [{ translate: '-100% 0', opacity: 1 }, { translate: '100% 0', opacity: 1 }], { duration: 900, easing: 'ease-in-out' })
  }, [to])
  return (
    <div ref={root} className={`mo-fill ${className}`} style={{ ...style, translate: `${to - 100}% 0` }}>
      <span ref={sheen} aria-hidden />
    </div>
  )
}
