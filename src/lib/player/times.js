// The best time of every level, and the fewest moves where that counts, kept in
// this browser under 'codex.<slug>.times': { 'Easy|3': { time: 42300, moves: 12 } }.
//
//   record({ game, difficulty, level, kind, value, seconds })  → { best, isNew, was }
//   timesOf(game, difficulty)      { 3: 42300 }, for the choice of levels
//   clearedIn(game, difficulty, i, ms)   records the time of level i (from 0) and says
//                                  what became of it: '0:42.3, your best'
//   tell(line)                     only says a result, for games that keep it themselves
//
// `level` is counted from 1 as on the scoreboards, '' for a game without levels.
// `value` is a time in milliseconds or a number, `seconds` how long it took.
// Every result is also said to the page ('sid-result'); nothing is sent anywhere.
import { clockOf } from '../../components/arcade/scoreboard/boards.js'

const LOWER = ['time', 'moves', 'strokes'] // the smaller one is the better one
const KEY = (game) => `codex.${game}.times`
const CALLED = { 'hand-runner': 'runner' } // its name in the lists of the server
const memory = {} // lasts for this visit, when storage is blocked

const read = (game) => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY(game)))
    if (all && typeof all === 'object' && !Array.isArray(all)) return all
  } catch { /* private window, or broken */ }
  return memory[game] ?? {}
}
const good = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0

export function tell({ game, difficulty = '', level = '', kind, value, seconds }) {
  window.dispatchEvent(new CustomEvent('sid-result', { detail: { game: CALLED[game] ?? game, difficulty, level, kind, value, seconds } }))
}

export function record({ game, difficulty = '', level = '', kind, value, seconds }) {
  const all = read(game), at = `${difficulty}|${level}`, old = all[at]?.[kind], was = good(old) ? old : null
  if (!good(value)) return { best: was, isNew: false, was }
  const now = Math.round(value), isNew = was === null || (LOWER.includes(kind) ? now < was : now > was)
  if (isNew) {
    const next = { ...all, [at]: { ...all[at], [kind]: now } }
    try { localStorage.setItem(KEY(game), JSON.stringify(next)) } catch { memory[game] = next }
  }
  tell({ game, difficulty, level, kind, value: now, seconds: Math.round(seconds ?? now / 1000) })
  return { best: isNew ? now : was, isNew, was }
}

export function timesOf(game, difficulty = '') {
  const start = `${difficulty}|`
  return Object.fromEntries(Object.entries(read(game)).filter(([at, r]) => at.startsWith(start) && good(r?.time)).map(([at, r]) => [at.slice(start.length), r.time]))
}

/** How far a time is from the best: '4.9 s', '1:12'. */
const apart = (ms) => (ms < 60_000 ? `${Math.floor(ms / 100) / 10} s` : clockOf(ms))
export function timeText(value, { best, isNew }) {
  if (isNew) return `${clockOf(value)}, your best`
  return value - best < 100 ? `${clockOf(value)}, as fast as your best` : `${clockOf(value)}, ${apart(value - best)} over your best`
}

export const clearedIn = (game, difficulty, i, ms) => timeText(Math.round(ms), record({ game, difficulty, level: String(i + 1), kind: 'time', value: ms }))
