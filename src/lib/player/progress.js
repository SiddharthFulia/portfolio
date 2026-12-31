// What somebody has done so far, read from this browser: for the page /player and
// for the question whether it comes along. Only what is really there is shown.
import { gameOf, savesHere } from './saves.js'

const parse = (v) => { try { return JSON.parse(v) } catch { return null } }
const map = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const above = (o) => Object.values(map(o)).filter((n) => Number(n) > 0).length
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const many = (n, one, more = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : more}`
const capital = (s) => s[0].toUpperCase() + s.slice(1)

/** 11040 → "3 hours", for time that was played. */
export function timeWords(seconds) {
  if (seconds < 60) return seconds > 0 ? 'less than a minute' : null
  return seconds < 3600 ? many(Math.floor(seconds / 60), 'minute') : many(Math.floor(seconds / 3600), 'hour')
}

const MOVES = new Set(['lights-out', 'rush-hour']) // their best is a number of moves
// Levels under keys of their own: how many are done.
const DONE = {
  'codex.breakout.levels': (v) => above(v.stars),
  'codex.rope-cutter.levels': (v) => above(v.got),
  'codex.angry-slings.levels': (v) => above(v.used),
  'linerider-levels': (v) => above(v.stars),
  'codex.rush-hour.done': (v) => Object.values(v).reduce((n, mode) => n + Object.keys(map(mode)).length, 0),
  'sid-sokoban-stars': (v) => above(v),
}
const BUILT = [[/^codex\.city-builder\.city\./, 'a city'], [/^sid-farming-sim/, 'a farm'], [/^sid-idle-miner/, 'a mine'], [/^sid-fishing-sim/, 'a book of catches'], [/^sid-powder-slot/, 'a tank of powder'], [/^linerider-track$/, 'a track']]

/** [{ game, seconds, levels, facts: ['Best 1,240', …] }], the most played first. */
export function readProgress(all = savesHere()) {
  const games = {}
  for (const [key, raw] of Object.entries(all)) {
    const game = gameOf(key), g = (games[game] ??= { game, seconds: 0, levels: 0, best: 0, facts: new Map() })
    const v = parse(raw), n = Number(v) || 0
    const built = BUILT.find(([re]) => re.test(key))
    if (/\.time$/.test(key)) g.seconds = n
    else if (/\.times$/.test(key)) g.timed = Object.keys(map(v)).filter((at) => /\|./.test(at)).length // 'Easy|3'. Without a number it is a game that has no levels
    else if (DONE[key]) g.levels += DONE[key](map(v))
    else if (key === 'codex.rhythm-tap.won') { if (v?.length) g.facts.set('won', many(v.length, 'song') + ' won') }
    else if (key === 'algo-progress') { if (Object.keys(map(v?.solved)).length) g.facts.set('solved', many(Object.keys(v.solved).length, 'problem') + ' solved') }
    else if (key === 'sid-chess-engine-state' || /\.game$/.test(key)) { if (v) g.facts.set('open', 'A game to finish') }
    else if (/streak/.test(key)) { if (n) g.facts.set('streak', `Longest run ${Math.max(n, g.run ?? 0)}`); g.run = Math.max(n, g.run ?? 0) }
    else if (/\.tasks$/.test(key)) { if (v?.length) g.facts.set('tasks', many(v.length, 'task') + ' done') }
    else if (built) g.facts.set('built', capital(built[1]))
    else if (/^(codex|arcade)\.(?!2048).+\.best\.\w+$/.test(key) || /^golf-best$|^sid-arcade-reaction/.test(key)) {
      const mode = /\.best\.(\w+)$/.exec(key)?.[1]
      if (n > 0) g.facts.set(key, /^golf/.test(key) ? many(n, 'stroke') : /reaction/.test(key) ? `${n} ms` : `${capital(mode)} ${MOVES.has(game) ? many(n, 'move') : clock(n)}`)
    } else if (/best|highscore/.test(key)) g.best = Math.max(g.best, n)
  }
  return Object.values(games).map(({ facts, best, levels, timed = 0, ...g }) => ({
    ...g, levels: levels || timed,
    facts: [levels || timed ? many(levels || timed, 'level') + ' cleared' : null, best ? `Best ${best.toLocaleString()}` : null, ...facts.values()].filter(Boolean),
  })).filter((g) => g.facts.length || g.seconds >= 60).sort((a, b) => b.seconds - a.seconds || b.levels - a.levels || a.game.localeCompare(b.game))
}

/** The algorithm problems stand in the same list, but nobody plays them. */
export const isGame = ({ game }) => game !== 'algorithms'

/** "4 games, 23 levels cleared", or null when there is nothing yet. */
export function progressWords() {
  const all = readProgress(), games = all.filter(isGame), levels = games.reduce((n, g) => n + g.levels, 0)
  if (!games.length) return all[0]?.facts[0] ?? null
  return [many(games.length, 'game'), levels ? many(levels, 'level') + ' cleared' : null].filter(Boolean).join(', ')
}
