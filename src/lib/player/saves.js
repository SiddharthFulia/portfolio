// What is progress: the keys of this browser that belong to a player, and how
// two values of one key become one. What else the games write (sound, difficulty,
// figure ...) belongs to the browser. scripts/check-saves.mjs names it with the
// reason, and fails when a game writes a key that is on neither list.
//
//   isSave(key)           is it progress?
//   gameOf(key)           whose: the slug of a game, 'chess', 'algorithms', play-<id> for
//                         a game with other people, or 'runner' for the Hand Runner,
//                         as the server calls it
//   mergeSave(key, a, b)  one value out of two, written as in localStorage, null for
//                         none. Any order gives the same, twice changes nothing, the
//                         result is never worse than either, and it never throws
//   onlyBetter(key)       can its value only get better? Then an older one never counts.
//                         Not so for a running game, a streak or a city
//   savesHere()           { key: value } of all progress in this browser
//   PATTERNS              the same list as regular expressions in plain text; the server
//                         has a copy, made by scripts/share-saves.mjs
//
// Merging is for two devices that BOTH changed a value. What only one of them
// changed takes the place of the old value, also when it is gone: a finished
// sudoku or a streak that ended must not come back out of the older copy.
// Two saves can be too large for the account: travel.js says what goes along.

/* ── Two values become one ───────────────────────────── */

const plain = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null)
const has = Object.hasOwn
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : plain(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x)
export const text = (x) => JSON.stringify(sorted(x)) ?? '' // the same for the same content
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)

// The one that is worth more. `worth` gives numbers, the first one counts most,
// or null for a broken value. Between equals their text decides, so that it
// never matters which of the two came first.
const pick = (worth) => (a, b) => {
  const x = worth(a), y = worth(b)
  if (!x || !y) return x ? a : y ? b : text(a) >= text(b) ? a : b
  const i = x.findIndex((n, k) => n !== y[k])
  return (i < 0 ? text(a) >= text(b) : x[i] > y[i]) ? a : b
}
const more = pick((x) => (Number.isFinite(x) ? [x] : null))
const less = pick((x) => (Number.isFinite(x) && x > 0 ? [-x] : null)) // 0 is "none yet"

// Everything that is in one of two lists.
const union = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b)) return Array.isArray(a) ? a : Array.isArray(b) ? b : more(a, b)
  return [...new Map([...a, ...b].map((x) => [text(x), x])).entries()].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, x]) => x)
}

// An object whose parts have rules of their own. All the rest stays together and
// comes from the side that is worth more.
const parts = (rules, worth = () => []) => (a, b) => {
  if (!plain(a) || !plain(b)) return plain(a) ?? plain(b) ?? more(a, b)
  const rest = (x) => Object.fromEntries(Object.entries(x).filter(([k]) => !has(rules, k)))
  const [kept] = pick(([, w]) => w)([rest(a), worth(a)], [rest(b), worth(b)])
  const own = Object.keys(rules).filter((k) => has(a, k) || has(b, k))
  return Object.fromEntries([...Object.entries(kept), ...own.map((k) => [k, !has(a, k) ? b[k] : !has(b, k) ? a[k] : rules[k](a[k], b[k])])])
}
// An object with one rule for every entry: { level: stars }
const each = (rule) => (a, b) => {
  if (!plain(a) || !plain(b)) return plain(a) ?? plain(b) ?? more(a, b)
  return parts(Object.fromEntries([...Object.keys(a), ...Object.keys(b)].map((k) => [k, rule])))(a, b)
}
const levels = (rules) => parts({ open: more, last: more, ...rules })

/* ── What the games keep ─────────────────────────────── */

// Smaller is better for these; points, stars and streaks are the other way round.
export const LOWER = ['time', 'moves', 'strokes']
const times = each(parts({ time: less, moves: less, strokes: less, points: more, stars: more, streak: more }))

// A game that is still running has no time stamp, so the one that is further stays.
const running = pick((x) => (plain(x) && (x.puzzle || Array.isArray(x.cells)) ? [num(x.score), num(x.seconds), num(x.moves) || (Array.isArray(x.past) ? x.past.length : 0)] : null))
const city = pick((x) => (x?.v === 1 && typeof x.map === 'string' && typeof x.built === 'string' ? [num(x.most), num(x.time), num(x.funds)] : null))
const farm = pick((x) => (Array.isArray(x?.tiles) ? [num(x.rank), num(x.hour), num(x.gold)] : null))
// `lastTs` of the mine and the farm is written by only opening the page, so it does not say which is newer.
const mine = parts({ unlocked: each(less) }, (x) => [num(x.prestiges), num(x.totalEarned)])
const catches = parts({ xp: more, casts: more, encyclopedia: each(parts({ count: more, best: more })) }, (x) => [num(x.xp)])
const chessGame = pick((x) => (x?.v === 1 && Array.isArray(x.movesUci) ? [num(x.savedAt)] : null))
const drawing = pick((x) => (Array.isArray(x) ? [x.reduce((n, s) => n + (Array.isArray(s?.pts) ? s.pts.length : 0), 0)] : null))
const solved = parts({ solved: each(more) }, (x) => [Math.max(0, ...Object.values(plain(x.solved) ?? {}).map(num))])
// A tank of powder is not JSON: one letter for each grain, 'A' is mostly air.
const tank = pick((x) => (/^(tall:)?[A-Za-z0-9+/]+=*$/.test(x) ? [x.replace(/^tall:|A/g, '').length] : null))

