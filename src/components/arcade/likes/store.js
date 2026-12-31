// What this page knows about likes, plays and time: the numbers from the server, what
// this browser likes, and the presses that are still on their way. A heart answers at
// once; the server has the last word, and without an answer the heart goes back.
import { useEffect, useSyncExternalStore } from 'react'
import { readCounts, sendLike } from '../../../api/likes'
import { ask, listen, who } from '../../../lib/player/account'
import { LIKES as MINE } from '../../../lib/player/keys' // so that the hearts are full from the start

const FRESH = 60_000

/** What a game is called there. Everything else has the name it has in its address, and a
    game with other people is play-<id>. */
export const gameId = (slug) => (slug === 'hand-runner' ? 'runner' : slug)

const stored = () => { try { const list = JSON.parse(localStorage.getItem(MINE)); return Array.isArray(list) ? list : [] } catch { return [] } }
let mine = new Set(stored())
let games = null // { [game]: { likes, plays, seconds } }, null until the server has said something
const wants = new Map() // game -> true or false while its press is on its way
const said = new Map() // game -> why a press came to nothing
const settled = new Map() // game -> when the server last answered a press
let asked = -Infinity, asking = false

const listeners = new Set(), views = new Map()
const watch = (f) => { listeners.add(f); return () => listeners.delete(f) }
const tell = () => listeners.forEach((f) => f())

const setMine = (list) => {
  mine = new Set(list)
  try { localStorage.setItem(MINE, JSON.stringify([...mine])) } catch { /* private mode */ }
}
const put = (game, on) => setMine(on ? [...mine, game] : [...mine].filter((g) => g !== game))

/* The likes of somebody who is logged in are the account's, the same on every device.
   While it can't answer they go on like a guest, and the server gives them to the
   account later. */
const player = () => { const me = who(); return me.kind === 'player' && me.trouble !== 'out' ? me.id : null }
async function read() {
  if (!player()) return readCounts()
  const { data } = await ask('counts')
  if (data) return data
  const got = await readCounts()
  return got && { ...got, mine: [...mine, ...got.mine] } // the numbers are true, whose hearts are full it can't know
}
async function like(game, on) {
  if (!player()) return sendLike(game, on)
  const { data, error, say } = await ask('like', { method: 'POST', body: { game, on } })
  if (data) return data
  return on && ['LOGGED_OUT', 'NOT_AVAILABLE'].includes(error) ? sendLike(game, on) : { error: say }
}
let whose = player()
listen(() => { if (player() !== whose) { whose = player(); asked = -Infinity; if (listeners.size) load() } }) // in or out: other hearts are full

/** Asks for the numbers, but not again within a minute. */
export async function load() {
  if (asking || performance.now() - asked < FRESH) return
  asking = true
  const from = performance.now(), as = whose, got = await read()
  asking = false
  if (as !== whose) return load() // somebody came or went meanwhile
  if (!got) return
  asked = performance.now()
  // What was pressed meanwhile is newer than this answer.
  const newer = (game) => wants.has(game) || settled.get(game) > from
  const next = { ...got.games }
  for (const game of [...settled.keys(), ...wants.keys()]) if (newer(game) && games?.[game]) next[game] = { plays: 0, seconds: 0, ...next[game], likes: games[game].likes }
  games = next
  setMine([...got.mine.filter((g) => !newer(g)), ...[...mine].filter(newer)])
  tell()
}
/** The numbers have changed by what was just played here. */
export const stale = () => { asked = -Infinity }

/** Press the heart. Pressed again before the answer is there, the last press counts. */
export function press(game) {
  const on = !(wants.get(game) ?? mine.has(game)), busy = wants.has(game)
  said.delete(game)
  wants.set(game, on)
  tell()
  if (!busy) send(game)
}
async function send(game) {
  const on = wants.get(game), got = await like(game, on)
  settled.set(game, performance.now())
  if (!got.error) {
    games = { ...games, [game]: { plays: 0, seconds: 0, ...games?.[game], likes: got.likes } }
    put(game, got.mine)
  }
  if (wants.get(game) !== on && wants.get(game) !== mine.has(game)) return send(game)
  const meant = wants.get(game) === on
  wants.delete(game)
  if (got.error && meant) {
    said.set(game, got.error)
    stale()
    setTimeout(() => { if (said.get(game) === got.error) { said.delete(game); tell() } }, 6000)
  }
  tell()
}

const NOBODY = { likes: 0, plays: 0, seconds: 0 }
function view(game) {
  const count = games?.[game] ?? NOBODY, liked = mine.has(game), on = wants.get(game) ?? liked
  const now = { on, likes: Math.max(0, count.likes + (games && on !== liked ? (on ? 1 : -1) : 0)), plays: count.plays, seconds: count.seconds, error: said.get(game) }
  const old = views.get(game)
  if (old && Object.keys(now).every((k) => old[k] === now[k])) return old
  views.set(game, now)
  return now
}

/** { on, likes, plays, seconds, error } of one game */
export function useGame(game) {
  useEffect(() => { load() }, [])
  return useSyncExternalStore(watch, () => view(game))
}
/** The numbers of all games as they are, null while there are none */
export function useNumbers() {
  useEffect(() => { load() }, [])
  return useSyncExternalStore(watch, () => games)
}
