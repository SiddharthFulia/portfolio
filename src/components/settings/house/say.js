// How Settings → Players and Settings → Games say numbers, days, times and names.
import { GAMES as CODEX, GAMES_BY_SLUG } from '../../arcade/gameRegistry'
import { BOARDS, KINDS, sayValue } from '../../arcade/scoreboard/boards'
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

export function size(bytes = 0) {
  if (bytes < 1024) return count(bytes, 'byte', 'bytes')
  const [n, unit] = bytes < 1024 ** 2 ? [bytes / 1024, 'KB'] : bytes < 1024 ** 3 ? [bytes / 1024 ** 2, 'MB'] : [bytes / 1024 ** 3, 'GB']
  return `${n.toLocaleString('en-GB', { maximumFractionDigits: n < 10 ? 1 : 0 })} ${unit}`
}

// Days are the server's, in UTC: '2026-12-31'.
const DAY = 864e5
const utc = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })
const SHORT = utc({ day: 'numeric', month: 'short' }), LONG = utc({ weekday: 'long', day: 'numeric', month: 'long' }), WEEKDAY = utc({ weekday: 'short' }), FULL = utc({ day: 'numeric', month: 'long', year: 'numeric' })
const said = (format) => (at) => { const d = new Date(at); return Number.isNaN(d.getTime()) ? '' : format.format(d) }
export const shortDay = said(SHORT), longDay = said(LONG), weekday = said(WEEKDAY), fullDay = said(FULL)
export const today = () => new Date().toISOString().slice(0, 10)
export function ago(at) {
  const then = new Date(at)
  if (Number.isNaN(then.getTime())) return ''
  const days = Math.round((Date.parse(today()) - Date.parse(then.toISOString().slice(0, 10))) / DAY)
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 14 ? `${days} days ago` : days < 300 ? shortDay(at) : fullDay(at)
}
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

// The list of what is progress says whose a key is. It comes with the accounts themselves;
// without it a key is only known by the name of its game.
const { gameOf: ownerOf } = Object.values(import.meta.glob('../../../lib/player/saves.js', { eager: true }))[0] ?? {}
/** 'codex.tetris.best' -> 'Tetris': the part of the site a saved entry belongs to. */
export function partOf(key) {
  const slug = ownerOf ? ownerOf(key) : /^codex\.([a-z0-9-]+)\./.exec(key)?.[1]
  return !slug ? key : slug === 'algorithms' ? 'Algorithm problems' : gameOf(slug).title
}

const MORE_KINDS = { stars: (v) => count(v, 'star', 'stars'), streak: (v) => `${number(v)} in a row` }
export const sayBest = ({ game, kind, best }) => (BOARDS[game]?.kind === kind ? sayValue(BOARDS[game], best) : (KINDS[kind]?.say ?? MORE_KINDS[kind] ?? number)(best))
const HARDER = ['Easy', 'Medium', 'Hard'], compare = new Intl.Collator('en', { numeric: true }).compare
/** Level 2 before level 10, and Easy before Hard. */
export const byLevel = (a, b) => compare(a.level, b.level) || HARDER.indexOf(a.difficulty) - HARDER.indexOf(b.difficulty)
export const byTitle = (a, b) => compare(a.title, b.title)
const levelName = (game, level) => { const l = BOARDS[game]?.levels?.find((x) => x.key === level); return l?.name ?? l?.label ?? (/^\d+$/.test(level) ? `Level ${level}` : level) }
/** Where a result was made: 'Level 3, Hard', or '' in a game without either. */
export const whereOf = ({ game, difficulty, level }) => [level && levelName(game, level), difficulty].filter(Boolean).join(', ')
