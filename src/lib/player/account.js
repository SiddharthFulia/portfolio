// The account behind the card (card.js): joining, logging in, everything that asks the
// server. A guest causes no request at all. Only when this browser remembers a player
// ('sid-player') does wake() ask whether they are still logged in.
import { guest, known, remember, set, trouble, who } from './card.js'
import { likesKey } from '../../api/likes.js'
import { ASIDE, FIGURE, GUEST, PLAYER } from './keys.js'

export * from './card.js'

const BE = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

/* ── The server ──────────────────────────────────────────────────────
   Not through api/request.js: that one brings the vault's key along and opens
   the vault's window at every 401. */

const SAY = {
  AWAY: 'No answer came back. Try again in a moment.',
  BUSY: 'Many people are logging in right now. Try again in a minute.',
  TAKEN: 'This ID is taken. Try another one.',
  WRONG: 'This ID and this password don’t belong together.',
}
/** { data, say: OK or what the server adds } or { error: a code, field, say: a sentence for people }.
    Many log in at the same moment: the server asks to come again, and nobody has to know. */
export async function ask(path, how = {}) {
  for (let turn = 0; ; turn += 1) {
    const got = await once(path, how)
    if (got.error !== 'BUSY' || how.keepalive || turn === 3) return got
    await new Promise((then) => { setTimeout(then, 1000 * 2 ** turn * (0.6 + Math.random() * 0.6)) })
  }
}
// With these the server moves the likes of this browser to the account. Not when the guest's things wait here.
const LIKING = ['join', 'login', 'recover', 'password', 'counts', 'like']
const guestWaits = () => { try { return localStorage.getItem(`${ASIDE}guest`) !== null } catch { return false } }
async function once(path, { method = 'GET', body, keepalive, along = true }) {
  let res, answer
  const key = along && LIKING.includes(path) && !guestWaits() ? likesKey() : null
  try {
    res = await fetch(`${BE}/api/player/${path}`, {
      method, keepalive, credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(25000),
      headers: { ...(key ? { 'X-Client-Key': key } : {}), ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Player': '1' }) },
      ...(method === 'GET' ? {} : { body: JSON.stringify(body ?? {}) }),
    })
    answer = await res.json()
  } catch {
    return { error: 'AWAY', say: SAY.AWAY }
  }
  if (res.ok && path === 'export') return { data: answer } // the file itself
  if (res.ok && answer?.status) return { data: answer.data, say: answer.message }
  const { code = `HTTP_${res.status}`, field } = answer?.error ?? {}
  return { error: code, status: res.status, field: field ?? answer?.field, say: (code === 'WRONG' && path !== 'login' ? '' : SAY[code]) || answer?.message || 'That didn’t work. Try again in a moment.' }
}

/* ── Coming and going ────────────────────────────────────────────────
   Everything that touches progress is in session.js, loaded when it is needed.
   `along`: the progress of the guest goes into the account; without it, it is
   put aside untouched and is back after logging out.
   `isNew`: the account was made just now. */

const session = () => import('./session.js')
// It is there before anything is sent: a login that can't be finished here is worse than none.
const first = async (then) => { let s; try { s = await session() } catch { return { error: 'AWAY', say: SAY.AWAY } } return then(s) }

/** { data: { player, code?, reload } }: with `reload` the page has to load afresh when the window is done with. */
const come = (path) => (body, along, isNew = path === 'join') => first(async (s) => {
  const got = await ask(path, { method: 'POST', body, along })
  if (!got.data) return got
  const { error, say, reload } = await s.enter(got.data.player, along, isNew)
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
/** The account gets it. Without a connection it is owed until the next page (session.js, wake). */
export async function tellFigure() {
  const { figure } = who(), got = await ask('me', { method: 'PATCH', body: { figure } })
  if (got.data && who().figure === figure) remember(got.data.player)
  return got
}
/** A game was left: what is new goes to the account. */
export const sendNow = () => { if (who().kind === 'player') session().then((s) => s.send()).catch(() => {}) }
// A game says what came of a round: { game, difficulty, level, kind, value, seconds }.
// It goes into the lists of the account. For a guest nothing is sent.
window.addEventListener('sid-result', ({ detail }) => { if (who().kind === 'player') session().then((s) => s.result(detail)).catch(() => {}) })

/* ── Once per page ───────────────────────────────────────────────────── */

let awake = null
/** App.jsx calls it, only when this browser remembers a player or something was left unfinished. */
export const wake = () => (awake ??= session().then((s) => s.wake()).catch(() => { awake = null; trouble('away') }))

window.addEventListener('storage', (e) => {
  if ((e.key === GUEST || e.key === FIGURE) && who().kind === 'guest') set(guest())
  if (e.key === PLAYER || e.key === null) follow()
})
// A page that comes back from the browser's cache has slept through everything.
window.addEventListener('pageshow', (e) => { if (e.persisted) follow() })

function follow() {
  const next = known(), before = who().kind === 'player' ? who().id : null
  if ((next?.id ?? null) === before) { if (next) set({ ...next, trouble: who().trouble }) } else session().then((s) => s.changed()).catch(() => location.reload())
}
