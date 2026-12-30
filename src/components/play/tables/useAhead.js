// The own move is on the board at once, by the same rules the server has. The server's
// table takes its place a moment later; when it says no, the board is as it was. Where a
// turn has two moves (a mill, then the stone it takes) the second one builds on the first.
//
//   const [shown, send] = useAhead(rules, table, me, clock, round)
//   send(m)      whether that is a move here and now
import { useCallback, useEffect, useState } from 'react'
import { rooms, serverTick, useRooms } from '../net/link.js'
import { STEP_MS } from '../shared/protocol.js'

export default function useAhead(rules, table, me, clock, round) {
  const { line, no } = useRooms(), [own, setOwn] = useState(null)

  useEffect(() => { if (no?.to === 'move') setOwn(null) }, [no])
  // After a broken line nobody knows whether the move arrived: the server tells.
  useEffect(() => { if (line === 'on') setOwn(null) }, [line])

  const shown = own && table && own.round === round && table.n < own.n ? own : table
  const send = useCallback((m) => {
    if (!rules || !shown || shown.turn !== me) return false
    const view = structuredClone(shown.view)
    if (rules.move(view, me, m) || !rooms.move(shown.n, m)) return false
    const now = serverTick() ?? shown.since, left = [...shown.left]
    left[me] += Number(String(clock).split('+')[1] ?? 0) * 1000 - Math.max(0, now - shown.since) * STEP_MS
    setOwn({ ...shown, round, n: shown.n + 1, view, turn: rules.turn(view), left, since: now, last: m, offer: shown.offer === 1 - me ? -1 : shown.offer })
    return true
  }, [rules, shown, me, clock, round])

  return [shown, send]
}
