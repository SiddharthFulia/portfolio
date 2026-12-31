// Everything about an account that touches progress: coming in, going out, and
// keeping this browser and the account the same. account.js loads it when it is
// needed, so a guest never does.
//
// A game that is open holds its progress in memory and writes it whenever it likes.
// When somebody else plays from now on, that must not end up with them. So this tab
// first stops writing (hold), then the progress changes hands, then the page loads
// afresh. Other tabs do the same.
import { ask, remember, tellFigure, trouble, who } from './account.js'
import { LEAVING, MOVING, PLAYER, RESULTS } from './keys.js'
import { makeMoves } from './moves.js'
import { gameOf, isSave, mergeSave, onlyBetter } from './saves.js'
import { makeSync } from './sync.js'
import { arrives, staysHere, toSend } from './travel.js'

const EVERY = 30_000   // while something has changed
const AGAIN = 60_000   // back in this tab after that long: another device may have been faster
const PATIENCE = 8_000 // nobody waits longer than that for a window to close

const { getItem, setItem, removeItem } = Storage.prototype
const box = {
  keys: () => Object.keys(localStorage),
  get: (key) => getItem.call(localStorage, key),
  set: (key, value) => setItem.call(localStorage, key, value),
  drop: (key) => removeItem.call(localStorage, key),
}
const moves = makeMoves({ box, isSave, mergeSave })
const lock = (work) => (navigator.locks ? navigator.locks.request('sid-sync', work) : work())

/* ── This tab writes nothing any more ────────────────────────────────── */

let held = false
function hold(on = true) {
  held = on
  Storage.prototype.setItem = on ? function (key, value) { if (this !== localStorage) setItem.call(this, key, value) } : setItem
  Storage.prototype.removeItem = on ? function (key) { if (this !== localStorage) removeItem.call(this, key) } : removeItem
}
const reload = () => {
  hold()
  if (location.pathname === '/player') window.scrollTo(0, 0) // another page now, so from the top
  location.reload()
}

const tabs = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sid-player') : null
if (tabs) tabs.onmessage = () => { hold(); setTimeout(() => { if (held) { hold(false); check() } }, 3000) } // they changed their mind
const others = () => { tabs?.postMessage('hold'); return new Promise((then) => { setTimeout(then, 150) }) }

/** Another tab has changed who plays here. */
export function changed() { reload() }
function check() {
  const me = who()
  let there = null
  try { there = JSON.parse(box.get(PLAYER))?.id ?? null } catch { /* broken counts as nobody */ }
  if (there !== (me.kind === 'player' ? me.id : null)) reload()
}

/* ── Keeping the same ────────────────────────────────────────────────── */

let sync = null, timer = 0, last = 0, busy = null

// What the open game holds in its memory is older than what has just come in for it,
// and it would write that over it. A city can get lost that way, or a game that
// waits to be finished. Not a best score, and not levels: they are read again first.
const READ_FIRST = /levels$|\.seen\.|streak|^algo-progress$/
const openGame = () => /^\/codex\/([^/]+)/.exec(location.pathname)?.[1] ?? { '/chess': 'chess' }[location.pathname]
function arrived({ changed: keys = [] }) {
  if (!keys.length) return
  window.dispatchEvent(new CustomEvent('sid-progress', { detail: keys }))
  const game = openGame()
  if (held || !game || !keys.some((key) => gameOf(key) === game && !onlyBetter(key) && !READ_FIRST.test(key))) return
  const before = Number(sessionStorage.getItem('sid-fresh')) || 0
  if (Date.now() - before < 20_000) return
  sessionStorage.setItem('sid-fresh', String(Date.now()))
  reload()
}
/* The same game in two tabs: each holds the best of its own in its memory, and the one
   with the lower best writes it over the higher. What another tab has written is
   remembered here, and of two the better one stays. */
const seen = new Map()
const sameHere = () => { try { return !held && !box.get(MOVING) && JSON.parse(box.get(PLAYER))?.id === who().id } catch { return false } }
function keepBest() {
  if (!sameHere()) return
  for (const [key, best] of seen) {
    const is = box.get(key), better = mergeSave(key, is, best)
    if (is !== null && better !== is) try { box.set(key, better) } catch { /* no room */ }
  }
}
window.addEventListener('storage', ({ key, oldValue, newValue }) => {
  if (!sync || !key || !isSave(key) || !onlyBetter(key) || newValue === null || !sameHere()) return
  seen.set(key, mergeSave(key, mergeSave(key, seen.get(key) ?? null, oldValue), newValue))
  keepBest()
})

