// What this browser makes of the people in a room: who it hid, and since when
// somebody's line is gone.
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { cleanLook } from '../shared/look.js'
import { BACK_WITHIN } from '../shared/protocol.js'

const KEEPS = (BACK_WITHIN ?? 3840) / 128 // seconds a seat is kept
const PLAIN = cleanLook({ who: 'lin', skin: 1, hair: 7, top: 2, legs: 3, shoes: 2, hat: 'none', bag: 'none' })

/** The room as this player sees it. Whoever they hid is a plain figure without a name. */
export function useHidden(room) {
  const [hidden, setHidden] = useState([]) // pids
  const seen = useMemo(() => {
    if (!room || !hidden.length) return room
    const mask = (p, i) => (p && hidden.includes(p.pid) ? { ...p, name: `Player ${i + 1}`, look: PLAIN, hidden: true } : p)
    return { ...room, seats: room.seats.map(mask), watchers: room.watchers.map(mask) }
  }, [room, hidden])
  const toggle = (pid) => setHidden((h) => (h.includes(pid) ? h.filter((p) => p !== pid) : [...h, pid]))
  return { room: seen, isHidden: (pid) => hidden.includes(pid), toggle }
}

/** pid -> seconds until the seat of somebody whose line is gone is free again. */
export function useAway(seats) {
  const since = useRef(new Map()), [, tick] = useReducer((n) => n + 1, 0), gone = seats.filter((s) => s && !s.bot && !s.here).map((s) => s.pid).join()
  const now = Date.now(), list = gone ? gone.split(',').map(Number) : []
  for (const pid of [...since.current.keys()]) if (!list.includes(pid)) since.current.delete(pid)
  for (const pid of list) if (!since.current.has(pid)) since.current.set(pid, now)
  useEffect(() => { if (!gone) return undefined; const t = setInterval(tick, 1000); return () => clearInterval(t) }, [gone])
  return (pid) => (since.current.has(pid) ? Math.max(0, Math.ceil(KEEPS - (now - since.current.get(pid)) / 1000)) : null)
}
