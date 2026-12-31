// The one connection of this tab to the rooms, and everything the server said over
// it. Pages read it with useRooms() and act with the functions of `rooms`.
//
//   const { line, lobby, room, table, live, … } = useRooms()
//   useRoomsLine()               keeps the connection open while a page needs it
//   rooms.open({ game, options, isOpen, watch, seats })   rooms.join(code)   rooms.ready(true) …
//                                a table and a code wait for the line when there is none yet
//
//   line     idle, connecting, on, lost and off (nobody has
//            ever answered; both try again by themselves), old (the page has to be reloaded)
//   no       the last refusal { to, code, say, n }     left   why one is out of a room { why, say, code, game }
//   unkept   why a name or a character was not taken { code, say }, or null
//   said     { who, n, i } of the last reaction        asks   in room, for the host
import { useEffect, useSyncExternalStore } from 'react'
import { Reader, Writer } from '../shared/codec.js'
import { SHELF } from '../games'
import { GAMES } from '../shared/games/list.js'
import { BIN, PROTOCOL } from '../shared/protocol.js'
import makeClock from './clock.js'
import { ADDRESS, browserKey, ticket } from './door'
import makeLive from './live.js'
import { rulesOf } from './rules.js'

const SEAT = 'sid-play-seat:'
const WAITS = [300, 1000, 2000, 4000, 8000, 15000]
const TICKET = 4000     // ms the way in may take
const GREETING = 6000   // ms a new line has to stand, and as many again to say welcome, or the next one is tried
const QUIET = 8         // pings in a row without a word from the server, one a second: the line is dead
const PATIENCE = 30000  // ms a wish for a table waits for its answer
const HURRY = 4000      // ms between two tries at most, while somebody waits for their table
const NO_ANSWER = 'The rooms did not answer. Try once more in a moment.', OLD_PAGE = 'There is a newer version of this page. Load it again and you can come in.'

// A seat belongs to a tab, so that two tabs can be two players.
const seatOf = (code) => { try { return sessionStorage.getItem(SEAT + code) || undefined } catch { return undefined } }
const keepSeat = (code, token) => { try { if (token) sessionStorage.setItem(SEAT + code, token); else sessionStorage.removeItem(SEAT + code) } catch { /* private mode */ } }

const START = { line: 'idle', full: false, name: '', chars: null, lobby: null, room: null, wait: null, table: null, live: null, result: null, code: null, said: null, no: null, unkept: null, left: null }
let state = START
const listeners = new Set()
const set = (change) => { state = { ...state, ...change }; listeners.forEach((f) => f()) }
const listen = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const useRooms = () => useSyncExternalStore(listen, () => state)

const clock = makeClock()
/** The server's tick now, with parts; null before it is known. */
export const serverTick = () => (clock.ready ? clock.tick() : null)
export const pingNow = () => ({ ping: Math.round(clock.ping), jitter: Math.round(clock.jitter) })

let socket = null, coming = false, refused = false, greeted = false, answered = false, tries = 0, again = 0, pinger = 0, holders = 0, letGo = 0, count = 0
let quiet = 0, giveUp = () => {} // lets go of a line that is dead and doesn't say so
let me = { name: '', look: null }, known = null // as the server heard it in the last hello
let place = null       // { code, watch }: where this tab is or wants to be, also through a broken line
let wish = null        // { room, sent, late }: a table they want to open. It goes out once, and is over with the answer
let unwanted = 0       // tables the server was asked for and nobody wants any more: what it says about them is not for the page
let lobbyWanted = false

const ready = () => socket?.readyState === WebSocket.OPEN
const tell = (t, fields) => socket.send(JSON.stringify({ t, ...fields }))
const send = (t, fields) => { if (!greeted || !ready()) return false; tell(t, fields); return true }
// At the door the host decides about a name, so it stays as it is until they have answered.
const tellMe = () => { if (me.name && !state.wait) send('me', me) }

const sendWish = () => { if (wish && !wish.sent) wish.sent = send('open', wish.room) }
const endWish = () => { clearTimeout(wish?.late); wish = null }
/** No table after all. When the server has been asked already, it hears a leave right behind it. */
function dropWish(say) {
  if (!wish) return
  if (wish.sent && send('leave')) unwanted++
  endWish()
  if (say) set({ no: { to: 'open', code: 'LINE', say, n: ++count } })
}
const sendBytes = (bytes) => { if (!ready() || socket.bufferedAmount > 4096) return false; socket.send(bytes); return true }

const pingBytes = new Writer(8)
function ping() {
  if (!ready()) return
  pingBytes.start().u8(BIN.PING).u32(Math.round(performance.now()) >>> 0)
  socket.send(pingBytes.bytes().slice())
}
/** Once a second. When the network goes away, or a phone changes from one to another, nobody closes the line: it only gets quiet. */
function beat() {
  if (++quiet > (navigator.onLine ? QUIET : 2)) giveUp(); else ping()
}
/** The network is back, or somebody looks at the page again. Is the line still the one we know? */
function doubt() { quiet = Math.max(quiet, QUIET >> 1); ping() }

