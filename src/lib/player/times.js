// The best time of every level, and the fewest moves where that counts, kept in
// this browser under 'codex.<slug>.times': { 'Easy|3': { time: 42300, moves: 12 } }.
//
//   record({ game, difficulty, level, kind, value, seconds })  → { best, isNew, was }
//   timesOf(game, difficulty)      { 3: 42300 }, for the choice of levels
//   clearedIn(game, difficulty, i, ms)   records the time of level i (from 0; null in a
//                                  game without levels), and what to say of it:
//                                  { text: '0:42.3, your best', word: 'your best' }
//   tell(line)                     only says a result, for games that keep it themselves
//
// `level` is counted from 1 as on the scoreboards, '' for a game without levels.
// `value` is a time in milliseconds or a number, `seconds` how long it took.
// Every result is also said to the page ('sid-result'). Who is logged in finds it
// in the account; for a guest nobody listens and nothing is sent. What a scoreboard
// reads is said by it (useScoreboard.js): such a result comes here as `quiet`.
import { clockOf } from '../../components/arcade/scoreboard/boards.js'
import { LOWER } from './saves.js'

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
const good = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0

export function tell({ game, difficulty = '', level = '', kind, value, seconds }) {
  window.dispatchEvent(new CustomEvent('sid-result', { detail: { game: CALLED[game] ?? game, difficulty, level, kind, value, seconds } }))
}

export function record({ game, difficulty = '', level = '', kind, value, seconds, quiet }) {
  const all = read(game), at = `${difficulty}|${level}`, old = all[at]?.[kind], was = good(old) ? old : null
  if (!good(value)) return { best: was, isNew: false, was }
  const now = Math.round(value), isNew = was === null || (LOWER.includes(kind) ? now < was : now > was)
  if (isNew) {
    const next = { ...all, [at]: { ...all[at], [kind]: now } }
    try { localStorage.setItem(KEY(game), JSON.stringify(next)) } catch { memory[game] = next }
  }
  if (!quiet) tell({ game, difficulty, level, kind, value: now, seconds: Math.round(seconds ?? now / 1000) })
  return { best: isNew ? now : was, isNew, was }
}

export function timesOf(game, difficulty = '') {
  const start = `${difficulty}|`
  return Object.fromEntries(Object.entries(read(game)).filter(([at, r]) => at.startsWith(start) && good(r?.time)).map(([at, r]) => [at.slice(start.length), r.time]))
}

/** How far a time is from the best: '4.9 s', '1:12'. */
const apart = (ms) => (ms < 60_000 ? `${Math.floor(ms / 100) / 10} s` : clockOf(ms))
export function sayTime(value, { best, isNew }) {
  const word = isNew ? 'your best' : value - best < 100 ? 'as fast as your best' : `${apart(value - best)} over your best`
  return { text: `${clockOf(value)}, ${word}`, word }
}

export const clearedIn = (game, difficulty, i, ms, more) => sayTime(Math.round(ms), record({ game, difficulty, level: i === null ? '' : String(i + 1), kind: 'time', value: ms, ...more }))
