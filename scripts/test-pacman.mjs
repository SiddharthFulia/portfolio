// Can Pac-Man be won? Somebody with human limits (human-player.mjs) cleans one
// room after the other. No browser and no build.
//
//   node scripts/test-pacman.mjs [rounds]
import { human, table } from './human-player.mjs'
import { COLS, DIFFICULTIES, DIRS, GOAL, ROWS, STEP, newRun, nextLevel, step } from '../src/pages/arcade/pacman/rules.js'

const WAYS = Object.entries(DIRS), far = (g, x, y) => Math.hypot(g.x - x, g.y - y)

export function play(cfg, seed) {
  const who = human(seed), s = newRun(cfg, who.any), log = []
  let now = 0, since = 0, judge = null, was = ''
  const tell = (what, g) => { if (what === 'lost') log.push(`${g.name} in room ${s.level}`); if (what === 'again') since = now }
  const picture = () => s.chasers.map((g) => ({ x: g.x, y: g.y, dir: g.dir, mode: g.mode, home: g.home }))
  let old = picture()
  for (let i = 0; !s.over && now < 1500; i++) {
    old = who.see(now, i % 3 ? old : picture())
    now += STEP
    step(s, tell)
    if (s.clear) { if (s.level >= GOAL) return { won: true, seconds: now, more: s.level, log }; nextLevel(s); since = now }
    const here = `${Math.round(s.pac.x)},${Math.round(s.pac.y)}`
    // Decides at every field and when something comes near, but never faster than the hands.
    if (s.ready || !s.pac.alive || now - since < 0.4 || (here === was && i % 12)) continue
    was = here
    if (!judge || now > judge.until) judge = { blind: who.forgets(), off: who.off(0.4, 2), until: now + 1 }
    const way = turn(s, choose(s, old, judge))
    if (way && way !== s.pac.next && who.press(now)) { s.pac.next = way; judge = null }
  }
  return { won: false, seconds: now, more: s.level, log }
}

const wallIn = (s) => (a, b) => b < 0 || b >= ROWS || (a >= 0 && a < COLS && '#-'.includes(s.grid[b][a]))

// The key for a way of several fields: the next turn, pressed up to three fields
// early, but not while there is another opening in that direction before it.
function turn(s, path) {
  if (!path?.length) return null
  const wall = wallIn(s)
  let x = Math.round(s.pac.x), y = Math.round(s.pac.y)
  for (let k = 0; k < Math.min(4, path.length); k++) {
    if (path[k] !== s.pac.dir) return path[k]
    if (path.slice(k + 1, 4).some((w) => w !== s.pac.dir && !wall(x + DIRS[w][0], y + DIRS[w][1]))) return s.pac.dir
    x += DIRS[path[k]][0]; y += DIRS[path[k]][1]
  }
  return s.pac.dir
}

function choose(s, old, { blind, off }) {
  const x = Math.round(s.pac.x), y = Math.round(s.pac.y), wall = wallIn(s)
  // Where they are by now, as far as one can judge, and only the three nearest are watched.
  const now = old.filter((g) => !g.home).map((g) => ({ ...g, x: g.x + DIRS[g.dir][0] * (1.4 + off), y: g.y + DIRS[g.dir][1] * (1.4 + off) })).sort((a, b) => far(a, x, y) - far(b, x, y)).slice(0, 3)
  const foes = blind ? [] : now.filter((g) => g.mode === 'normal'), prey = s.mode === 'frightened' && s.power > 2.5 ? now.filter((g) => g.mode === 'frightened') : []
  // Whether one is there before they are: the seconds left over, at each field of a way.
  const pace = 8 + s.level * 0.15, theirs = s.cfg.ghostSpeed + s.level * 0.12
  const spare = (a, b, n) => Math.min(9, ...foes.map((g) => (Math.abs(g.x - a) + Math.abs(g.y - b) - 0.8) / theirs - n / pace))
  // A battery is for when one of them is close; until then it stays where it is.
  const close = foes.some((g) => far(g, x, y) < 6.5)
  const search = (least, food, most = 99) => {
    const seen = new Set([`${x},${y}`]), list = [[x, y, [], 0]]
    for (let i = 0; i < list.length; i++) {
      const [a, b, path, n] = list[i]
      if (n && n < 10 && prey.some((g) => far(g, a, b) < 1.2)) return path
      if (n > most) return null
      if (n && !prey.length && food.includes(s.grid[b]?.[a] || '#')) return path
      for (const [way, [dx, dy]] of WAYS) {
        const c = (a + dx + COLS) % COLS, d = b + dy, id = `${c},${d}`
        if (seen.has(id) || wall(c, d) || (n < 10 && spare(c, d, n + 1) < least)) continue
        seen.add(id)
        list.push([c, d, [...path, way], n + 1])
      }
    }
    return null
  }
  // No crumb can be reached: the way on which they stay furthest behind.
  const flee = () => {
    let best = null, most = -99
    const go = (a, b, path, n, low) => {
      if (n === 7 || low < most) { if (low > most) { most = low; best = path } return }
      for (const [way, [dx, dy]] of WAYS) {
        const c = (a + dx + COLS) % COLS, d = b + dy
        if (wall(c, d) || (path.length && DIRS[path.at(-1)][0] === -dx && DIRS[path.at(-1)][1] === -dy)) continue
        go(c, d, [...path, way], n + 1, Math.min(low, spare(c, d, n + 1)))
      }
    }
    go(x, y, [], 0, 9)
    return best
  }
  return (close ? search(0.35, 'o', 16) : null) ?? search(0.8, '.') ?? search(0.5, '.o') ?? flee()
}

if (process.argv[1]?.endsWith('test-pacman.mjs')) {
  const won = table(play, DIFFICULTIES, Number(process.argv[2]) || 200)
  if (won.Easy < 80 || won.Medium < 30 || won.Medium > 70 || !won.Hard) { console.log('FAIL: Easy 80 % or more, Medium 30 to 70 %, Hard more than none'); process.exit(1) }
}
