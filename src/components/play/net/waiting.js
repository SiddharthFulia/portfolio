// Who sits at a table and waits, for pages that only show the games: one look at the
// rooms, once in a visit. No answer is an answer too, then nobody waits. It looks as
// a stranger: who only reads a page leaves no key behind.
//
// Most of the time there is no room at all, and /api/stats says so without a line to
// the rooms. The lines belong to those who play: when many are taken, nobody looks,
// and a look says all it has to say at once and is gone after one answer.
//
//   const tables = await whoWaits()      { chess: 2 }: at two chess tables a seat is free
import { SHELF } from '../games'
import { canJoin } from '../lobby/say'
import { GAMES } from '../shared/games/list.js'
import { PROTOCOL } from '../shared/protocol.js'
import { ADDRESS, API, newKey, ticket } from './door'

const PATIENCE = 3000
const ENOUGH = 100      // lines, of the 200 that the rooms take

async function anyRoom() {
  const res = await fetch(`${API}/api/stats`, { cache: 'no-store', signal: AbortSignal.timeout(4000) }), { rooms } = (await res.json()).data
  return rooms?.rooms > 0 && !rooms.full && rooms.connections < ENOUGH
}

function look(mine) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${ADDRESS}/ws/rooms`, mine ? ['rooms', mine] : ['rooms']), say = (t, more) => ws.send(JSON.stringify({ t, ...more }))
    const end = (then, what) => { clearTimeout(late); ws.onclose = null; ws.close(1000); then(what) }
    const late = setTimeout(() => end(reject, new Error('no answer')), PATIENCE)
    ws.onopen = () => { say('hello', { p: PROTOCOL, key: newKey(), name: '', look: null, games: Object.fromEntries(SHELF.map((id) => [id, GAMES[id].v])) }); say('lobby', { on: true }) }
    ws.onmessage = ({ data }) => {
      if (typeof data !== 'string') return
      const m = JSON.parse(data)
      if (m.t === 'lobby') end(resolve, m.rooms)
      else if (m.t === 'no') end(reject, new Error(m.code))
    }
    ws.onclose = () => end(reject, new Error('closed'))
  })
}

let asked = null
export const whoWaits = () => (asked ??= anyRoom().then((any) => (any ? ticket().then(look) : [])).then((rooms) => {
  const tables = {}
  for (const card of rooms) if (SHELF.includes(card.game) && canJoin(card) && card.seats.some((s) => s && !s.bot)) tables[card.game] = (tables[card.game] ?? 0) + 1
  return tables
}).catch(() => ({})))
