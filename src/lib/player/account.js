// Who plays here: a guest with a name of their own, or somebody who is logged in.
// The one place that knows it, and small, because every page may ask.
//
//   who()      { kind: 'guest', name }
//              { kind: 'player', id, name, figure, createdAt, trouble }
//   useWho()   the same for components
//
// A guest causes no request at all. Only when this browser remembers a player
// ('sid-player') does wake() ask the server whether they are still logged in.
// `trouble` says why progress is waiting: 'away' no connection, 'out' logged out
// by the server, 'full' no more room.
import { useSyncExternalStore } from 'react'
import { GUEST, PLAYER } from './keys.js'

const BE = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

// Two words of at most 13 letters together, so that every name also fits the
// rooms (play/shared/names.js, checked by scripts/test-player.mjs).
export const FIRST = ['Quiet', 'Brave', 'Lucky', 'Swift', 'Calm', 'Bright', 'Clever', 'Merry', 'Gentle', 'Golden', 'Silver', 'Sunny', 'Nimble', 'Witty', 'Noble', 'Bold', 'Keen', 'Cosy', 'Misty', 'Starry', 'Velvet', 'Amber', 'Royal', 'Polar']
export const SECOND = ['Otter', 'Fox', 'Heron', 'Lynx', 'Panda', 'Robin', 'Falcon', 'Badger', 'Hare', 'Koala', 'Raven', 'Tiger', 'Whale', 'Finch', 'Crane', 'Moose', 'Bison', 'Gecko', 'Marten', 'Puffin', 'Stork', 'Swan', 'Wolf', 'Dolphin']

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, v) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v) } catch { /* private window */ } }
const pick = (list) => list[Math.floor(Math.random() * list.length)]

function roll(but) {
  let name
  do name = `${pick(FIRST)} ${pick(SECOND)}`; while (name === but)
  write(GUEST, name)
  return name
}
const guest = () => ({ kind: 'guest', name: read(GUEST) || roll() })
function known() {
  try {
    const { id, name, figure = '', createdAt = null } = JSON.parse(read(PLAYER))
    return id && name ? { kind: 'player', id, name, figure, createdAt, trouble: null } : null
  } catch { return null }
}

let now = known() ?? guest()
const listeners = new Set()
const set = (next) => { now = next; listeners.forEach((f) => f()) }
const listen = (f) => { listeners.add(f); return () => listeners.delete(f) }

export const who = () => now
export const useWho = () => useSyncExternalStore(listen, who)
export const anotherName = () => { if (now.kind === 'guest') set({ kind: 'guest', name: roll(now.name) }) }
export const trouble = (what) => { if (now.kind === 'player' && now.trouble !== what) set({ ...now, trouble: what }) }

/** This browser knows the player from now on. */
export function remember({ id, name, figure = '', createdAt }) {
  write(PLAYER, JSON.stringify({ id, name, figure, createdAt }))
  set({ kind: 'player', id, name, figure, createdAt, trouble: null })
}

/* ── The server ──────────────────────────────────────────────────────
   Not through api/request.js: that one brings the vault's key along and opens
   the vault's window at every 401. */

const SAY = {
  AWAY: 'No answer came back. Check your connection and try again.',
  BUSY: 'Many people are logging in right now. Try again in a minute.',
  TAKEN: 'This ID is taken. Try another one.',
  WRONG: 'This ID and this password don’t belong together.',
}
/** { data } or { error: a code, field, say: a sentence for people }.
    Many log in at the same moment: the server asks to come again, and nobody has to know. */