const MODES = '<Easy|Medium|Hard>'
// [key, rule, game]. <slug> stands for the slug of any game and is the game itself.
// These can only get better.
const BETTER = [
  // what the frame, the puzzles and the tasks write for every game
  ['codex.<slug>.best', more],
  ['arcade.<slug>.best', more],
  // Seconds played (likes/usePlayed.js); a game with other people is play-<id>. Of two
  // devices the longer time stays: added up, what both have in common would count twice.
  ['codex.<slug>.time', more],
  ['codex.<slug>.times', times], // lib/player/times.js
  ['codex.<slug>.tasks', union],
  [`codex.<slug>.best.${MODES}`, less],
  // levels and songs
  ['codex.rush-hour.done', each(each(less)), 'rush-hour'],
  ['codex.rhythm-tap.won', union, 'rhythm-tap'],
  ['sid-sokoban-stars', each(more), 'sokoban'],
  // best results under names of their own
  ['arcade.2048.best.<3|4|5|6>', more, 'twenty48'],
  ['arcade.minesweeper.best.<beginner|intermediate|expert|custom>', less, 'minesweeper'],
  ['arcade.sudoku.best.<easy|medium|hard|custom>', less, 'sudoku'],
  ['arcade.temple.upgrades', each(more), 'temple-runner'],
  ['arcade.wordle.best-streak', more, 'wordle'],
  ['golf-best', less, 'golf'],
  ['linerider-best', more, 'line-rider'],
  ['pinball-best', more, 'pinball'],
  ['rope-best', more, 'rope-cutter'],
  ['slings-best', more, 'angry-slings'],
  ['sid-arcade-bullethell-best', more, 'bullet-hell'],
  ['sid-arcade-reaction-<single|sequence|stroop>-best', less, 'reaction'],
  ['sid-arcade-rhythm-best', more, 'rhythm-tap'],
  ['sid-arcade-simon-best', more, 'simon'],
  ['sid-arcade-whack-best', more, 'whack'],
  ['sid-city-best', more, 'city-builder'],
  ['sid-rts-best', more, 'mini-rts'],
  ['sid-snake-best', more, 'snake-ai'],
  ['sid-td-best', more, 'tower-defense'],
  ['sid-runner-highscore', more, 'runner'],
]
// These may also fall, end or begin again, all of it or a part: the level one was
// in last, a line that is rubbed out, the list of puzzles that starts over.
const MAY_FALL = [
  ['codex.<slug>.game', running],
  [`codex.<slug>.seen.${MODES}`, union],
  ['codex.breakout.levels', levels({ stars: each(more) }), 'breakout'],
  ['codex.rope-cutter.levels', levels({ got: each(more) }), 'rope-cutter'],
  ['codex.angry-slings.levels', levels({ used: each(less) }), 'angry-slings'],
  ['linerider-levels', levels({ stars: each(more), tracks: each(drawing) }), 'line-rider'],
  ['linerider-track', drawing, 'line-rider'],
  ['arcade.wordle.streak', more, 'wordle'],
  // what somebody has built
  ['codex.city-builder.city.<Easy|Medium|Hard|Custom>', city, 'city-builder'],
  ['sid-farming-sim-v1', farm, 'farming-sim'],
  ['sid-fishing-sim-v1', catches, 'fishing-sim'],
  ['sid-idle-miner-v1', mine, 'idle-miner'],
  ['sid-powder-slot-<1|2>', tank, 'powder', 'text'],
  // outside the Codex
  ['sid-chess-streak-<id>', more, 'chess'],
  ['sid-chess-engine-state', chessGame, 'chess'],
  ['algo-progress', solved, 'algorithms'],
]
const LIST = [...BETTER, ...MAY_FALL]
const ANY = { slug: '([a-z0-9-]{1,40})', id: '[A-Za-z0-9_-]{1,64}' }
export const PATTERNS = LIST.map(([key]) => `^${key.replace(/\./g, '\\.').replace(/<([^>]+)>/g, (_, what) => ANY[what] ?? `(?:${what})`)}$`)
const SAVES = LIST.map(([, merge, game, kind], i) => ({ match: new RegExp(PATTERNS[i]), merge, game, better: i < BETTER.length, raw: kind === 'text' }))
const find = (key) => SAVES.find((s) => s.match.test(key))

// Some of the oldest keys use a shorter name than the address of the game.
const SHORT = { 'hand-runner': 'runner', doodle: 'doodle-jump', icy: 'icy-tower', subway: 'subway-runner', temple: 'temple-runner' }

export const isSave = (key) => Boolean(find(key))
export const onlyBetter = (key) => Boolean(find(key)?.better)
export function gameOf(key) {
  const save = find(key), slug = save?.match.exec(key)[1]
  return save ? save.game ?? SHORT[slug] ?? slug : null
}

// Nested without end counts as broken too: then `text` gives up.
const read = (raw) => { try { const x = JSON.parse(raw); text(x); return x } catch { return null } }
export function mergeSave(key, a, b) {
  const one = a ?? null, two = b ?? null, save = find(key)
  if (one === two || two === null || !save) return one
  if (one === null) return two
  try {
    if (save.raw) return save.merge(one, two)
    const x = read(one), y = read(two)
    if (x !== null && y !== null) return text(save.merge(x, y))
    if (x !== null || y !== null) return x === null ? two : one
  } catch { /* something nobody thought of: one of the two stays */ }
  return one > two ? one : two
}

export function savesHere() {
  try { return Object.fromEntries(Object.keys(localStorage).filter(isSave).sort().map((k) => [k, localStorage.getItem(k)])) } catch { return {} }
}
