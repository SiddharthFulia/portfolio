// Chess clocks.
//
// The remaining time is worked out from a timestamp, not counted down in
// state: a running clock re-renders only itself, never the page around it.
//
//   useChessClock  — the clock for a game on this page
//   <Clock>        — one face; also used for online games, whose times come
//                    from the server

import { useCallback, useEffect, useRef, useState } from 'react'

const now = () => performance.now()

/** Time left on one side of { white, black, side, since }. */
export const timeLeft = (clock, color) => {
  if (!clock || clock[color] == null) return null
  const ran = clock.side === color ? now() - clock.since : 0
  return Math.max(0, clock[color] - ran)
}

/**
 * running — side whose clock should tick, or null
 * onFlag  — (side) => void, when a side runs out
 * initial — { white, black } to start from (a game picked up again)
 */
export function useChessClock({ baseMs, running, onFlag, initial }) {
  const [clock, setClock] = useState({ white: initial?.white ?? baseMs, black: initial?.black ?? baseMs, side: null, since: 0 })
  const flagRef = useRef(onFlag)
  flagRef.current = onFlag

  const reset = useCallback((ms) => {
    setClock(c => ({ white: ms, black: ms, side: c.side, since: now() }))
  }, [])

  // Give time to a side (the increment after its move).
  const give = useCallback((color, ms) => {
    setClock(c => (c[color] == null ? c : { ...c, [color]: c[color] + ms }))
  }, [])

  // Hand the clock over: book what the running side used, start the other.
  useEffect(() => {
    setClock(c => (c.side === running ? c : {
      white: timeLeft(c, 'white'), black: timeLeft(c, 'black'), side: running, since: now(),
    }))
  }, [running])

  useEffect(() => {
    if (!clock.side || clock[clock.side] == null) return
    const id = setTimeout(() => flagRef.current?.(clock.side), timeLeft(clock, clock.side))
    return () => clearTimeout(id)
  }, [clock])

  return { clock, reset, give }
}

const face = (ms) => {
  if (ms == null) return '–:––'
  // Tenths in the last ten seconds, when they start to matter.
  if (ms < 10_000) return (Math.floor(ms / 100) / 10).toFixed(1)
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function Clock({ clock, color, baseMs, big = false }) {
  const [, tick] = useState(0)
  const running = clock?.side === color
  const ms = timeLeft(clock, color)

  useEffect(() => {
    if (!running) return
    let id
    const loop = () => {
      const left = timeLeft(clock, color)
      if (!left) { tick(n => n + 1); return }
      // Wake up exactly when the face changes: ten times a second at the end,
      // once a second before that.
      id = setTimeout(() => { tick(n => n + 1); loop() }, left < 10_100 ? 100 : (left % 1000) + 5)
    }
    loop()
    return () => clearTimeout(id)
  }, [running, clock, color])

  if (ms == null) return null
  const low = ms <= 0 ? 'out' : running && ms < 5_000 ? 'last' : running && ms < 15_000 ? 'true' : 'false'
  const danger = ms < 15_000
  return (
    <span
      className={`gb-clock inline-flex items-center justify-center rounded-lg font-mono font-semibold leading-none transition-[background-color,color,opacity] duration-200 ${
        big ? 'h-12 min-w-[7rem] px-4 text-2xl' : 'h-9 min-w-[5rem] px-3 text-lg'
      } ${
        danger ? 'bg-[#e11d48] text-white'
        : running ? 'bg-ink-1 text-bg'
        : 'bg-surface-2 text-ink-2'
      }`}
      data-low={low}
      role="timer"
      aria-label={`${color === 'white' ? 'White' : 'Black'} clock`}
    >
      <b className="font-semibold">{face(ms)}</b>
      {baseMs ? <i style={{ transform: `scaleX(${Math.min(1, ms / baseMs)})` }} /> : null}
    </span>
  )
}

// The pair of clocks the pages still use until they move to <Clock>.
const fmtClock = (ms) => {
  if (ms == null) return '—:—'
  if (ms <= 0) return '0:00'
  const totalSec = Math.ceil(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  // Hours shown only when needed (long classical games)
  if (m >= 60) {
    const h = Math.floor(m / 60)
    const mm = (m % 60).toString().padStart(2, '0')
    return `${h}:${mm}:${s.toString().padStart(2, '0')}`
  }
  return `${m}:${s.toString().padStart(2, '0')}`
}

function ClockBox({ ms, isActive, label }) {
  const low = ms != null && ms < 10_000
  const flagged = ms != null && ms <= 0
  return (
    <div className={`glass-surface rounded-2xl px-3 py-2 transition-[background-color,box-shadow,opacity] ${
      isActive
        ? (low ? 'ring-2 ring-accent-rose/70 bg-accent-rose/10' : 'ring-2 ring-accent/60 bg-accent/5')
        : 'opacity-60'
    }`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[9px] uppercase tracking-wider text-ink-3 font-semibold">{label}</span>
        {isActive && !flagged && (
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
        )}
      </div>
      <p className={`text-2xl font-bold font-mono tabular-nums leading-tight ${
        flagged ? 'text-accent-rose'
        : low ? 'text-accent-rose'
        : isActive ? 'text-accent'
        : 'text-ink-2'
      }`}>
        {fmtClock(ms)}
      </p>
    </div>
  )
}

export default function Clocks({ white, black, activeSide, orientation = 'white' }) {
  // Render order: opponent on top, player on bottom (matches the board flip).
  const top    = orientation === 'white' ? { side: 'black', ms: black, label: 'Black' }
                                         : { side: 'white', ms: white, label: 'White' }
  const bottom = orientation === 'white' ? { side: 'white', ms: white, label: 'White' }
                                         : { side: 'black', ms: black, label: 'Black' }
  return (
    <div className="space-y-2">
      <ClockBox ms={top.ms}    isActive={activeSide === top.side}    label={top.label} />
      <ClockBox ms={bottom.ms} isActive={activeSide === bottom.side} label={bottom.label} />
    </div>
  )
}
