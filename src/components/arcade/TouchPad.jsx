// The buttons under a game on a touch screen, the same for every game:
// directions under the left thumb, actions under the right one.
//
//   <TouchPad
//     dirs={['left', 'right']}           or all four: a cross
//     onDir={(dir, down) => …}           called on press and on release
//     actions={[{ label: 'Fire', icon: Crosshair, onPress, repeat: true }]}
//   />
//
// An action has `onPress` (called once, or again and again while held with
// `repeat`) or `onHold(down)`.

import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'

const ARROWS = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown }
const REPEAT_MS = 90 // the games have their own pause between two shots

function TouchKey({ label, text, icon: Icon, tone = 'plain', place, onPress, onHold, repeat }) {
  const live = useRef(null)
  live.current = { onPress, onHold }
  const timer = useRef(0)
  const held = useRef(false)
  const release = () => {
    clearInterval(timer.current)
    if (held.current) { held.current = false; live.current.onHold?.(false) }
  }
  useEffect(() => release, [])
  return (
    <button
      type="button"
      aria-label={label}
      data-tone={tone}
      className="touch-key"
      style={place ? { gridArea: place } : undefined}
      onPointerDown={() => {
        release()
        held.current = true
        live.current.onHold?.(true)
        live.current.onPress?.()
        if (repeat) timer.current = setInterval(() => live.current.onPress?.(), REPEAT_MS)
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (!e.detail) { live.current.onHold?.(true); live.current.onPress?.(); setTimeout(() => live.current?.onHold?.(false), 120) } }} // pressed with the keyboard
    >
      {Icon ? <Icon size={text ? 20 : 24} strokeWidth={2.4} aria-hidden="true" /> : null}
      {text ? <span>{text}</span> : null}
    </button>
  )
}

export default function TouchPad({ dirs = [], onDir, actions = [] }) {
  return (
    <div className="touch-pad" data-cross={dirs.length > 2 ? '' : undefined} data-only={actions.length ? undefined : ''}>
      <div className="touch-dirs">
        {dirs.map((dir) => (
          <TouchKey key={dir} label={dir[0].toUpperCase() + dir.slice(1)} icon={ARROWS[dir]} place={dir} onHold={(down) => onDir(dir, down)} />
        ))}
      </div>
      {actions.length > 0 && (
        <div className="touch-actions">
          {actions.map((a) => <TouchKey key={a.label} {...a} text={a.label} />)}
        </div>
      )}
    </div>
  )
}
