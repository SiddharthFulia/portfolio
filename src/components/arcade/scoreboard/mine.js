// What this browser remembers for the scoreboards: who one is there, whether the
// scores go on the board, and what has been sent, so that nothing is asked or
// sent twice.
import { useSyncExternalStore } from 'react'
import { useWho, who } from '../../../lib/player/card.js'
import { PEOPLE, peopleOf, rankOf } from './boards.js'

// Another figure than the one on the card (lib/player/card.js), chosen for the scoreboards. The runners keep their own: codex.<slug>.figure
const FIGURE = 'codex.board.figure'
const ON = 'codex.board.on' // '1' yes, '0' switched off, nothing: not asked yet
const SENT = 'codex.board.sent' // { 'flappy|Easy|': { all, week, of: the Monday of that week } }, all and week as rankOf has them

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, v) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v) } catch { /* private mode */ } }

const listeners = new Set()
let now = { chosen: PEOPLE.some((p) => p.id === read(FIGURE)) ? read(FIGURE) : null, on: { 1: true, 0: false }[read(ON)] ?? null }
const set = (change) => { now = { ...now, ...change }; listeners.forEach((f) => f()) }
const watch = (f) => { listeners.add(f); return () => listeners.delete(f) }

const figureOf = ({ figure }) => now.chosen ?? (figure || PEOPLE[0].id)
export function useMine() {
  const { on } = useSyncExternalStore(watch, () => now)
  return { on, figure: figureOf(useWho()) }
}
/** The one on the card again: from then on it goes with the card. */
export const chooseFigure = (figure) => { const chosen = figure === who().figure ? null : figure; write(FIGURE, chosen); set({ chosen }) }
export const switchOn = (on) => { write(ON, on ? '1' : '0'); set({ on }) }

/** Whose name goes on the board: in a runner the figure one runs with. */
export function figureFor(slug, board, figure = figureOf(who())) {
  if (!board.cast) return figure
  const people = peopleOf(board), id = read(`codex.${slug}.figure`)
  return people.some((p) => p.id === id) ? id : people[0].id
}

/** The Monday this week began with, in UTC like on the server. */
export function weekOf(at = Date.now()) {
  const day = (new Date(at).getUTCDay() + 6) % 7
  return new Date(at - day * 86400000).toISOString().slice(0, 10)
}

const nameOfList = ({ game, difficulty, level = '' }) => `${game}|${difficulty}|${level}`
const allSent = () => { try { return JSON.parse(read(SENT)) || {} } catch { return {} } }

/** Would this result move the own line, for all time or for this week? */
export function wouldCount(board, list, result) {
  const old = allSent()[nameOfList(list)], rank = rankOf(board.kind, result)
  return !old || old.of !== weekOf() || rank < old.week || rank < old.all
}
/** `all` and `week` are the own results as the server has them. */
export function remember(board, list, all, week) {
  write(SENT, JSON.stringify({ ...allSent(), [nameOfList(list)]: { all: rankOf(board.kind, all), week: rankOf(board.kind, week), of: weekOf() } }))
}
export const hasSent = () => Object.keys(allSent()).length > 0
export const forget = () => write(SENT, null)
/** The server knows no line of ours in this list (any more): the next result counts again. */
export function notThere(list, span) {
  const { [nameOfList(list)]: old, ...rest } = allSent()
  if (old && (span === 'all' || old.of === weekOf())) write(SENT, JSON.stringify(rest))
}