/** Each new try has more time, up to three times as much: on a very slow line the same short time would never do. */
const patient = (ms) => ms * Math.min(3, 1 + tries)

async function connect() {
  clearTimeout(again)
  if (socket || coming || !holders) return
  if (!tries) set({ line: 'connecting' })
  coming = true
  let mine, ws, why
  try { mine = await ticket(patient(TICKET)) } catch (err) { why = err }
  coming = false
  if (!holders) return
  if (why) return retry(why.line)
  try { ws = new WebSocket(`${ADDRESS}/ws/rooms`, mine ? ['rooms', mine] : ['rooms']) } catch { return retry() }
  socket = ws
  refused = false
  ws.binaryType = 'arraybuffer'
  // One that never comes to stand, or stands and says nothing, would hold up all others for minutes.
  const inTime = () => setTimeout(() => { if (ws === socket && !greeted) giveUp() }, patient(GREETING))
  let late = inTime()
  ws.onopen = () => {
    clearTimeout(late)
    late = inTime()
    const games = Object.fromEntries(SHELF.map((id) => [id, GAMES[id].v]))
    known = me
    tell('hello', { p: PROTOCOL, key: browserKey(), name: me.name, look: me.look, games })
  }
  ws.onmessage = (e) => {
    if (ws !== socket) return
    quiet = 0
    if (typeof e.data === 'string') heard(JSON.parse(e.data)); else heardBytes(new Uint8Array(e.data))
  }
  const gone = () => {
    if (ws !== socket) return
    clearTimeout(late)
    socket = null
    greeted = false
    unwanted = 0
    if (wish?.sent) dropWish(NO_ANSWER)
    clearInterval(pinger)
    state.live?.release()
    if (state.line === 'old') return
    if (holders) retry(refused ? 'many' : undefined); else set({ line: 'idle' })
  }
  ws.onclose = gone
  giveUp = () => { gone(); ws.close(1000) }
}

function retry(line = !navigator.onLine ? 'offline' : answered ? 'lost' : tries < 2 && state.line !== 'off' ? 'connecting' : 'off') {
  socket = null
  set({ line })
  const wait = Math.min(WAITS[Math.min(tries++, WAITS.length - 1)], wish ? HURRY : Infinity)
  clearTimeout(again)
  again = setTimeout(connect, wait * (0.8 + Math.random() * 0.4))
}
const now = () => { if (holders && !socket && state.line !== 'old') { tries = Math.min(tries, 1); connect() } }

function heardBytes(bytes) {
  const r = new Reader(bytes), kind = r.u8()
  if (kind === BIN.PONG) {
    // The low 32 bits of our clock came back; the page is not open for 49 days.
    if (clock.pong(r.u32(), r.u32() + r.u8() / 256)) ping()
    state.live?.margin(r.i8())
  } else if (state.live && clock.ready) state.live.message(kind, r, bytes.length)
}

