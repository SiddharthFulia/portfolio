// How the rooms say things: options, names in a row, codes.
import { GAMES } from '../shared/games/list.js'

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const long = (s) => (s % 60 ? `${s} seconds` : `${s / 60} minutes`)
const OPTIONS = {
  goals: { name: 'Goals to win', say: (v) => `${v}`, long: (v) => `first to ${v}` },
  map: { name: 'Place', say: (v) => ({ harbour: 'Harbour', orchard: 'Orchard', clockwork: 'Clockwork' }[v] ?? v) },
  rounds: { name: 'Rounds', say: (v) => `${v}`, long: (v) => (v === 1 ? 'one round' : `${v} rounds`) },
  wins: { name: 'Rounds to win', say: (v) => `${v}`, long: (v) => `first to win ${v} rounds` },
  minutes: { name: 'Length', say: (v) => clock(v * 60), long: (v) => long(v * 60) },
  seconds: { name: 'Length', say: (v) => clock(v), long: (v) => long(v) },
  clock: { name: 'Time for each player', say: (v) => { const [m, s] = v.split('+'); return `${m} min + ${s} s` } },
}
const known = (key) => OPTIONS[key] ?? { name: key, say: String }
export const optionName = (key) => known(key).name
export const optionValue = (key, v) => known(key).say(v)
/** "first to 7", "Harbour, 3 rounds" */
export const optionsLine = (options) => Object.entries(options ?? {}).map(([k, v]) => (known(k).long ?? known(k).say)(v)).join(', ')

export const LEVELS = [{ key: 1, label: 'Gentle' }, { key: 2, label: 'Good' }, { key: 3, label: 'Strong' }]

export const place = (n) => ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'][n]
export const inARow = (names) => (names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
export const seatsLine = (n) => (n === 1 ? 'One free seat' : `${n} free seats`)

/** How long the lines of these people are: "30 ms", "30 to 120 ms". */
export function delays(seats) {
  const ms = seats.filter((s) => s?.ms != null).map((s) => s.ms), least = Math.min(...ms), most = Math.max(...ms)
  return ms.length ? `${least === most ? '' : `${least} to `}${most} ms` : ''
}

/** May somebody sit down here now? */
export const canJoin = ({ game, seats, status }) => seats.some((s) => !s) && (status === 'gather' || status === 'result' || (GAMES[game]?.late && status === 'playing'))

/** The code in what somebody typed or pasted: a link to a room or the code alone. */
export function codeIn(text) {
  const t = text.trim(), code = t.match(/\/play\/([A-Za-z0-9_-]{6,64})/)?.[1] ?? t.match(/^[A-Za-z0-9_-]{6,64}$/)?.[0]
  return code?.length === 6 ? code.toLowerCase() : code ?? null
}
export const linkTo = (code) => `${window.location.origin}/play/${code}`

/** "2 players", "2 or 4 players", "2 to 8 players" */
export function playersLine(id) {
  const n = [...GAMES[id].seats].sort((a, b) => a - b), least = n[0], most = n.at(-1)
  return `${least === most ? '' : `${least} ${n.length === 2 ? 'or' : 'to'} `}${most} players`
}
// Minutes of a match with the usual options. A game that is played for a time says it
// itself; these end when somebody has won. The middle of 27 matches of computer players
// each (Tin Tanks and Row Rush from those who built them).
const MINUTES = { 'glass-hockey': 4, 'thin-floor': 1, 'tin-tanks': 2, 'row-rush': 2, 'marigold-mile': 1 }
function minutesOf(id) {
  const { options, seats } = GAMES[id], [minutes] = options.minutes ?? [], [seconds] = options.seconds ?? [], [clock] = options.clock ?? []
  return MINUTES[id] ?? minutes ?? (seconds ? Math.max(1, Math.round(seconds / 60)) : clock && parseInt(clock, 10) * seats[0])
}
/** "about 4 min", or nothing where nobody knows. */
export const lengthLine = (id) => { const n = minutesOf(id); return n ? `about ${n} min` : '' }
