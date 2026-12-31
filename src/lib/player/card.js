// Who plays here: a guest with a name and a figure of their own, or somebody who is
// logged in. The one place that knows it, and small, because every page may ask.
// The tables (play/characters/mine.js) and the scoreboards (arcade/scoreboard/mine.js)
// begin with this name and this figure.
//
//   who()      { kind: 'guest', name, figure }
//              { kind: 'player', id, name, figure, createdAt, trouble }
//   useWho()   the same for components
//   wear(id)   another figure
//
// Nothing in here asks the server; that is account.js.
// `trouble` says why progress is waiting: 'away' no connection, 'out' logged out
// by the server, 'full' no more room (`say`: what
// the server says about it), 'size' one thing is too large.
import { useSyncExternalStore } from 'react'
import { FIGURE, GUEST, PLAYER } from './keys.js'

// Two words of at most 13 letters together, so that every name also fits the
// rooms (play/shared/names.js, checked by scripts/test-player.mjs).
export const FIRST = ['Quiet', 'Brave', 'Lucky', 'Swift', 'Calm', 'Bright', 'Clever', 'Merry', 'Gentle', 'Golden', 'Silver', 'Sunny', 'Nimble', 'Witty', 'Noble', 'Bold', 'Keen', 'Cosy', 'Misty', 'Starry', 'Velvet', 'Amber', 'Royal', 'Polar']
export const SECOND = ['Otter', 'Fox', 'Heron', 'Lynx', 'Panda', 'Robin', 'Falcon', 'Badger', 'Hare', 'Koala', 'Raven', 'Tiger', 'Whale', 'Finch', 'Crane', 'Moose', 'Bison', 'Gecko', 'Marten', 'Puffin', 'Stork', 'Swan', 'Wolf', 'Dolphin']
// The ten people of arcade/runner/casts.js. Only their names, so that this file stays small (checked by scripts/test-player.mjs).
export const FIGURES = ['ines', 'anton', 'marta', 'noor', 'teo', 'hedda', 'kwame', 'ayla', 'bruno', 'lin']

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, v) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v) } catch { /* private window */ } }
const pick = (list) => list[Math.floor(Math.random() * list.length)]

/** A name nobody has typed, another one than `but`. */
export function anyName(but) {
  let name
  do name = `${pick(FIRST)} ${pick(SECOND)}`; while (name === but)
  return name
}
const put = (key, v) => { write(key, v); return v }

// Who has chosen a name or a figure at a table or for the scoreboards before there
// was a card keeps them: the card begins with them, once.
const BOARD = 'codex.board.figure'
function atTables() { try { const { at = 0, list, card } = JSON.parse(read('sid-play-characters')); return card ? null : list[at] } catch { return null } }
function oldFigure() {
  const worn = atTables()?.look?.who, sent = read(BOARD)
  if (FIGURES.includes(worn)) return worn
  if (!FIGURES.includes(sent)) return null
  write(BOARD, null) // from now on the scoreboards follow the card
  return sent
}
export const guest = () => ({
  kind: 'guest',
  name: read(GUEST) || put(GUEST, atTables()?.name || anyName()),
  figure: read(FIGURE) || put(FIGURE, oldFigure() ?? pick(FIGURES)),
})
export function known() {
  try {
    const { id, name, figure = '', createdAt = null, owes } = JSON.parse(read(PLAYER))
    return id && name ? { kind: 'player', id, name, figure, createdAt, owes, trouble: null } : null
  } catch { return null }
}

let now = known() ?? guest()
const listeners = new Set()
export const set = (next) => { now = next; listeners.forEach((f) => f()) }
export const listen = (f) => { listeners.add(f); return () => listeners.delete(f) }

export const who = () => now
export const useWho = () => useSyncExternalStore(listen, who)
export const anotherName = () => { if (now.kind === 'guest') set({ ...now, name: put(GUEST, anyName(now.name)) }) }
export const trouble = (what, say) => { if (now.kind === 'player' && (now.trouble !== what || now.say !== say)) set({ ...now, trouble: what, say }) }

/** This browser knows the player from now on. */
export function remember({ id, name, figure = '', createdAt }) {
  write(PLAYER, JSON.stringify({ id, name, figure, createdAt }))
  set({ kind: 'player', id, name, figure, createdAt, trouble: null })
}

/** Another figure, from /player or from the dressing room at the tables. */
let telling = 0
export function wear(figure) {
  if (!FIGURES.includes(figure) || figure === now.figure) return
  if (now.kind === 'guest') { set({ ...now, figure: put(FIGURE, figure) }); return }
  const { id, name, createdAt } = now
  write(PLAYER, JSON.stringify({ id, name, figure, createdAt, owes: true }))
  set({ ...now, figure, owes: true })
  clearTimeout(telling) // while they still try on, nothing is sent
  telling = setTimeout(() => { import('./account.js').then((a) => a.tellFigure()).catch(() => {}) }, 1200)
}

/** About how wide a name is, in em: a row of m or of Chinese letters takes nearly twice the room of others. */
export const widthOf = (name) => [...name].reduce((em, c) => em + (/[mw\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7a3]/i.test(c) ? 1 : 0.55), 0)
