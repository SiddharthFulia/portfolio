// How Settings → Games says numbers, days, times and names.
import { GAMES as CODEX, GAMES_BY_SLUG } from '../../arcade/gameRegistry'
import { GAMES as TOGETHER } from '../../play/shared/games/list.js'

export const number = (n) => (n ?? 0).toLocaleString('en-GB')
export const count = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`

/** 11,900 seconds -> ['3 h 18', 'min'], as [what is large, what stands small beside it] */
export function spentParts(seconds = 0) {
  const s = Math.floor(seconds), min = Math.floor(s / 60), h = Math.floor(min / 60)
  if (s < 60) return [number(s), 's']
  if (!h) return [number(min), 'min']
  return h < 10 && min % 60 ? [`${h} h ${min % 60}`, 'min'] : [number(h), 'h']
}
export const spent = (seconds) => spentParts(seconds).join(' ')

// Days are the server's, in UTC: '2026-12-31'.
const utc = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })
const SHORT = utc({ day: 'numeric', month: 'short' }), LONG = utc({ weekday: 'long', day: 'numeric', month: 'long' }), WEEKDAY = utc({ weekday: 'short' })
const said = (format) => (at) => { const d = new Date(at); return Number.isNaN(d.getTime()) ? '' : format.format(d) }
export const shortDay = said(SHORT), longDay = said(LONG), weekday = said(WEEKDAY)
export const today = () => new Date().toISOString().slice(0, 10)
/** The highest number of all days, and the day it was. No `day` when several share it. */
export function peak(days, field) {
  const most = Math.max(0, ...days.map((d) => d[field] ?? 0)), those = days.filter((d) => d[field] === most)
  return { most, day: most && those.length === 1 ? those[0].day : null }
}

// near: the part of the picture where the game is, for MediaPoster's `frame`
const OUTSIDE = {
  chess: { title: 'Chess', kind: 'Board', to: '/chess', media: 'chess', near: [23.7, 16.5, 40] },
  runner: { title: 'Hand Runner', kind: 'Runner', to: '/runner', media: 'runner', near: [17, 7, 82] },
}
const PLAY = 'play-' // a game at a table with others; many of them also stand in the Codex, for one
export const EVERY_GAME = [...CODEX.map((g) => g.slug), ...Object.keys(OUTSIDE), ...Object.keys(TOGETHER).map((id) => PLAY + id)]
export function gameOf(id) {
  if (OUTSIDE[id]) return OUTSIDE[id]
  const alone = GAMES_BY_SLUG[id], together = id.startsWith(PLAY) && TOGETHER[id.slice(PLAY.length)]
  if (alone) return { title: alone.title, kind: alone.category, to: `/codex/${id}`, media: `codex-${id}` }
  if (together) return { title: together.name, kind: 'With other people', together: true, to: `/play?game=${id.slice(PLAY.length)}`, media: id }
  // The server can know a game before this page does.
  const atTable = id.startsWith(PLAY), words = (atTable ? id.slice(PLAY.length) : id).replace(/-/g, ' ')
  return { title: words.charAt(0).toUpperCase() + words.slice(1), kind: atTable ? 'With other people' : '', together: atTable, to: null, media: id }
}

const compare = new Intl.Collator('en', { numeric: true }).compare
export const byTitle = (a, b) => compare(a.title, b.title)