export async function ask(path, how = {}) {
  for (let turn = 0; ; turn += 1) {
    const got = await once(path, how)
    if (got.error !== 'BUSY' || how.keepalive || turn === 3) return got
    await new Promise((then) => { setTimeout(then, 1000 * 2 ** turn * (0.6 + Math.random() * 0.6)) })
  }
}
async function once(path, { method = 'GET', body, keepalive }) {
  let res, answer
  try {
    res = await fetch(`${BE}/api/player/${path}`, {
      method, keepalive, credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(25000),
      ...(method === 'GET' ? {} : { headers: { 'Content-Type': 'application/json', 'X-Player': '1' }, body: JSON.stringify(body ?? {}) }),
    })
    answer = await res.json()
  } catch {
    return { error: 'AWAY', say: SAY.AWAY }
  }
  if (res.ok && path === 'export') return { data: answer } // the file itself
  if (res.ok && answer?.status) return { data: answer.data }
  const { code = `HTTP_${res.status}`, field } = answer?.error ?? {}
  return { error: code, status: res.status, field: field ?? answer?.field, say: (code === 'WRONG' && path !== 'login' ? '' : SAY[code]) || answer?.message || 'That didn’t work. Try again in a moment.' }
}

/* ── Coming and going ────────────────────────────────────────────────
   Everything that touches progress is in session.js, loaded when it is needed.
   `along`: the progress of the guest goes into the account; without it, it is
   put aside untouched and is back after logging out. */

const session = () => import('./session.js')
// It is there before anything is sent: a login that can't be finished here is worse than none.
const first = async (then) => { let s; try { s = await session() } catch { return { error: 'AWAY', say: SAY.AWAY } } return then(s) }

/** { data: { player, code?, reload } }: with `reload` the page has to load afresh when the window is done with. */
const come = (path) => (body, along) => first(async (s) => {
  const got = await ask(path, { method: 'POST', body })
  if (!got.data) return got
  const { error, say, reload } = await s.enter(got.data.player, along)
  return error ? { error, say } : { data: { ...got.data, reload } }
})
export const join = come('join')       // { id, name, password, figure }
export const login = come('login')     // { id, password }
export const recover = come('recover') // { id, code, password }
/** { left: true }, or { waiting: how much isn't in the account yet }. `anyway` keeps that here for this player. */
export const logout = (anyway = false) => first((s) => s.leave(anyway))

async function changed(asking) {
  const got = await asking
  if (got.data) remember(got.data.player)
  return got
}
export const rename = (change) => changed(ask('me', { method: 'PATCH', body: change })) // { name } or { figure } or both
export const changePassword = (old, password) => changed(ask('password', { method: 'POST', body: { old, password } }))
export const newCode = (password) => ask('code', { method: 'POST', body: { password } })
export const remove = (password) => first(async (s) => {
  const got = await ask('me', { method: 'DELETE', body: { password } })
  if (got.data) s.gone()
  return got
})
/** Everything that is kept about this player, as a file. What is still waiting goes first. */
export const exportAll = () => first(async (s) => {
  await s.send()
  const got = await ask('export')
  if (got.data) {
    const { saveBlob } = await import('../saveFile.js')
    saveBlob(new Blob([JSON.stringify(got.data, null, 2)], { type: 'application/json' }), 'my-games.json')
  }
  return got
})
/** A game was left: what is new goes to the account. */
export const sendNow = () => { if (now.kind === 'player') session().then((s) => s.send()).catch(() => {}) }
// A game says what came of a round: { game, difficulty, level, kind, value, seconds }.
// It goes into the lists of the account. For a guest nothing is sent.
window.addEventListener('sid-result', ({ detail }) => { if (now.kind === 'player') session().then((s) => s.result(detail)).catch(() => {}) })

/* ── Once per page ───────────────────────────────────────────────────── */

let awake = null
/** App.jsx calls it, only when this browser remembers a player or something was left unfinished. */
export const wake = () => (awake ??= session().then((s) => s.wake()).catch(() => { awake = null; trouble('away') }))

window.addEventListener('storage', (e) => {
  if (e.key === GUEST && now.kind === 'guest') set(guest())
  if (e.key === PLAYER || e.key === null) follow()
})
// A page that comes back from the browser's cache has slept through everything.
window.addEventListener('pageshow', (e) => { if (e.persisted) follow() })

function follow() {
  const next = known(), before = now.kind === 'player' ? now.id : null
  if ((next?.id ?? null) === before) { if (next) set({ ...next, trouble: now.trouble }) } else session().then((s) => s.changed()).catch(() => location.reload())
}