const HEARD = {
  welcome(m) {
    tries = 0
    greeted = answered = true
    clock.forget()
    set({ line: 'on', full: m.full, name: m.name, chars: m.chars, no: null })
    ping()
    for (let i = 1; i < 5; i++) setTimeout(ping, i * 60)
    clearInterval(pinger)
    pinger = setInterval(beat, 1000)
    if (me !== known) tellMe()
    if (lobbyWanted) send('lobby', { on: true })
    if (!m.name) tellMe() // a name in the hello is refused without a word, this one gets an answer
    if (place) send('join', { code: place.code, seat: seatOf(place.code), watch: place.watch })
    sendWish()
  },
  lobby: (m) => set({ lobby: m.rooms }),
  'lobby+'(m) {
    const gone = new Set([...m.gone, ...m.set.map((r) => r.id)])
    set({ lobby: [...m.set, ...(state.lobby || []).filter((r) => !gone.has(r.id))].sort((a, b) => b.since - a.since) })
  },
  wait: (m) => set({ wait: m }),
  room(m) {
    endWish()
    const code = m.key && !m.isOpen ? m.key : m.id
    if (place?.code !== code) {
      if (place?.code) keepSeat(code, seatOf(place.code))
      place = { code, watch: place?.watch }
    }
    const asked = !!state.wait
    set({ room: m, code, wait: null, left: null, ...(m.status === 'gather' && { live: null, table: null, result: null }) })
    if (asked) tellMe()
  },
  seat: (m) => { if (place) keepSeat(place.code, m.token) },
  begin(m) {
    const { room } = state
    if (GAMES[room.game].kind !== 'live') return set({ table: null, result: null })
    const seat = room.seats.findIndex((s) => s?.pid === room.you)
    const live = makeLive({ clock, send: sendBytes, seat, seats: m.seats, at: m.at, options: m.options })
    rulesOf(room.game).then((rules) => { live.rules = rules })
    set({ live, result: null })
  },
  end(m) { state.live?.finish(); set({ result: m.result }) },
  said: (m) => set({ said: { who: m.who, n: m.n, i: ++count } }),
  table: (m) => set({ table: m }),
  chars: (m) => set({ chars: m.list, unkept: null }),
  left(m) {
    // Another tab sits on the seat now. This one can take it back with join().
    if (place && m.why !== 'elsewhere') keepSeat(place.code, null)
    const code = place?.code, game = state.room?.game
    place = null
    set({ room: null, wait: null, live: null, table: null, left: { why: m.why, say: m.say, code, game } })
  },
  no(m) {
    if (m.code === 'OLD') set({ line: 'old' })
    if (m.to === 'hello' && m.code === 'OLD' && wish) return dropWish(OLD_PAGE)
    if (m.to === 'open') endWish()
    if (m.to === 'hello' && m.code === 'MANY') refused = true
    // Also after a broken line, when the room did not outlive it: nothing of it stays on the page.
    if (m.to === 'join') { if (place) keepSeat(place.code, null); place = null; set({ room: null, wait: null, live: null, table: null, result: null }) }
    if (m.to === 'me' || m.to === 'save') { if (m.code !== 'BUSY') set({ unkept: { code: m.code, say: m.say } }) } else set({ no: { to: m.to, code: m.code, say: m.say, n: ++count } })
  },
}
// The answers come in the order of the questions. A table nobody wants any more is over with `left`, or with the `no` it got.
const OF_A_TABLE = new Set(['room', 'seat', 'begin', 'table', 'end', 'said'])
function heard(m) {
  if (unwanted) {
    if (m.t === 'left' || (m.t === 'no' && m.to === 'open')) { unwanted--; return }
    if (OF_A_TABLE.has(m.t)) return
  }
  HEARD[m.t]?.(m)
}

/** The page needs the connection from now on. Returns the function that says it doesn't any more. */
function hold() {
  holders++
  clearTimeout(letGo)
  connect()
  return () => {
    holders--
    // From one page to the next nobody has to hang up.
    clearTimeout(letGo)
    letGo = setTimeout(() => { if (!holders) { place = null; dropWish(); clearTimeout(again); giveUp(); set({ ...START }) } }, 1500)
  }
}
const EARLY_FOR = 30000 // ms a line waits for the page it was opened for
let early = null         // lets go of the line that came before its page
const letEarlyGo = () => { early?.(); early = null }
export const useRoomsLine = () => useEffect(() => { const free = hold(); letEarlyGo(); return free }, [])

export const rooms = {
  /** Who I am: for the next connection, and at once for this one. */
  me(name, look) { me = { name, look }; tellMe() },
  lobby(on) { lobbyWanted = on; if (!on) set({ lobby: null }); send('lobby', { on }) },
  /** The answer is a room, or a `no` to open. One wish at a time: the same one is not asked for twice, and of two only the last one counts. */
  open(room) {
    if (wish && JSON.stringify(wish.room) === JSON.stringify(room)) return
    dropWish()
    place = null
    set({ no: null })
    wish = { room, sent: false, late: setTimeout(dropWish, PATIENCE, NO_ANSWER) }
    if (state.line === 'old') return dropWish(OLD_PAGE)
    sendWish()
    if (!wish.sent) now()
  },
  /** They don't want that table any more. Nothing happens when they have it already. */
  unopen: () => dropWish(),
  join(code, { watch = false } = {}) {
    dropWish()
    place = { code, watch }
    set({ left: null, no: null })
    send('join', { code, seat: seatOf(code), watch })
  },
  leave() {
    if (place) keepSeat(place.code, null)
    place = null
    send('leave')
    set({ room: null, wait: null, live: null, table: null, result: null })
  },
  answer: (who, yes) => send('answer', { who, yes }),
  sit: (to) => send('sit', { to }),
  ready: (on) => send('ready', { on }),
  addBot(level) { set({ no: null }); return send('bot', { add: level }) },
  dropBot: (seat) => send('bot', { drop: seat }),
  set: (change) => send('set', change),
  kick: (who) => send('kick', { who }),
  hand: (who) => send('hand', { who }),
  say: (n) => send('say', { n }),
  move: (n, m) => send('move', { n, m }),
  offer: () => send('offer'),
  resign: () => send('resign'),
  save: (char) => send('save', { char }),
  drop: (slot) => send('drop', { slot }),
  forget: () => send('forget'),
  /** For a page that is still loading: its line comes up meanwhile. */
  early() {
    if (holders) return
    const mine = early = hold()
    setTimeout(() => { if (early === mine) letEarlyGo() }, EARLY_FOR)
  },
  /** Tries again at once: for a button beside "no connection". */
  now,
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { now(); doubt() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) state.live?.release(); else { now(); doubt() } })
}
