// How Settings → Rooms says games, people and times.
import { inARow } from '../../play/lobby/say'
import { GAMES } from '../../play/shared/games/list.js'

export const nameOf = (game) => GAMES[game]?.name ?? game
export const isLive = (game) => GAMES[game]?.kind === 'live'
export const called = (p) => (p.bot && !/^Computer\b/.test(p.name) ? `${p.name} (computer)` : p.name)
export const long = (s) => (s < 90 ? `${s} s` : `${Math.round(s / 60)} min`)
export const percent = (load) => `${Math.round(load * 100)} %`
export const ms = (n) => `${n.toFixed(1)} ms`
export const won = ({ players = [] }) => {
  const best = players.filter((p) => p.place === 1).map((p) => p.name)
  return !best.length ? 'Nobody won' : best.length === players.length && best.length > 1 ? 'A draw' : `${inARow(best)} won`
}

// On the clock of whoever looks. The server counts in UTC.
const as = (options) => new Intl.DateTimeFormat('en-GB', options)
const CLOCK = as({ hour: '2-digit', minute: '2-digit' }), BOTH = as({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), DAY = as({ weekday: 'long', day: 'numeric', month: 'long' })
export const clockAt = (at) => CLOCK.format(new Date(at)), when = (at) => BOTH.format(new Date(at))
const midnight = (at) => new Date(at).setHours(0, 0, 0, 0)
/** 'Today', 'Yesterday', 'Friday 1 January' */
export function dayOf(at) {
  const back = Math.round((midnight(Date.now()) - midnight(at)) / 864e5)
  return back <= 0 ? 'Today' : back === 1 ? 'Yesterday' : DAY.format(new Date(at))
}
/** Minutes after midnight: 1170 -> '19:30' */
export const clock = (min) => `${String(Math.floor((min % 1440) / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