async function go(work) {
  if (!sync || who().trouble === 'out') return { ok: false, why: 'LOGGED_OUT' }
  keepBest()
  const done = await work(sync).catch(() => ({ ok: false, why: 'AWAY' }))
  const refused = sync?.refused() ?? [], full = refused.find(({ why }) => why === 'FULL')
  if (done.why === 'LOGGED_OUT') trouble('out')
  else if (!done.ok && done.why !== 'LATER') trouble('away')
  else trouble(full ? 'full' : refused.some(({ why }) => why === 'SIZE') ? 'size' : null, full?.say)
  arrived(done)
  return done
}
const run = () => { last = Date.now(); return (busy ??= go((s) => s.run()).finally(() => { busy = null })) }
/** What is new here goes to the account now. */
export const send = () => (sync ? go((s) => s.push()) : Promise.resolve({ ok: true }))

function start() {
  const { id, createdAt } = who()
  sync = makeSync({ box, ask, of: `${id} ${createdAt}`, isSave, mergeSave, onlyBetter, toSend, arrives, lock })
  clearInterval(timer)
  timer = setInterval(() => { if (!held && (sync.news() || who().trouble === 'away')) (who().trouble === 'away' ? run() : send()) }, EVERY)
  return run()
}
document.addEventListener('visibilitychange', () => {
  if (!sync || held) return
  if (document.hidden) go((s) => s.push({ closing: true }))
  else if (Date.now() - last > AGAIN) run()
})
window.addEventListener('online', () => { if (sync && !held) run() })

export function result(line) {
  let all = []
  try { all = JSON.parse(box.get(RESULTS)) ?? [] } catch { /* broken: begin again */ }
  try { box.set(RESULTS, JSON.stringify([...all, line].slice(-1000))) } catch { /* no room */ }
}

/* ── Coming and going ────────────────────────────────────────────────── */

const NO_ROOM = { error: 'NO_ROOM', say: 'This browser has no room left to put your progress aside. Nothing was changed.' }
/** `isNew`: the account was made just now. { reload: true }: the page has to load afresh when the window is done with. */
export async function enter(player, along, isNew) {
  const me = who()
  const same = me.kind === 'player' && me.id === player.id
  if (box.get(LEAVING)) box.drop(LEAVING)
  if (!same) {
    if (me.kind === 'guest' && (along || !moves.has())) moves.join(player.id)
    // Logged out, and they made a new account: perhaps the old one was deleted. What is here goes on in the new one.
    else if (isNew && me.trouble === 'out') { if (!moves.join(player.id, me.id)) { await ask('logout', { method: 'POST' }); return NO_ROOM } }
    else {
      await others()
      if (!moves.swap({ leaves: me.id ?? 'guest', keep: me.id ?? 'guest', bring: player.id, player })) {
        await ask('logout', { method: 'POST' })
        return NO_ROOM
      }
      hold()
    }
  }
  remember(player)
  await Promise.race([start(), new Promise((then) => { setTimeout(then, PATIENCE) })])
  return { reload: held }
}

export async function leave(anyway) {
  const { id } = who()
  const done = await run()
  // Also what the account doesn't take: here is the only place where it is.
  const open = !done.ok || sync.waiting().length > 0 || sync.refused().length > 0 || box.get(RESULTS) !== null
  if (open && !anyway) return { waiting: true, why: done.why }
  const gone = await ask('logout', { method: 'POST' })
  if (gone.error && !anyway) return gone
  await others()
  // A drawing too large for the account is only here (travel.js): it waits for them, and that was said when it was saved.
  const keep = open || box.keys().some((key) => staysHere(key, box.get(key)))
  if (!moves.swap({ leaves: id, keep: keep ? id : null, bring: 'guest', player: null })) return { error: 'NO_ROOM', say: 'This browser has no room left. Nothing was changed, you are still logged in.' }
  if (gone.error) box.set(LEAVING, '1')
  reload()
  return { left: true }
}

/** The account doesn't exist any more, and its progress goes with it. */
export async function gone() {
  await others()
  moves.swap({ leaves: who().id, keep: null, bring: 'guest', player: null })
  sessionStorage.setItem('sid-player-gone', '1')
  reload()
}

export async function wake() {
  if (box.get(MOVING)) { moves.finish(); reload(); return }
  if (box.get(LEAVING) && who().kind === 'guest') {
    const { error } = await ask('logout', { method: 'POST' })
    if (!error) box.drop(LEAVING)
  }
  const me = who()
  if (me.kind !== 'player') return
  const { data, error } = await (me.owes ? tellFigure() : ask('me'))
  if (error === 'LOGGED_OUT' || (data && data.player?.id !== me.id)) { trouble('out'); return }
  if (data) remember(data.player)
  if (error) trouble('away')
  await start()
}
