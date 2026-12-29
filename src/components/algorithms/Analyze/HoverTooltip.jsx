// HoverTooltip — floating value bubble anchored to a variable identifier
// in the code panel. Rendered by the Analyze index; it manages its own
// screen positioning so we don't fight z-index with the code's overflow.

import { useEffect, useState } from 'react'

export default function HoverTooltip({ x, y, name, value }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (name != null) {
      // Delay show slightly to avoid flicker on mouse drag.
      const t = setTimeout(() => setVisible(true), 60)
      return () => clearTimeout(t)
    }
    setVisible(false)
    return undefined
  }, [name])

  if (!name || !visible) return null

  // Clamp x/y so the tooltip stays on screen.
  const left = Math.max(8, Math.min((typeof window !== 'undefined' ? window.innerWidth : 1024) - 320, x + 12))
  const top  = Math.max(8, y - 44)

  return (
    <div
      role="tooltip"
      style={{ position: 'fixed', left, top, zIndex: 60, pointerEvents: 'none' }}
      data-theme="dark"
      className="max-w-[300px] rounded-xl bg-surface-2 px-3.5 py-2.5 font-mono text-sm text-ink-1 shadow-xl shadow-black/40"
    >
      <div className="font-medium text-accent">{name}</div>
      <div className="text-ink-1 break-all">
        {value == null ? <span className="text-ink-2">no value yet</span> : value}
      </div>
    </div>
  )
}
